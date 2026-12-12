import assert from 'node:assert/strict';
import { CURATED_CORPUS, searchCorpus, validateCorpus, validateCorpusEntry } from '../js/companion/educational-corpus.js';
import { getStudyMaterial } from '../js/companion/knowledge-base.js';

const report = validateCorpus(CURATED_CORPUS);
assert.equal(report.valid, true, report.errors.join('; '));
assert.ok(report.entries >= 5);
assert.equal(validateCorpusEntry({ title: 'incompleto' }).length > 0, true);
assert.equal(searchCorpus('probabilidade no dado')[0].id, 'math:probabilidade:basico');

const material = getStudyMaterial('me explica como conferir uma trilha educacional e sua licença');
assert.ok(material);
assert.match(material.summary, /fonte|trilha|licença/i);
assert.ok(material.sourceUrl);
assert.ok(material.relatedTopics.length > 0);

console.log('OK — corpus estruturado validado e conectado ao Mural de Estudos.');
