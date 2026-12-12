import assert from 'node:assert/strict';
import { findEducationalSources, listEducationalSources, makeSourceTrailMaterial } from '../js/companion/educational-sources.js';

const sources = listEducationalSources();
assert.ok(sources.length >= 4);
assert.ok(sources.every(source => /^https:\/\//.test(source.url)));
assert.ok(sources.every(source => source.provenance && source.note));

const math = findEducationalSources('quero estudar matemática e probabilidade');
assert.ok(math.some(source => source.id === 'khan:matematica' || source.id === 'khan:brasil'));

const trail = makeSourceTrailMaterial('redação para o ensino médio');
assert.ok(trail);
assert.equal(trail.intent, 'research');
assert.match(trail.summary, /não encontrei/i);
assert.ok(trail.externalSources.length >= 1);
assert.ok(trail.externalSources.every(source => source.url && source.provenance));

assert.equal(makeSourceTrailMaterial('xyzzy assunto inexistente'), null);
console.log('OK — catálogo de fontes públicas usa links e proveniência, sem importar corpus externo.');
