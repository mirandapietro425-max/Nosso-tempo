const MAX_EXAMPLES = 80;
const MAX_QUESTION_LENGTH = 320;
const MAX_ANSWER_LENGTH = 1200;

const STOP_WORDS = new Set([
  'a', 'o', 'as', 'os', 'um', 'uma', 'uns', 'umas', 'de', 'do', 'da', 'dos', 'das',
  'em', 'no', 'na', 'nos', 'nas', 'e', 'ou', 'mas', 'que', 'qual', 'quais', 'quem',
  'como', 'quando', 'onde', 'por', 'para', 'com', 'sem', 'sobre', 'me', 'te', 'se',
  'eu', 'voce', 'voces', 'ele', 'ela', 'nos', 'isso', 'essa', 'esse', 'foi', 'era',
  'ser', 'estar', 'tem', 'tinha', 'sao', 'sendo', 'mais', 'muito', 'muita', 'pouco',
  'pouca', 'tambem', 'ja', 'ainda', 'nao', 'sim', 'aqui', 'ali', 'la', 'pra', 'pro',
  'porque', 'pq', 'ne', 'ta', 'to',
]);

function normalize(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(value) {
  return normalize(value).split(' ').filter(token => token.length >= 3 && !STOP_WORDS.has(token));
}

function safeProfile(value) {
  const profile = String(value ?? '').trim().slice(0, 100);
  return ALLOWED_PROFILES.has(profile) ? profile : '';
}

export function sanitizeLearnedReplies(examples, profile) {
  if (!Array.isArray(examples)) return [];
  const expectedProfile = profile === undefined ? null : safeProfile(profile);
  const cleaned = examples.flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const question = String(item.question ?? '').trim().slice(0, MAX_QUESTION_LENGTH);
    const answer = String(item.answer ?? '').trim().slice(0, MAX_ANSWER_LENGTH);
    const exampleProfile = safeProfile(item.profile);
    const createdAt = Number(item.createdAt);
    const feedbackCount = Math.max(1, Math.min(1000, Math.floor(Number(item.feedbackCount) || 1)));
    if (!question || !answer || !exampleProfile || !tokenize(question).length) return [];
    if (expectedProfile !== null && exampleProfile !== expectedProfile) return [];
    return [{
      question,
      answer,
      profile: exampleProfile,
      createdAt: Number.isFinite(createdAt) && createdAt > 0 ? createdAt : Date.now(),
      feedbackCount,
    }];
  });
  if (expectedProfile !== null) return cleaned.slice(-MAX_EXAMPLES);
  const grouped = new Map();
  for (const item of cleaned) {
    const group = grouped.get(item.profile) || [];
    group.push(item);
    grouped.set(item.profile, group);
  }
  return [...grouped.values()].flatMap(group => group.slice(-MAX_EXAMPLES));
}

export function addLearnedReply(examples, { question, answer, profile, now = Date.now() } = {}) {
  const cleanQuestion = String(question ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_QUESTION_LENGTH);
  const cleanAnswer = String(answer ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_ANSWER_LENGTH);
  const cleanProfile = safeProfile(profile);
  if (!cleanQuestion || !cleanAnswer || !cleanProfile || !tokenize(cleanQuestion).length) {
    return sanitizeLearnedReplies(examples);
  }

  const next = sanitizeLearnedReplies(examples);
  const fingerprint = normalize(cleanQuestion);
  const existingIndex = next.findIndex(item => item.profile === cleanProfile && normalize(item.question) === fingerprint);
  if (existingIndex >= 0) {
    const existing = next.splice(existingIndex, 1)[0];
    next.push({
      question: cleanQuestion,
      answer: cleanAnswer,
      profile: cleanProfile,
      createdAt: Math.max(1, Number(now) || Date.now()),
      feedbackCount: Math.min(1000, existing.feedbackCount + 1),
    });
  } else {
    next.push({ question: cleanQuestion, answer: cleanAnswer, profile: cleanProfile, createdAt: Math.max(1, Number(now) || Date.now()), feedbackCount: 1 });
  }
  const currentProfileExamples = next.filter(item => item.profile === cleanProfile).slice(-MAX_EXAMPLES);
  return [...next.filter(item => item.profile !== cleanProfile), ...currentProfileExamples];
}

function makeVector(tokens, idf) {
  const counts = new Map();
  for (const token of tokens) counts.set(token, (counts.get(token) || 0) + 1);
  const vector = new Map();
  for (const [token, count] of counts) vector.set(token, (1 + Math.log(count)) * (idf.get(token) || 1));
  return vector;
}

function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const value of a.values()) normA += value * value;
  for (const value of b.values()) normB += value * value;
  for (const [token, value] of a) dot += value * (b.get(token) || 0);
  return normA && normB ? dot / Math.sqrt(normA * normB) : 0;
}

/**
 * Instance-based supervised learning: TF-IDF vectors plus weighted k-nearest-neighbor
 * voting over explicitly approved question/answer examples. Returns null to abstain.
 */
export function findLearnedReply(question, examples, { profile, threshold = 0.45, neighbors = 3 } = {}) {
  const cleanProfile = safeProfile(profile);
  const candidates = sanitizeLearnedReplies(examples, cleanProfile);
  const queryTokens = tokenize(question);
  const queryFingerprint = normalize(question);
  if (!cleanProfile || !queryFingerprint || queryTokens.length < 1 || !candidates.length) return null;

  const docTokens = candidates.map(item => tokenize(item.question));
  const documentFrequency = new Map();
  for (const tokens of docTokens) {
    for (const token of new Set(tokens)) documentFrequency.set(token, (documentFrequency.get(token) || 0) + 1);
  }
  const idf = new Map([...documentFrequency].map(([token, frequency]) => [token, 1 + Math.log((candidates.length + 1) / (frequency + 1))]));
  const queryVector = makeVector(queryTokens, idf);
  const scored = candidates.map((item, index) => {
    const tokens = docTokens[index];
    const similarity = normalize(item.question) === queryFingerprint
      ? 1
      : cosineSimilarity(queryVector, makeVector(tokens, idf));
    const sharedTerms = new Set(queryTokens.filter(token => tokens.includes(token))).size;
    return { item, similarity, sharedTerms };
  }).sort((a, b) => b.similarity - a.similarity || b.item.createdAt - a.item.createdAt);

  const best = scored[0];
  const requiredSimilarity = queryTokens.length < 3 || best.sharedTerms < 2 ? Math.max(threshold, 0.80) : threshold;
  if (!best || best.similarity < requiredSimilarity) return null;

  const nearest = scored.filter(item => item.similarity >= requiredSimilarity).slice(0, Math.max(1, Math.min(5, neighbors)));
  const votes = new Map();
  for (const neighbor of nearest) {
    const key = normalize(neighbor.item.answer);
    const contribution = neighbor.similarity * Math.min(3, neighbor.item.feedbackCount);
    const vote = votes.get(key) || { item: neighbor.item, score: 0, similarity: 0 };
    vote.score += contribution;
    vote.similarity = Math.max(vote.similarity, neighbor.similarity);
    if (neighbor.similarity >= vote.item.similarity) vote.item = { ...neighbor.item, similarity: neighbor.similarity };
    votes.set(key, vote);
  }
  const winner = [...votes.values()].sort((a, b) => b.score - a.score || b.similarity - a.similarity)[0];
  return winner ? { answer: winner.item.answer, similarity: winner.similarity, question: winner.item.question } : null;
}

export function removeLearnedRepliesForProfile(examples, profile) {
  const cleanProfile = safeProfile(profile);
  return sanitizeLearnedReplies(examples).filter(item => item.profile !== cleanProfile);
}

export function removeLearnedReplyForQuestion(examples, { profile, question } = {}) {
  const cleanProfile = safeProfile(profile);
  const fingerprint = normalize(question);
  if (!cleanProfile || !fingerprint) return sanitizeLearnedReplies(examples);
  return sanitizeLearnedReplies(examples).filter(item => item.profile !== cleanProfile || normalize(item.question) !== fingerprint);
}

export function learnedReplyStats(examples, profile) {
  const filtered = sanitizeLearnedReplies(examples, profile);
  return { examples: filtered.length, feedbacks: filtered.reduce((sum, item) => sum + item.feedbackCount, 0) };
}

export { MAX_EXAMPLES as MAX_LEARNED_REPLY_EXAMPLES };
const ALLOWED_PROFILES = new Set(['pietro', 'emilly', 'local:pietro', 'local:emilly', 'local:pietro e emilly']);
