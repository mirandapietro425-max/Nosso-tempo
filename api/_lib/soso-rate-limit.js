import { createHmac } from 'node:crypto';
import { ALLOWED_USER_IDS } from './session.js';

export const RATE_LIMIT_MAX_REQUESTS = 5;
export const RATE_LIMIT_WINDOW_SECONDS = 60;
export const RATE_LIMIT_TIMEOUT_MS = 1_500;

const MAX_REDIS_RESPONSE_BYTES = 4 * 1024;
const MIN_HMAC_SECRET_LENGTH = 32;
const KEY_PREFIX = 'soso:rate-limit:v1:';
const HMAC_CONTEXT = 'soso-rate-limit:v1\0';
const JSON_CONTENT_TYPE = /^application\/json(?:\s*;|\s*$)/i;
const UNAVAILABLE = Object.freeze({ status: 'unavailable' });

function unavailable() {
  return UNAVAILABLE;
}

function readConfiguration(env) {
  // Vercel's Upstash integration scopes REST credentials to the database name.
  // Keep the generic aliases for direct REST configurations and older deployments.
  const redisUrl = env?.UPSTASH_REDIS_REST_URL ?? env?.UPSTASH_REDIS_REST_KV_REST_API_URL;
  const redisToken = env?.UPSTASH_REDIS_REST_TOKEN ?? env?.UPSTASH_REDIS_REST_KV_REST_API_TOKEN;
  const hmacSecret = env?.SOSO_RATE_LIMIT_HMAC_SECRET;

  if (
    typeof redisUrl !== 'string' ||
    redisUrl.trim() !== redisUrl ||
    typeof redisToken !== 'string' ||
    redisToken.trim() !== redisToken ||
    typeof hmacSecret !== 'string' ||
    hmacSecret.trim() !== hmacSecret ||
    !redisToken ||
    hmacSecret.length < MIN_HMAC_SECRET_LENGTH
  ) {
    return null;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(redisUrl);
  } catch {
    return null;
  }

  if (
    parsedUrl.protocol !== 'https:' ||
    !parsedUrl.hostname ||
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash ||
    parsedUrl.pathname !== '/'
  ) {
    return null;
  }

  return {
    endpoint: `${parsedUrl.origin}/multi-exec`,
    redisToken,
    hmacSecret,
  };
}

function isValidClaims(claims) {
  return Boolean(
    claims &&
    typeof claims === 'object' &&
    !Array.isArray(claims) &&
    ALLOWED_USER_IDS.includes(claims.sub)
  );
}

function makeRedisKey(sub, secret) {
  const digest = createHmac('sha256', secret)
    .update(HMAC_CONTEXT, 'utf8')
    .update(sub, 'utf8')
    .digest('hex');
  return `${KEY_PREFIX}${digest}`;
}

async function readBoundedText(response, maxBytes) {
  const declaredLength = response.headers?.get('content-length');
  if (/^\d+$/.test(declaredLength || '') && Number(declaredLength) > maxBytes) {
    await response.body?.cancel().catch(() => {});
    throw new Error('response too large');
  }

  const reader = response.body?.getReader?.();
  if (!reader) throw new Error('response body unavailable');

  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error('response too large');
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock?.();
  }

  return new TextDecoder('utf-8', { fatal: true })
    .decode(Buffer.concat(chunks, size));
}

function isExactResult(entry) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
  const keys = Object.keys(entry);
  return keys.length === 1 && keys[0] === 'result' && Object.hasOwn(entry, 'result');
}

function parseTransaction(payload) {
  // Upstash /multi-exec returns an array at the top level, one result per command.
  if (!Array.isArray(payload) || payload.length !== 3) return null;

  const [increment, expiration, ttl] = payload;
  if (!isExactResult(increment) || !isExactResult(expiration) || !isExactResult(ttl)) return null;

  const count = increment.result;
  const expireResult = expiration.result;
  const ttlMilliseconds = ttl.result;

  if (!Number.isSafeInteger(count) || count < 1) return null;
  if (expireResult !== 0 && expireResult !== 1) return null;
  if (
    !Number.isSafeInteger(ttlMilliseconds) ||
    ttlMilliseconds < 1 ||
    ttlMilliseconds > RATE_LIMIT_WINDOW_SECONDS * 1_000
  ) {
    return null;
  }

  return {
    count,
    retryAfterSeconds: Math.max(1, Math.ceil(ttlMilliseconds / 1_000)),
  };
}

/**
 * Atomically enforces a fixed per-account request window via Upstash REST.
 * All configuration and I/O are server-side. A verified session claim is still
 * rechecked against the application's user allowlist as a defense in depth.
 */
export async function checkSosoRateLimit({
  claims,
  env = process.env,
  fetchImpl = globalThis.fetch,
  timeoutMs = RATE_LIMIT_TIMEOUT_MS,
} = {}) {
  if (!isValidClaims(claims)) return unavailable();
  if (
    typeof fetchImpl !== 'function' ||
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs < 1 ||
    timeoutMs > 10_000
  ) {
    return unavailable();
  }

  const configuration = readConfiguration(env);
  if (!configuration) return unavailable();

  const redisKey = makeRedisKey(claims.sub, configuration.hmacSecret);
  const commands = [
    ['INCR', redisKey],
    ['EXPIRE', redisKey, String(RATE_LIMIT_WINDOW_SECONDS), 'NX'],
    ['PTTL', redisKey],
  ];
  const controller = new AbortController();
  let timer;

  try {
    timer = setTimeout(() => controller.abort(), timeoutMs);
    const response = await fetchImpl(configuration.endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${configuration.redisToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(commands),
      signal: controller.signal,
      redirect: 'error',
    });

    if (!response || response.ok !== true || response.status !== 200) return unavailable();
    const contentType = response.headers?.get('content-type') || '';
    if (!JSON_CONTENT_TYPE.test(contentType)) {
      await response.body?.cancel().catch(() => {});
      return unavailable();
    }

    const text = await readBoundedText(response, MAX_REDIS_RESPONSE_BYTES);
    const parsed = parseTransaction(JSON.parse(text));
    if (!parsed) return unavailable();

    if (parsed.count > RATE_LIMIT_MAX_REQUESTS) {
      return { status: 'limited', retryAfterSeconds: parsed.retryAfterSeconds };
    }
    return { status: 'allowed' };
  } catch {
    return unavailable();
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
