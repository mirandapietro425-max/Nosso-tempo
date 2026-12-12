import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const partial = process.argv.includes('--partial');
const missingOptional = [];
const fileUrl = (path) => new URL(path, import.meta.url);
const readRequired = (path) => {
  const url = fileUrl(path);
  assert(existsSync(url), `Arquivo obrigatório ausente: ${path}`);
  return readFileSync(url, 'utf8');
};
const readProjectOnly = (path) => {
  const url = fileUrl(path);
  if (!existsSync(url)) {
    assert(partial, `Arquivo obrigatório do projeto ausente: ${path}. Use --partial somente em pacote incompleto.`);
    missingOptional.push(path);
    return null;
  }
  return readFileSync(url, 'utf8');
};

const gameCatalog = readProjectOnly('../js/games.js');
const serviceWorker = readProjectOnly('../sw.js');
const page = readRequired('../piano-3d.html');
const touchCss = readRequired('../css/piano-3d-touch.css');
const pngPath = fileUrl('../assets/piano-kittens.png');

if (gameCatalog) {
  assert.match(gameCatalog, /id:'piano3d'[\s\S]*?title:'Piano das Estrelas 3D'[\s\S]*?solo:true[\s\S]*?href:'\.\/piano-3d\.html'/, 'O catálogo deve listar o piano como jogo solo com destino próprio.');
  assert.match(gameCatalog, /g\.solo && g\.href[\s\S]*?window\.location\.href = g\.href/, 'O cartão solo deve abrir a página do jogo sem o seletor de dupla.');
  assert.match(gameCatalog, /id:'tiles'[\s\S]*?fn: openTiles/, 'Tiles Piano deve continuar no catálogo.');
  assert.match(gameCatalog, /const modeLabel = g\.solo \? '🎹 Solo' : '👥 Dupla'/, 'Os selos solo/dupla devem refletir o tipo do jogo.');
}
if (serviceWorker) {
  assert.match(serviceWorker, /CACHE_VERSION\s*=\s*'v123'/, 'O cache precisa ser invalidado para este conjunto de mudanças.');
  assert.match(serviceWorker, /'\/piano-3d\.html'/, 'A página do piano deve entrar no pré-cache offline.');
  assert.match(serviceWorker, /'\/css\/piano-3d-touch\.css'/, 'O CSS tátil deve entrar no pré-cache offline.');
  assert.match(serviceWorker, /'\/assets\/piano-kittens\.png'/, 'A arte original deve entrar no pré-cache offline.');
  const pianoPageHandler = serviceWorker.indexOf("if (path === '/piano-3d.html')");
  const privateHtmlHandler = serviceWorker.indexOf("if (request.mode === 'navigate' || ext === 'html' || path === '/')");
  assert(pianoPageHandler >= 0 && pianoPageHandler < privateHtmlHandler, 'A rota do piano precisa ser tratada antes da regra geral de HTML privado.');
  assert.match(serviceWorker, /if \(path === '\/piano-3d\.html'\) \{\s*event\.respondWith\(networkFirst\(request\)\)/, 'A página do piano deve usar fallback ao cache quando offline.');
  const pianoArtHandler = serviceWorker.indexOf("if (path === '/assets/piano-kittens.png')");
  const privateImageHandler = serviceWorker.indexOf("if (['png','jpg','jpeg'");
  assert(pianoArtHandler >= 0 && pianoArtHandler < privateImageHandler, 'A arte do piano precisa ser tratada antes da regra geral de mídia privada.');
  assert.match(serviceWorker, /if \(path === '\/assets\/piano-kittens\.png'\) \{\s*event\.respondWith\(cacheFirst\(request\)\)/, 'A arte do piano deve usar cache local quando offline.');
}
assert.match(touchCss, /\.piano-key\.black::before\{[^}]*pointer-events:none/, 'O brilho das teclas pretas deve usar ::before para preservar o indicador de dedilhado.');
assert.match(touchCss, /\.piano-key\[data-finger\]::after\{content:attr\(data-finger\)/, 'Os números de dedilhado devem permanecer no ::after.');

assert.match(page, /id="scene"/, 'A página deve manter o canvas WebGL.');
assert.match(page, /getContext\('webgl'/, 'A cena deve renderizar com WebGL.');
assert.match(page, /AudioContext|webkitAudioContext/, 'O áudio deve usar Web Audio local.');
assert.match(page, /data-mode="free"[\s\S]*data-mode="learn"[\s\S]*data-mode="listen"[\s\S]*data-mode="challenge"[\s\S]*data-mode="rhythm"/, 'Os modos Livre, Aprender, Ouvir, Desafios e Ritmo devem permanecer acessíveis.');
assert.match(page, /id="touch-keys"[\s\S]*pointerdown/, 'O piano deve oferecer teclas táteis acionadas por ponteiro.');
assert.match(page, /id="touch-oct-label"[\s\S]*function renderTouchKeyboard/, 'O teclado tátil deve mostrar sua oitava.');
assert.match(page, /id="challenge-select"[\s\S]*id="start-challenge"[\s\S]*id="challenge-sequence"/, 'A interface deve permitir escolher e iniciar um desafio visual.');
assert.match(page, /name:'Passos leves'[\s\S]*name:'Eco ritmado'[\s\S]*name:'Ponte de saltos'[\s\S]*name:'Frase expressiva'/, 'Os quatro desafios progressivos devem estar definidos.');
assert.match(page, /piano3d:challenges/, 'O progresso dos desafios deve ser guardado localmente.');
assert.match(page, /id:'fur-elise'[\s\S]*id:'ode-joy'/, 'O repertório deve incluir trechos de Für Elise e Ode à Alegria.');
assert.match(page, /siennaspiro\.lnk\.to\/MAYBEID[\s\S]*tbWB_aapUNo[\s\S]*Die On This Hill/, 'A interface deve incluir links de escuta da Sienna Spiro.');
assert.match(page, /id="youtube-frame"[\s\S]*youtube-nocookie\.com\/embed/, 'O player oficial do YouTube deve ser usado somente após ação explícita.');
assert.match(page, /id="tuner-toggle"/, 'O afinador deve ter ativação explícita.');
assert.match(page, /id="metronome-toggle"[\s\S]*id="metronome-bpm"/, 'O jogo deve oferecer metrônomo com BPM ajustável.');
assert.match(page, /id="playback-speed"[\s\S]*playbackSpeed/, 'A reprodução deve ter velocidade ajustável.');
assert.match(page, /id="rhythm-panel"[\s\S]*id="start-rhythm"[\s\S]*RHYTHM_WINDOW/, 'O modo Ritmo deve ter rodada, janela de tempo e placar.');
assert.match(page, /piano3d:rhythm-best/, 'O recorde do modo Ritmo deve ser salvo localmente.');
assert.match(page, /function releaseAllInput\(\)/, 'A entrada deve ter uma rotina única para liberar notas e estados presos.');
assert.match(page, /window\.addEventListener\('blur',releaseAllInput\)/, 'A perda de foco deve liberar notas do teclado físico e do ponteiro.');
assert.match(page, /visibilitychange'[\s\S]*releaseAllInput\(\)/, 'A troca de aba deve liberar notas e estados de interação.');
assert.match(page, /getUserMedia/, 'O afinador deve solicitar o microfone somente após ativação.');
assert.match(page, /createMediaStreamSource/, 'O afinador deve conectar a entrada local ao analisador.');
assert.match(page, /getFloatTimeDomainData/, 'O afinador deve analisar o sinal localmente.');
assert.doesNotMatch(page, /MediaRecorder|fetch\([^)]*microphone|navigator\.sendBeacon/, 'O afinador não deve gravar nem enviar áudio.');
assert.match(page, /accept="\.mid,\.midi,audio\/midi"/, 'A importação MIDI deve permanecer local.');
assert.match(page, /assets\/piano-kittens\.png/, 'A arte dos gatinhos deve aparecer na interface do jogo.');
assert.match(page, /piano-3d-touch\.css/, 'A folha de estilos tátil deve ser carregada pela página.');
assert.doesNotMatch(page, /<script\b[^>]*\bsrc\s*=\s*["'][^"']*https?:/i, 'A página não deve depender de script externo.');

assert.match(page, /id="coach-goal"[\s\S]*id="coach-bar"[\s\S]*id="touch-keys"/, 'O guia do objetivo e a barra de progresso devem aparecer acima do teclado.');
assert.match(page, /function updateCoach[\s\S]*function markTouchTarget/, 'O guia deve acompanhar o alvo e o progresso.');
assert.match(page, /data-finger/, 'A tecla-alvo deve indicar o dedo sugerido.');
assert.match(page, /function markSustained/, 'O sustain deve ter estado visual próprio.');
assert.match(page, /master\.gain\.value=soundVolume/, 'O volume escolhido antes da primeira nota deve inicializar o ganho mestre.');
assert.match(page, /if\(activeSounds\.has\(midi\)\)\{if\(!sustain\)return;noteOffForce\(midi\);\}/, 'Com sustain ligado, repetir uma nota deve permitir rearticulação sem duplicar notas normais.');
assert.match(page, /piano body: a readable baby-grand silhouette/, 'A cena deve usar a nova silhueta de piano de cauda.');
assert.match(page, /for\(const x of \[-\.42,0,\.42\]\)draw\(box/, 'A base deve incluir três pedais visíveis.');
assert.match(page, /const blackWidth='clamp\(28px, 12%, 58px\)';button\.style\.width=blackWidth;button\.style\.left=`calc\(\$\{whiteIndex\*12\.5\}% - clamp\(14px, 6%, 29px\)\)`/, 'A tecla preta deve ser centralizada pela largura efetiva, inclusive quando o mínimo em pixels prevalece.');
assert.match(touchCss, /\.piano-key\.white\{[^}]*inset 0 -7px 0/, 'As teclas brancas devem ter bisel frontal tátil.');
assert.match(touchCss, /\.piano-key\.black\{[^}]*inset 0 -5px 0/, 'As teclas pretas devem ter relevo e acabamento próprios.');
assert.match(touchCss, /max-height:560px\) and \(orientation:landscape\)/, 'O teclado deve se adaptar a telas baixas em orientação paisagem.');
assert.match(page, /MAX_PARTICLES/, 'O número de partículas deve ter um teto.');
assert.match(page, /prefers-reduced-motion:\s*reduce/, 'Movimento reduzido deve ser respeitado.');
assert.match(touchCss, /\.piano-key\.is-sustained[\s\S]*\.piano-key\.is-hit[\s\S]*prefers-reduced-motion:reduce\)\{\.piano-key\.is-target/, 'CSS deve ter estados sustentada/acerto e versão sem animação.');

const ytButtons = [...page.matchAll(/<button\b[^>]*data-youtube-id="([^"]*)"[^>]*data-track-name="([^"]*)"[^>]*>/g)];
assert(ytButtons.length >= 5, 'As faixas da Sienna e as quatro faixas de Adele devem estar listadas.');
assert(ytButtons.every(([, id]) => /^[A-Za-z0-9_-]{11}$/.test(id)), 'Todo ID do YouTube deve ter 11 caracteres válidos.');
assert(ytButtons.some(([, id]) => id === 'tbWB_aapUNo'), 'A faixa atual da Sienna Spiro deve ser mantida.');
assert.equal(ytButtons.filter(([, , name]) => /Adele/.test(name)).length, 4, 'As quatro faixas de Adele devem estar listadas.');
assert.match(page, /data-verified="false"/, 'IDs adicionados devem continuar marcados como não aprovados manualmente.');
assert.match(page, /id="youtube-fallback"/, 'Deve existir mensagem alternativa quando a incorporação falhar.');
assert.match(page, /id="youtube-open"/, 'O link oficial do YouTube deve estar disponível no player.');
assert.doesNotMatch(page, /https:\/\/www\.youtube\.com\/embed|AIza[0-9A-Za-z_-]{20,}|googleapis\.com\/youtube/, 'Sem chave de API nem embed fora do domínio nocookie.');
assert.match(page, /youtubeFrame\.src=`https:\/\/www\.youtube-nocookie\.com\/embed/, 'O iframe só recebe src após o clique.');
assert.doesNotMatch(page, /<iframe[^>]*\ssrc=/i, 'O iframe não pode ter src no carregamento da página.');

const inlineScripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
assert.equal(inlineScripts.length, 1, 'A página deve ter um script inline único.');
new vm.Script(inlineScripts[0][1], { filename: 'piano-3d.inline.js' });

assert(existsSync(fileUrl('../css/piano-3d-touch.css')), 'O CSS de toque deve existir.');
assert.match(touchCss, /@media\(max-width:520px\)/, 'O teclado deve ter ajuste específico para celular.');
if (existsSync(pngPath)) {
  const png = readFileSync(pngPath);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'A arte precisa ser um PNG válido.');
  assert.equal(png.readUInt32BE(16), 2048, 'A largura da arte deve ser 2048 px.');
  assert.equal(png.readUInt32BE(20), 2048, 'A altura da arte deve ser 2048 px.');
  assert.equal(png[25], 6, 'A arte deve conservar o canal RGBA.');
} else {
  assert(partial, 'O PNG original é obrigatório no projeto completo; --partial só é permitido em pacotes que omitem ativos.');
  missingOptional.push('../assets/piano-kittens.png');
}

if (missingOptional.length) console.warn(`Aviso — modo parcial explícito: não verificado(s): ${missingOptional.join(', ')}`);
console.log(`OK — piano tátil, guia, estados de tecla, acessibilidade, faixas, MIDI e fallback.${partial ? ' Modo parcial.' : ' Catálogo e Service Worker completos verificados.'}`);
