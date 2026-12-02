// Verifica, com a internet ligada, se cada faixa do piano responde no oEmbed oficial do YouTube.
// Uso deliberado: RUN_EXTERNAL_NETWORK_TESTS=1 node tests/check-youtube-embeds.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
if (process.env.RUN_EXTERNAL_NETWORK_TESTS !== '1') {
  console.log('SKIP — teste com rede externa exige RUN_EXTERNAL_NETWORK_TESTS=1.');
  process.exit(0);
}
const page = readFileSync(new URL('../piano-3d.html', import.meta.url), 'utf8');
const expectedById = new Map([
  ['tbWB_aapUNo', { title: /you stole the show/i, channel: /sienna\s*spiro/i }],
  ['YQHsXMglC9A', { title: /hello/i, channel: /adele/i }],
  ['U3ASj1L6_sY', { title: /easy on me/i, channel: /adele/i }],
  ['rYEDA3JcQqw', { title: /rolling in the deep/i, channel: /adele/i }],
  ['hLQl3WQQoQ0', { title: /someone like you/i, channel: /adele/i }],
]);
const tracks = [...page.matchAll(/data-youtube-id="([A-Za-z0-9_-]{11})"[^>]*data-track-name="([^"]*)"/g)].map(([, id, name]) => ({ id, name }));
const foundIds = new Set(tracks.map(({ id }) => id));
let review = 0;
for (const [id, expected] of expectedById) {
  const track = tracks.find((item) => item.id === id);
  if (!track) { review++; console.log(`✗ ${id}: faixa esperada não encontrada no HTML.`); continue; }
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) { review++; console.log(`✗ ${track.name} (${id}): HTTP ${res.status}: indisponível ou incorporação bloqueada.`); continue; }
    const info = await res.json();
    const titleOK = expected.title.test(info.title || '');
    const channelOK = expected.channel.test(info.author_name || '');
    const ok = titleOK && channelOK;
    if (!ok) review++;
    console.log(`${ok ? '✓' : '✗'} ${track.name} (${id}): título “${info.title || '(vazio)'}” · canal “${info.author_name || '(vazio)'}”${ok ? '' : ` — esperado título ${expected.title}, canal ${expected.channel}`}`);
  } catch (err) { review++; console.log(`✗ ${track.name} (${id}): ${err.message}`); }
}
for (const { id, name } of tracks) if (!expectedById.has(id)) { review++; console.log(`✗ ${name} (${id}): ID não incluído nas expectativas verificadas.`); }
assert.equal(foundIds.size, expectedById.size, 'O HTML deve conter exatamente os IDs de vídeo cobertos pelo teste.');
console.log(review ? `\n${review} faixa(s) a revisar antes de publicar.` : '\nTodas as faixas responderam pelo canal esperado; nenhuma marcação data-verified foi alterada automaticamente.');
process.exitCode = review ? 1 : 0;
