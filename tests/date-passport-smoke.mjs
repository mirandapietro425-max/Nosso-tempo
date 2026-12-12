import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const html = read('index.html');
const app = read('js/app.js');
const moduleSource = read('js/date-passport.js');
const css = read('css/date-passport.css');
const serviceWorker = read('sw.js');
const manifest = JSON.parse(read('manifest.json'));

assert.match(html, /id="sec-encontros"/, 'a seção do passaporte precisa existir');
assert.match(css, /@media \(prefers-reduced-motion: no-preference\)[\s\S]*?passport-card-arrive/, 'os cartões devem revelar-se suavemente quando movimento é permitido');
assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?animation:\s*none\s*!important/, 'animações do passaporte devem ser desligadas para movimento reduzido');
assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.passport-note-form[\s\S]*?animation:\s*none\s*!important/, 'o formulário também deve respeitar movimento reduzido');
assert.match(css, /\.passport-button:active:not\(:disabled\)/, 'botões devem dar feedback visual ao toque');
assert.match(html, /href="#sec-encontros"/, 'a navegação precisa levar ao passaporte');
assert.match(html, /id="passport-note-form"/, 'o formulário de lembrança precisa existir');
assert.match(app, /passport:\s*\{\s*load:\s*\(\)\s*=>\s*import\('\.\/date-passport\.js'\)/, 'o módulo precisa ser carregado sob demanda');
assert.match(app, /initDatePassport\(db\)/, 'o passaporte precisa ser inicializado com o banco local');
assert.match(moduleSource, /setDoc\(reference, \{ entries \}\)/, 'os encontros precisam ser salvos localmente');
assert.match(moduleSource, /data-passport-action/, 'as ações do passaporte precisam ser delegadas');
assert.doesNotMatch(serviceWorker, /['"]\/js\/date-passport\.js['"]/, 'o módulo adiado não deve ser baixado durante a instalação');
assert.match(serviceWorker, /if \(ext === 'js'\) \{[\s\S]*?networkFirst\(request\)/, 'módulos JavaScript devem usar network-first');
assert.match(serviceWorker, /caches\.open\(CACHE_DYNAMIC\)[\s\S]*?cache\.put\(key, response\.clone\(\)\)/, 'o JavaScript solicitado deve ser guardado no cache dinâmico depois do primeiro fetch');
assert.ok(serviceWorker.includes("'/css/date-passport.css'"), 'os estilos precisam entrar no cache offline');
assert.ok(manifest.shortcuts.some(item => item.url === '/#sec-encontros'), 'o PWA precisa ter atalho para o passaporte');

console.log('OK — Passaporte dos Encontros ligado à navegação, ao armazenamento local e ao cache dinâmico sob demanda.');
