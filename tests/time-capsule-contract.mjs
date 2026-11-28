import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../js/time-capsule.js', import.meta.url), 'utf8');
assert.match(source, /const validDate = value =>/, 'a cápsula deve validar datas de calendário');
assert.match(source, /localDate\(date\) === value/, 'datas impossíveis não podem passar só pela regex');
assert.match(source, /let mutationQueue = Promise\.resolve\(\)/, 'gravações devem ser serializadas');
assert.match(source, /withWriteLock\(async \(\) =>/, 'criação e exclusão devem usar a fila de gravação');
assert.match(source, /invalidItems = items\.filter\(item => !validItem\(item\)\)/, 'itens inválidos devem ser identificados');
assert.match(source, /items: \[\.\.\.invalidItems, \.\.\.items\]/, 'itens inválidos devem ser preservados ao gravar');
assert.match(source, /\.\.\.invalidItems, \.\.\.validItems/, 'backup deve carregar os registros preservados');
console.log('time-capsule-contract: ok');
