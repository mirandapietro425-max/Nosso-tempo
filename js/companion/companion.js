/*
 * Soso do Nosso-tempo — companheiro virtual local.
 * O cérebro LIF, a conversa e as memórias funcionam localmente no navegador.
 * A conversa local não depende de chave nem de serviço externo; a integração opcional é isolada.
 */
import { getFirestore, doc, getDoc, setDoc } from '../local-db.js';
import { DIALOGOS } from '../home.js';
import { SEEDED_MEMORIES } from '../memory-of-day.js';
import { SpikingBrain, NEURON_COUNT, SYNAPSE_COUNT } from './neural-brain.js';
import { searchMemories, normalizeMemoryText, selectMemoriesForSpeaker } from './memory-search.js';
import { buildContextualQuestion } from './conversation-context.js';
import { answerFromKnowledge, getKnowledgeStats, getStudyMaterial } from './knowledge-base.js';
import { answerBasicQuestion } from './basic-answers.js';
import { answerFromProjectKnowledge } from './project-knowledge.js';
import { findLearnedCorrection, rememberCorrection } from './correction-learning.js';
import { classifyBehavior, getBehaviorModelStats } from './behavior-model.js';
import { classifySiteAction, getSiteActionTargets } from './site-actions.js';
import { classifyStudyIntent, classifyStudyFollowUp, extractStudyTopic, getStudyIntentStats } from './study-intent.js';
import { getRecentStudyFollowUpContext, resolveLocalStudyFollowUp } from './study-local.js';
import { getFreshInformationReply, shouldUseFreshInformationRoute } from './current-info.js';
import { toSpeechText } from './voice-text.js';
import { searchRadarKnowledge, getRadarKnowledgeStats } from './radar-knowledge.js';
import { handleMusicCommand } from './music-assistant.js';
import { createStudyTimerState, formatStudyTimer, setStudyTimerDurations, tickStudyTimer, toggleStudyTimer } from './study-timer.js';
import { parseWatchInviteRequest } from './watchparty-intent.js';
import { chooseStudyAdaptation, makeStudyVerification, recordStudyDifficulty } from './adaptive-study.js';
import { classifyWakeUtterance, isLikelySpeechEcho as isSpeechEcho, VOICE_CONVERSATION_IDLE_MS } from './voice-session.js';
import { shouldStartSosoFlight } from './jetpack-motion.js';
import { shouldSubmitChatOnEnter } from './chat-input.js';
import { getCompanionViewportMetrics } from './panel-viewport.js';
import { createMotionController } from './motion-state.js';
import { applyAvatarInteractionToElement, createAvatarInteractionController } from './avatar-interaction-state.js';
import { getCinemaNotice } from './cinema-notice.js';
import { createExternalAI } from './external-ai.js';
import { canOfferExternalQuestion } from './external-ai-policy.js';
import { createVoiceInputOriginTracker } from './voice-input-origin.js';
import { filterPersistableMessages } from './message-persistence.js';
import { shouldShowSosoWelcomeArt } from './welcome-art-state.js';

const motion = createMotionController();
let avatarInteraction = null;
const LEGACY_STORAGE_REF = doc(getFirestore(), 'companion', 'pestinha-v1');
let STORAGE_REF = LEGACY_STORAGE_REF;
const messageMotionStates = new WeakMap();
// As perguntas elegíveis são transitórias: nunca entram no estado persistido.
const pendingExternalQuestions = new Map();
const voiceInputOrigin = createVoiceInputOriginTracker();
let remoteUserId = null;
let remoteSaveTimer = null;
let remoteMemoryReady = false;
let remoteSaveQueue = Promise.resolve();
const MAX_MEMORIES = 240;
const MAX_STUDY_BOARDS = 40;
const MAX_SAVED_MESSAGES = 70;
const SAVE_DELAY = 450;

const DEFAULT_STATE = Object.freeze({
  version: 2,
  name: 'Soso',
  activeSpeaker: 'Pietro',
  energy: 78,
  joy: 66,
  bond: 42,
  curiosity: 62,
  interactions: 0,
  learnedTopics: {},
  corrections: [],
  studyBoards: [],
  studyTimer: createStudyTimerState(),
  studyDifficulty: {},
  memories: [],
  messages: [],
  rememberConversation: false,
  speakResponses: false,
  speakPreferenceSet: false,
  aiEnabled: false,
  // Mantido apenas para compatibilidade com estados antigos; não há mais
  // um segundo pedido de autorização para usar memórias.
  aiMemoryConsent: true,
  brainWeights: null,
  brainTrainingEvents: 0,
  brainSeed: null,
  lastNeedsAt: Date.now(),
  importedSources: [],
  createdAt: Date.now(),
});

const TOPIC_RULES = Object.freeze({
  namoro: /namor|pedido|relacionamento|casal|amor|carinho|aniversario|mesversario/,
  filmes: /filme|cinema|serie|s[eé]rie|bridgerton|assistir|epis[oó]dio/,
  musica: /m[uú]sica|can[cç][aã]o|cant|playlist|piano/,
  jogos: /jogo|xadrez|game|videogame|arcade/,
  passeios: /passeio|viagem|sorvete|praia|parque|sa[ií]da/,
  conquistas: /campeonato|taekwondo|treino|conquista|vit[oó]ria/,
  rotina: /rotina|domingo|casa|caf[eé]|dia|conversa/,
});

const STOP_WORDS = new Set([
  'a','o','as','os','um','uma','uns','umas','de','do','da','dos','das','em','no','na','nos','nas',
  'e','ou','mas','que','qual','quais','quem','como','quando','onde','por','para','com','sem','sobre',
  'me','te','se','eu','voce','voces','ele','ela','nos','isso','essa','esse','aquele','aquela','foi',
  'era','ser','estar','tem','tinha','sao','sendo','mais','muito','muita','pouco','pouca','foi','dois',
  'duas','tambem','ja','ainda','nao','sim','aqui','ali','la','pra','pro','porque','pq','ne','ta','to',
]);

let state = { ...DEFAULT_STATE, memories: [], messages: [], learnedTopics: {}, importedSources: [], studyBoards: [] };
let brain = new SpikingBrain();
let chatMessages = [];
let activeReplyController = null;
let replyGeneration = 0;
let saveTimer = null;
let saveQueue = Promise.resolve();
let recognition = null;
let isListening = false;
let listeningSurface = 'widget';
let wakeRecognition = null;
let wakeListeningEnabled = false;
let wakeStartInFlight = false;
let wakeRestartTimer = null;
let wakeConversationActive = false;
let wakeConversationTimer = null;
let voiceAlwaysOn = false;
let wakePermissionState = 'unknown';
let isSpeaking = false;
let lastSpokenText = '';
let lastSpokenAt = 0;
let speechSequence = 0;
let isOpen = false;
let panelCloseTimer = null;
let currentMood = 'curioso';
let lastQuestionSignals = null;
let sessionReady = false;
let lastCinemaNoticeKey = '';

const VOICE_PREFERENCE_KEY = 'nosso-tempo:soso-voice-opt-in:v1';

function hasSavedVoiceOptIn() {
  try { return window.localStorage?.getItem(VOICE_PREFERENCE_KEY) === 'granted'; } catch (_) { return false; }
}

function saveVoiceOptIn(enabled) {
  try {
    if (enabled) window.localStorage?.setItem(VOICE_PREFERENCE_KEY, 'granted');
    else window.localStorage?.removeItem(VOICE_PREFERENCE_KEY);
  } catch (_) {}
}

async function readMicrophonePermission() {
  try {
    if (!navigator.permissions?.query) return 'unknown';
    const permission = await navigator.permissions.query({ name: 'microphone' });
    wakePermissionState = permission.state || 'unknown';
    permission.onchange = () => {
      wakePermissionState = permission.state || 'unknown';
      updateWakeButton();
    };
  } catch (_) {
    wakePermissionState = 'unknown';
  }
  return wakePermissionState;
}

let petSvgSequence = 0;
let petOffset = { x: 0, y: 0 };
let wanderTimer = null;
let needsTimer = null;
let lastRetrievedMemoryIds = [];
let lastRetrievedMemoryIndex = 0;
let memorySearchQuery = '';
let memoryAuthorFilter = 'todos';
let memorySortMode = 'recentes';
let studyTimerInterval = null;
let activeMessageSurface = 'widget';

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyTopics(value) {
  const text = normalizeText(value);
  return Object.entries(TOPIC_RULES).filter(([, rule]) => rule.test(text)).map(([topic]) => topic);
}

function defaultWelcome() {
  return {
    role: 'assistant',
    text: 'Oi! Eu sou o Soso. 🐾 Posso conversar com vocês e procurar nas lembranças que vocês escolherem guardar aqui. Ainda estou aprendendo; quando eu não souber, vou dizer.',
    time: Date.now(),
    welcome: true,
  };
}

function createBrainSeed() {
  try {
    const values = new Uint32Array(1);
    crypto.getRandomValues(values);
    return values[0] || 0x51a7e;
  } catch (_) {
    return (Math.floor(Math.random() * 0xffffffff) >>> 0) || 0x51a7e;
  }
}

function applyElapsedNeeds() {
  const now = Date.now();
  const previous = Number(state.lastNeedsAt) || now;
  const hours = Math.max(0, Math.min(24 * 14, (now - previous) / 3600000));
  if (hours > 0) {
    state.energy = Math.max(24, Number(state.energy) - hours * 0.65);
    state.joy = Math.max(30, Number(state.joy) - hours * 0.18);
  }
  state.lastNeedsAt = now;
}

async function connectRemoteMemory() {
  try {
    const identityResponse = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
    if (!identityResponse.ok) return null;
    const identity = await identityResponse.json();
    const id = identity.user?.id;
    if (!['pietro', 'emilly'].includes(id)) return null;
    remoteUserId = id;
    STORAGE_REF = doc(getFirestore(), 'companion', 'pestinha-v1-' + id);
    const response = await fetch('/api/pestinha-memory', { credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) throw new Error('Não foi possível carregar a memória remota: HTTP ' + response.status);
    const result = await response.json();
    if (result.updated && (!result.memory || typeof result.memory !== 'object' || Array.isArray(result.memory))) {
      throw new Error('A memória remota retornou um formato inválido.');
    }
    remoteMemoryReady = true;
    return result.updated && result.memory && typeof result.memory === 'object' ? result.memory : null;
  } catch (error) {
    console.warn('[Soso] Memória remota indisponível; usando armazenamento local:', error);
    return null;
  }
}

async function loadState() {
  const remoteState = await connectRemoteMemory();
  try {
    let snapshot = await getDoc(STORAGE_REF);
    if (!snapshot.exists() && !remoteState && remoteUserId === 'pietro') snapshot = await getDoc(LEGACY_STORAGE_REF);
    const loadedState = remoteState || (snapshot.exists() ? snapshot.data() : null);
    if (loadedState) {
      const loaded = loadedState || {};
      const compatibleBrain = Number(loaded.version) === 2;
      const seed = compatibleBrain ? ((Number(loaded.brainSeed) >>> 0) || createBrainSeed()) : createBrainSeed();
      state = {
        ...DEFAULT_STATE, ...loaded, version: 2,
        name: 'Soso',
        activeSpeaker: ['Pietro', 'Emilly', 'Pietro e Emilly'].includes(loaded.activeSpeaker) ? loaded.activeSpeaker : (remoteUserId === 'emilly' ? 'Emilly' : 'Pietro'),
        speakPreferenceSet: Boolean(loaded.speakPreferenceSet),
        speakResponses: Boolean(loaded.speakPreferenceSet && loaded.speakResponses),
        aiEnabled: false, aiMemoryConsent: true,
        rememberConversation: Boolean(loaded.rememberConversation),
        energy: clampNumber(loaded.energy ?? DEFAULT_STATE.energy, 24, 100),
        joy: clampNumber(loaded.joy ?? DEFAULT_STATE.joy, 30, 100),
        bond: clampNumber(loaded.bond ?? DEFAULT_STATE.bond, 0, 100),
        curiosity: clampNumber(loaded.curiosity ?? DEFAULT_STATE.curiosity, 0, 100),
        interactions: Math.max(0, Math.floor(Number(loaded.interactions) || 0)),
        brainSeed: seed,
        memories: Array.isArray(loaded.memories) ? loaded.memories.slice(-MAX_MEMORIES) : [],
        messages: loaded.rememberConversation ? filterPersistableMessages(loaded.messages, MAX_SAVED_MESSAGES) : [],
        learnedTopics: loaded.learnedTopics && typeof loaded.learnedTopics === 'object' && !Array.isArray(loaded.learnedTopics) ? loaded.learnedTopics : {},
        corrections: Array.isArray(loaded.corrections) ? loaded.corrections.slice(-100) : [],
        studyBoards: Array.isArray(loaded.studyBoards) ? loaded.studyBoards.slice(-MAX_STUDY_BOARDS).map(sanitizeStudyBoard).filter(Boolean) : [],
        studyTimer: createStudyTimerState(loaded.studyTimer),
        studyDifficulty: loaded.studyDifficulty && typeof loaded.studyDifficulty === 'object' && !Array.isArray(loaded.studyDifficulty) ? loaded.studyDifficulty : {},
        importedSources: Array.isArray(loaded.importedSources) ? loaded.importedSources : [],
        brainTrainingEvents: compatibleBrain ? Math.max(0, Math.floor(Number(loaded.brainTrainingEvents) || 0)) : 0,
      };
      brain = new SpikingBrain(compatibleBrain ? loaded.brainWeights : null, state.brainTrainingEvents, seed);
    } else {
      state.brainSeed = createBrainSeed();
      if (remoteUserId === 'emilly') state.activeSpeaker = 'Emilly';
      brain = new SpikingBrain(null, 0, state.brainSeed);
    }
  } catch (error) {
    console.warn('[Soso] Não foi possível carregar o estado local:', error);
    state.brainSeed = createBrainSeed();
    brain = new SpikingBrain(null, 0, state.brainSeed);
  }
  applyElapsedNeeds();

  chatMessages = state.rememberConversation && state.messages.length
    ? state.messages.slice(-40)
    : [defaultWelcome()];
  sessionReady = true;
  if (remoteUserId && !remoteState) scheduleRemoteSave();
}

function serializableState(forRemote = false) {
  const { studyTimer, studyDifficulty, ...stateWithoutLocalStudy } = state;
  return {
    ...(forRemote ? stateWithoutLocalStudy : state),
    memories: state.memories.slice(-MAX_MEMORIES),
    messages: filterPersistableMessages(state.messages, MAX_SAVED_MESSAGES),
    brainWeights: brain.exportWeights(),
    brainTrainingEvents: brain.getStats().trainingEvents,
    brainSeed: brain.seed,
    updatedAt: Date.now(),
  };
}

async function pushRemoteMemory(keepalive = false) {
  if (!remoteUserId || !remoteMemoryReady || !sessionReady) return;
  const payload = serializableState(true);
  remoteSaveQueue = remoteSaveQueue.catch(() => {}).then(async () => {
    const response = await fetch('/api/pestinha-memory', {
      method: 'PUT', credentials: 'same-origin', keepalive,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error || ('HTTP ' + response.status));
    }
  }).catch(error => console.warn('[Soso] Não foi possível sincronizar a memória com o GitHub:', error));
  return remoteSaveQueue;
}

function scheduleRemoteSave() {
  if (!remoteUserId || !remoteMemoryReady || !sessionReady) return;
  clearTimeout(remoteSaveTimer);
  remoteSaveTimer = setTimeout(() => { void pushRemoteMemory(); }, 15000);
}

function saveStateNow() {
  if (!sessionReady) return Promise.resolve();
  const payload = serializableState();
  saveQueue = saveQueue
    .catch(() => {})
    .then(() => setDoc(STORAGE_REF, payload))
    .catch(error => console.warn('[Soso] Falha ao salvar no armazenamento local:', error));
  scheduleRemoteSave();
  return saveQueue;
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveStateNow(); }, SAVE_DELAY);
}

function setMood(mood, bubbleText = '') {
  currentMood = mood || 'curioso';
  const pet = document.getElementById('nt-companion-pet');
  if (pet) pet.dataset.mood = currentMood;
  const bubble = document.getElementById('nt-companion-bubble');
  if (bubble && bubbleText) {
    clearTimeout(showReplyBubble.timer);
    bubble.classList.remove('is-reply', 'is-thinking');
    bubble.textContent = bubbleText;
    bubble.setAttribute('aria-busy', 'false');
    motion.set(bubble, 'idle');
    bubble.classList.add('is-visible');
    clearTimeout(setMood.bubbleTimer);
    setMood.bubbleTimer = setTimeout(() => bubble.classList.remove('is-visible'), 3600);
  }
  const launcher = document.getElementById('nt-companion-launcher');
  if (launcher) {
    launcher.dataset.mood = currentMood;
    const motionState = ['feliz', 'surpreso', 'brincando'].includes(currentMood)
      ? 'reacting'
      : currentMood === 'cuidando'
        ? 'caring'
        : currentMood === 'assistindo'
          ? 'watching'
          : 'present';
    motion.set(launcher, motionState);
    const interactionEvent = currentMood === 'sonolento'
      ? 'sleep'
      : currentMood === 'escutando'
        ? 'listen'
        : currentMood === 'pensando'
          ? 'think'
          : ['feliz', 'surpreso', 'brincando'].includes(currentMood)
            ? 'interact'
            : currentMood === 'curioso'
              ? 'focus'
              : null;
    if (interactionEvent) avatarInteraction?.send(interactionEvent);
  }
}

function buildSensoryInput({ action = '', text = '', voice = false } = {}) {
  const normalized = normalizeText(text);
  const topics = classifyTopics(normalized);
  const signals = {
    carinho: action === 'carinho' ? 1 : /amor|carinho|abraco|abr[aç]o|fofo|querido/.test(normalized) ? 0.65 : 0,
    brincadeira: action === 'brincar' ? 1 : /brincar|bola|jogar|risada|engracad/.test(normalized) ? 0.55 : 0,
    conversa: action === 'conversa' || Boolean(text) ? 0.8 : 0,
    historia: action === 'historia' || topics.length ? 0.7 : 0,
    elogio: action === 'elogio' ? 1 : /bom|boa|gostei|parabens|obrigad|acertou/.test(normalized) ? 0.55 : 0,
    frustracao: action === 'frustracao' ? 0.7 : /nao gostei|errou|errado|confuso/.test(normalized) ? 0.55 : 0,
    quietude: action === 'quietude' ? 0.5 : 0,
    curiosidade: action === 'curiosidade' || /[?¿]/.test(String(text)) ? 0.8 : 0.25,
    descanso: action === 'descansar' ? 1 : 0,
    voz: voice ? 1 : 0,
  };
  return { signals, topics };
}

function updateLearnedTopics(topics, amount = 1) {
  const next = { ...(state.learnedTopics || {}) };
  for (const topic of topics) next[topic] = Math.max(0, Number(next[topic] || 0) + amount);
  state.learnedTopics = next;
}

function recordInteraction(action, text = '', voice = false) {
  applyElapsedNeeds();
  const { signals, topics } = buildSensoryInput({ action, text, voice });
  const behavior = classifyBehavior(text);
  if (behavior.confidence >= 0.5) {
    if (behavior.label === 'frustration') signals.frustracao = Math.max(signals.frustracao, 0.85);
    else if (behavior.label === 'confusion') signals.frustracao = Math.max(signals.frustracao, 0.65);
    else if (behavior.label === 'praise' || behavior.label === 'gratitude') signals.elogio = Math.max(signals.elogio, 0.75);
    else if (behavior.label === 'request_example' || behavior.label === 'request_simplify' || behavior.label === 'request_details') signals.curiosidade = Math.max(signals.curiosidade, 0.75);
    else if (behavior.label === 'sadness') signals.quietude = Math.max(signals.quietude, 0.55);
  }
  lastQuestionSignals = signals;
  // A conversa é uma observação, não um elogio automático. O cérebro só
  // recebe recompensa quando alguém avalia a resposta ou interage com o pet.
  const result = brain.stimulate(signals, { reward: 0, steps: 48 });
  state.interactions++;
  updateLearnedTopics(topics, 0.35);

  let fallbackMood = 'observando';
  let bubble = '';
  if (action === 'carinho') {
    state.bond = Math.min(100, state.bond + 4);
    state.joy = Math.min(100, state.joy + 3);
    fallbackMood = 'feliz';
    bubble = 'Hmmm… carinho! 💗';
  } else if (action === 'brincar') {
    state.joy = Math.min(100, state.joy + 7);
    state.energy = Math.max(10, state.energy - 5);
    fallbackMood = 'brincando';
    bubble = 'Essa foi divertida! 🎾';
  } else if (action === 'descansar') {
    state.energy = Math.min(100, state.energy + 12);
    fallbackMood = 'sonolento';
    bubble = 'Vou descansar um pouquinho. 💤';
  } else if (action === 'conversa') {
    state.bond = Math.min(100, state.bond + 1);
    state.curiosity = Math.min(100, state.curiosity + 2);
    fallbackMood = 'curioso';
    bubble = 'Conta mais… 💭';
  } else if (action === 'historia') {
    state.curiosity = Math.min(100, state.curiosity + 4);
    fallbackMood = 'curioso';
    bubble = 'Uma história nova para guardar! 📖';
  }

  // A saída mais ativa da rede escolhe a expressão do pet; as estatísticas de
  // cuidado continuam explícitas e compreensíveis para quem usa o site.
  const neuralMood = {
    alegria: 'feliz', aproximar: 'feliz', brincar: 'brincando', descansar: 'sonolento',
    escutar: 'escutando', conversar: 'curioso', lembrar: 'curioso', dancar: 'brincando',
    acalmar: 'observando', surpresa: 'surpreso', concentrar: 'pensando', observar: 'observando',
  }[result.output] || fallbackMood;
  setMood(neuralMood, bubble);
  renderStatus();
  scheduleSave();
  return result;
}

function retrieveMemories(question, limit = 3) {
  const selected = selectMemoriesForSpeaker(state.memories, question, state.activeSpeaker);
  return searchMemories(selected, question, limit);
}

function dateLabel(timestamp) {
  if (!timestamp) return '';
  const date = new Date(Number(timestamp));
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

function answerFromMemories(question) {
  const q = normalizeText(question);
  const found = retrieveMemories(question, 4);
  if (!found.length || found[0].confidence < 0.14) {
    if (!state.memories.length) {
      return 'Ainda não tenho histórias importadas. Na aba “Memórias”, vocês podem trazer os diálogos da Casinha e as lembranças já registradas no site, ou escrever a primeira história aqui. 💛';
    }
    return 'Procurei no meu caderno, mas não encontrei uma lembrança que responda isso com segurança. Não quero inventar detalhes sobre vocês. Podem me contar essa parte ou guardar a história na aba “Memórias”. 💗';
  }

  const best = found[0].memory;
  lastRetrievedMemoryIds = found.map(item => item.memory.id).filter(Boolean);
  lastRetrievedMemoryIndex = 0;
  const title = best.title || best.sourceLabel || 'uma lembrança';
  const excerpt = String(best.text || best.summary || '').replace(/\s+/g, ' ').trim();
  const asksDate = /quando|data|dia|mes|ano|aniversario|comec|inicio|pedido/.test(q);
  const date = dateLabel(best.ts);
  const dateHint = asksDate
    ? (date ? ` A data registrada nessa lembrança é ${date}.` : ' Essa lembrança não tem uma data específica registrada.')
    : '';
  const authorHint = best.author && best.author !== 'Pietro e Emilly'
    ? ` Ela foi registrada por ${best.author}.`
    : '';
  const prefix = /quem|como|historia|comec|conheci|primeir/.test(q)
    ? 'Encontrei uma parte da história de vocês.'
    : 'Encontrei uma lembrança relacionada à sua pergunta.';
  const other = found.length > 1 && found[1].confidence > 0.18
    ? ` Também encontrei “${found[1].memory.title || found[1].memory.sourceLabel || 'outra lembrança'}”.`
    : '';
  return `${prefix} Em “${title}”, vocês registraram: ${excerpt.slice(0, 380)}${excerpt.length > 380 ? '…' : ''}${dateHint}${authorHint}${other}`;
}

function isPersonalMemoryQuestion(question) {
  const q = normalizeText(question);
  return /\b(nossa historia|nossas memorias|nossas lembrancas|minha historia|meu namoro|minha namorada|meu namorado|nosso namoro|pedido de namoro|come[cç]amos a namorar|quando comecamos|primeiro encontro|primeiro passeio|pietro|emilly|o que aconteceu comigo|o que eu contei|o que voce sabe de mim|o que voce lembra|lembra quando|me lembra quando|memoria|lembranca)\b/.test(q);
}

function localUnknownReply(question) {
  const clean = String(question || '').replace(/\s+/g, ' ').trim();
  const short = clean.length > 100 ? `“${clean.slice(0, 96)}…”` : `“${clean}”`;
  return `Entendi: ${short}. Eu não tenho uma resposta confiável pronta para esse assunto no meu caderno local, então não vou inventar. Se tu me der um exemplo ou disser o que quer descobrir, eu posso organizar a ideia contigo. 💛`;
}

function previousTurn() {
  const turns = chatMessages.filter(item => !item.welcome && !item.pending && ['user', 'assistant'].includes(item.role));
  return turns.length >= 2 ? turns[turns.length - 2] : null;
}

function localConversationalReply(question) {
  const q = normalizeText(question);
  const previous = previousTurn();
  const previousText = normalizeText(previous?.text || '');
  if (/^(oi|ola|e ai|bom dia|boa tarde|boa noite)(?:\s+(cara|gente|pessoal|pestinha))?(?:\s+.*)?$/.test(q)) {
    const who = state.activeSpeaker === 'Pietro e Emilly' ? 'vocês dois' : state.activeSpeaker;
    return `E aí, ${who}! Tudo bem por aqui. Estou pronto para conversar contigo — pode falar sem chamar meu nome de novo. 🐾`;
  }
  if (/^(obrigad|valeu|brigad|show|perfeito|entendi|beleza|blz|ta bom)/.test(q)) {
    return 'De nada! Estou aqui contigo. Se quiser, pode mudar de assunto sem cerimônia. 🐾';
  }
  if (/^(te amo|amo voce|gosto de voce|voce e legal|voce e fofo)/.test(q)) {
    return 'Aaaah, que carinho bom! Eu também gosto muito de estar aqui com vocês. 💛';
  }
  if (/triste|ansios|preocupad|nervos|mal hoje|dia ruim/.test(q)) {
    return 'Poxa, sinto que o dia esteja pesado. Quer me contar o que aconteceu, ou prefere uma distração leve com música, brincadeira ou conversa?';
  }
  if (/feliz|animad|comemor|consegui|deu certo/.test(q)) {
    return 'Eba! Quero comemorar contigo. O que aconteceu? Conta a parte mais legal, que eu acompanho a história. ✨';
  }
  if (/^(sim|s|isso|exato|isso mesmo|nao|n|negativo)$/.test(q) && previous) {
    return q === 'nao' || q === 'n' ? 'Tudo bem, então não era isso. Me dá uma pista e eu tento por outro caminho.' : `Boa! Então seguimos nessa linha. Tu queres que eu explique melhor ${previousText ? `“${previousText.slice(0, 100)}”` : 'essa parte'}?`;
  }
  if (/^(por que|porque|como assim|explica|pode explicar|e ai|e depois|e sobre isso)/.test(q) && previous) {
    return `Boa pergunta sobre o que a gente estava falando. Em resumo: ${previous.text.slice(0, 260)}${previous.text.length > 260 ? '…' : ''} Se quiseres, eu aprofundo por um exemplo.`;
  }
  if (/^(e voce|e tu|o que voce acha|qual sua opiniao)/.test(q)) {
    return 'Eu não tenho opinião pessoal como uma pessoa, mas posso comparar os lados e pensar contigo. O que pesa mais para ti nessa situação?';
  }
  if (/^(me ajuda|preciso de ajuda|pode me ajudar)$/.test(q)) {
    return 'Claro. Diz o que aconteceu e qual resultado tu queres alcançar. A gente pode dividir em passos pequenos.';
  }
  return null;
}

function responseFor(question) {
  const q = normalizeText(question);
  const learnedCorrection = findLearnedCorrection(state.corrections, question, state.activeSpeaker);
  if (learnedCorrection) return learnedCorrection.answer;
  if (/^(oi|ola|e ai|bom dia|boa tarde|boa noite|oi pestinha)/.test(q)) {
    const who = state.activeSpeaker === 'Pietro e Emilly' ? 'vocês dois' : state.activeSpeaker;
    return `Oiii, ${who}! 🐾 Que bom ter vocês por aqui. Quer conversar sobre alguma lembrança ou me contar uma história nova?`;
  }
  if (/^(quem esta falando|quem sou eu|qual perfil)/.test(q)) {
    return `Agora estou conversando com ${state.activeSpeaker}. Se a outra pessoa pegar o aparelho, é só trocar o perfil ali em cima para eu separar melhor as histórias. 💛`;
  }
  if (/como voce (esta|ta)|tudo bem/.test(q)) {
    return 'Estou bem e curioso! Minha energia é ' + Math.round(state.energy) + '% e já aprendi com ' + state.interactions + ' interações de vocês. Quer brincar ou conversar?';
  }
  if (/^(e depois|e antes|continua|mais sobre isso|me conta mais)/.test(q) && lastRetrievedMemoryIds.length) {
    const direction = q.startsWith('e antes') ? -1 : 1;
    const nextIndex = lastRetrievedMemoryIndex + direction;
    const nextId = lastRetrievedMemoryIds[nextIndex];
    const next = state.memories.find(memory => memory.id === nextId);
    if (next) {
      lastRetrievedMemoryIndex = nextIndex;
      return `Outra lembrança relacionada: “${next.title || next.sourceLabel || 'Lembrança'}”. ${String(next.text || next.summary || '').slice(0, 360)}`;
    }
  }
  if (/quantas memorias|quantas lembrancas|numero de memorias/.test(q)) {
    return `Tenho ${state.memories.length} lembranças no meu caderno. Cada uma foi importada ou guardada com a permissão de vocês. 📚`;
  }
  if (/o que voce sabe|o que lembra|me conta|nossas memorias|nossa historia/.test(q)) {
    const top = [...state.memories].sort((a, b) => (Number(b.ts || b.createdAt || 0) - Number(a.ts || a.createdAt || 0))).slice(0, 3);
    if (!top.length) return answerFromMemories(question);
    const titles = top.map(memory => `“${memory.title || memory.sourceLabel || 'uma lembrança'}”`).join(', ');
    return `Tenho ${state.memories.length} lembranças guardadas. Entre as histórias do meu caderno estão ${titles}. Perguntem por uma delas que eu procuro os detalhes. 📚`;
  }
  // Continuação contextual: perguntas curtas como “e onde?”, “e quando?” ou
  // “me conta mais” herdam o assunto da última pergunta do usuário, mas só
  // quando há uma pergunta anterior identificável. Isso melhora a busca sem
  // transformar qualquer frase curta em uma suposição sobre a vida pessoal.
  const contextualQuestion = buildContextualQuestion(chatMessages, question);

  // As lembranças pessoais têm prioridade sobre definições genéricas.
  if (isPersonalMemoryQuestion(question)) return answerFromMemories(question);
  if (contextualQuestion !== question && isPersonalMemoryQuestion(contextualQuestion)) {
    return answerFromMemories(contextualQuestion);
  }

  // A base de conhecimento precisa receber primeiro as continuações curtas
  // ("exemplo", "resume", "por quê?") para manter o conceito anterior.
  const projectAnswer = answerFromProjectKnowledge(contextualQuestion);
  if (projectAnswer) return projectAnswer;
  const generalAnswer = answerFromKnowledge(contextualQuestion);
  if (generalAnswer) return generalAnswer;
  const basicAnswer = answerBasicQuestion(contextualQuestion);
  if (basicAnswer) return basicAnswer;

  const behavior = classifyBehavior(question);
  if (behavior.confidence >= 0.5) {
    if (behavior.label === 'gratitude') return 'De nada! Que bom que isso ajudou. Quando precisar, pode continuar daqui. 🐾';
    if (behavior.label === 'apology') return 'Tudo certo. Não precisa se preocupar; podemos continuar de onde paramos. 💛';
    if (behavior.label === 'confusion') return 'Sem problema. Vamos por partes: qual pedaço ficou confuso? Posso tentar com outras palavras ou um exemplo.';
    if (behavior.label === 'frustration') return 'Desculpa, parece que minha resposta não resolveu. Me diz o que ficou errado ou faltou, e eu tento por outro caminho.';
    if (behavior.label === 'praise') return 'Que bom que agora deu certo! Vou considerar teu retorno para ajustar minhas próximas respostas. 💛';
    if (behavior.label === 'sadness') return 'Poxa, sinto muito que o dia esteja difícil. Quer me contar o que aconteceu ou prefere conversar sobre outra coisa?';
    if (behavior.label === 'request_example') return 'Claro. Qual assunto tu queres ver em um exemplo prático?';
    if (behavior.label === 'request_simplify') return 'Posso simplificar. Me diz qual parte ou assunto queres que eu explique de outro jeito.';
    if (behavior.label === 'request_details') return 'Claro, vamos aprofundar. Qual parte queres explorar primeiro?';
  }

  const conversational = localConversationalReply(question);
  if (conversational) return conversational;
  return localUnknownReply(question);
}

function createMessage(role, text, options = {}) {
  const message = { role, text: String(text), time: Date.now(), id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, surface: options.surface || activeMessageSurface || 'widget', ...options };
  messageMotionStates.set(message, 'entering');
  chatMessages.push(message);
  chatMessages = chatMessages.slice(-60);
  if (state.rememberConversation) {
    state.messages = filterPersistableMessages(chatMessages, MAX_SAVED_MESSAGES);
  }
  renderChat();
  if (!message.externalProvider) scheduleSave();
  return message;
}

function renderChat() {
  const list = document.getElementById('nt-companion-messages');
  if (!list) return;
  const existingIds = new Set(Array.from(list.children, item => item.dataset.messageId));
  for (const message of chatMessages) {
    if (existingIds.has(message.id) && messageMotionStates.get(message) === 'entering') {
      messageMotionStates.set(message, 'visible');
    }
  }
  list.replaceChildren();
  if (shouldShowSosoWelcomeArt(chatMessages)) {
    const welcomeArt = document.createElement('img');
    welcomeArt.className = 'nt-soso-welcome-art';
    welcomeArt.src = './assets/soso-welcome-morning.webp';
    welcomeArt.alt = '';
    welcomeArt.setAttribute('aria-hidden', 'true');
    welcomeArt.decoding = 'async';
    welcomeArt.loading = 'lazy';
    welcomeArt.width = 1200;
    welcomeArt.height = 800;
    list.appendChild(welcomeArt);
  }
  for (const message of chatMessages) {
    const item = document.createElement('article');
    item.className = `nt-chat-message is-${message.role}`;
    item.dataset.messageId = message.id;
    item.dataset.component = 'message';
    const messageState = messageMotionStates.get(message) || 'visible';
    motion.set(item, messageState);
    if (messageState === 'entering') {
      item.addEventListener('animationend', event => {
        if (event.animationName !== 'nt-motion-message-enter') return;
        messageMotionStates.set(message, 'visible');
        motion.set(item, 'visible');
      }, { once: true });
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        messageMotionStates.set(message, 'visible');
        motion.set(item, 'visible');
      }
    }
    if (message.pending) item.setAttribute('aria-busy', 'true');
    if (message.role === 'user' && message.author) {
      const author = document.createElement('small');
      author.className = 'nt-chat-author';
      author.textContent = message.author;
      item.appendChild(author);
    }
    const content = document.createElement('p');
    content.textContent = message.text;
    item.appendChild(content);
    if (message.role === 'assistant' && typeof message.googleSearchQuery === 'string' && message.googleSearchQuery.trim()) {
      const searchUrl = new URL('https://www.google.com/search');
      searchUrl.searchParams.set('q', message.googleSearchQuery.slice(0, 200));
      const searchLink = document.createElement('a');
      searchLink.className = 'nt-chat-save-memory nt-chat-google-search';
      searchLink.href = searchUrl.toString();
      searchLink.target = '_blank';
      searchLink.rel = 'noopener noreferrer';
      searchLink.textContent = 'Abrir resultados no Google ↗';
      item.appendChild(searchLink);
    }
    if (message.role === 'assistant' && message.studyBoardId) {
      const studyBoard = state.studyBoards.find(board => board.id === message.studyBoardId);
      if (studyBoard) item.appendChild(createStudyCardElement(studyBoard, true));
    }
    if (message.pending && !message.text) {
      const typing = document.createElement('span');
      typing.className = 'nt-chat-typing';
      typing.dataset.component = 'soso';
      motion.set(typing, 'thinking');
      typing.textContent = 'Soso está pensando';
      typing.setAttribute('aria-label', 'Soso está escrevendo uma resposta');
      item.appendChild(typing);
    }
    if (message.role === 'user' && !message.savedMemoryId && message.text.trim().length >= 12) {
      const saveButton = document.createElement('button');
      saveButton.type = 'button';
      saveButton.className = 'nt-chat-save-memory';
      saveButton.dataset.action = 'save-message-memory';
      saveButton.dataset.message = message.id;
      saveButton.textContent = 'Guardar como lembrança';
      item.appendChild(saveButton);
    }
    if (message.role === 'assistant' && pendingExternalQuestions.has(message.id)) {
      const externalButton = document.createElement('button');
      externalButton.type = 'button';
      externalButton.className = 'nt-chat-save-memory nt-chat-groq-optin';
      externalButton.dataset.action = 'ask-external-ai';
      externalButton.dataset.message = message.id;
      externalButton.textContent = 'Pedir uma resposta opcional à Groq';
      item.appendChild(externalButton);
      const disclosure = document.createElement('small');
      disclosure.className = 'nt-chat-groq-note';
      disclosure.textContent = 'Só a pergunta digitada, sem histórico, memórias, fotos ou áudio. Você confirma antes de enviar.';
      item.appendChild(disclosure);
    }
    if (message.role === 'assistant' && !message.welcome && !message.pending && message.questionSignals) {
      const feedback = document.createElement('div');
      feedback.className = 'nt-chat-feedback';
      if (message.feedbackGiven) {
        const note = document.createElement('small');
        note.className = 'nt-feedback-note';
        note.textContent = 'Obrigado pelo feedback. Já ajustei meu aprendizado. 💛';
        feedback.appendChild(note);
      } else {
        feedback.innerHTML = `<span>Minha resposta ajudou?</span><button type="button" data-action="feedback" data-value="good" data-message="${escapeHTML(message.id)}">Sim 💛</button><button type="button" data-action="feedback" data-value="bad" data-message="${escapeHTML(message.id)}">Ainda não</button>`;
      }
      item.appendChild(feedback);
    }
    const time = document.createElement('time');
    time.dateTime = new Date(message.time || Date.now()).toISOString();
    time.textContent = new Date(message.time || Date.now()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    item.appendChild(time);
    list.appendChild(item);
  }
  list.scrollTop = list.scrollHeight;
  renderStudyConversation();
}

export function selectStudyConversationMessages(messages, limit = 18) {
  return (Array.isArray(messages) ? messages : [])
    .filter(message => message && message.surface === 'study')
    .slice(-Math.max(1, Number(limit) || 18));
}

function renderStudyConversation() {
  const list = document.getElementById('study-answer-log');
  if (!list) return;
  list.replaceChildren();
  const messages = selectStudyConversationMessages(chatMessages, 18);
  if (!messages.length) {
    const empty = document.createElement('p');
    empty.className = 'study-answer-empty';
    empty.textContent = 'A conversa de Estudos aparecerá aqui. Faça uma pergunta para começar.';
    list.appendChild(empty);
    return;
  }
  for (const message of messages) {
    const item = document.createElement('article');
    item.className = `study-answer-message is-${message.role}`;
    const content = document.createElement('p');
    content.textContent = message.text || (message.pending ? 'Soso está pensando…' : '');
    item.appendChild(content);
    if (message.role === 'assistant' && message.googleSearchQuery) {
      const link = document.createElement('a');
      const url = new URL('https://www.google.com/search');
      url.searchParams.set('q', String(message.googleSearchQuery).slice(0, 200));
      link.href = url.toString();
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Pesquisar fontes no Google ↗';
      item.appendChild(link);
    }
    if (message.role === 'assistant' && message.studyBoardId) {
      const board = state.studyBoards.find(candidate => candidate.id === message.studyBoardId);
      if (board) item.appendChild(createStudyCardElement(board, true));
    }
    list.appendChild(item);
  }
  list.scrollTop = list.scrollHeight;
}

function renderMemories() {
  const list = document.getElementById('nt-companion-memory-list');
  const count = document.getElementById('nt-companion-memory-count');
  if (!list || !count) return;
  const query = normalizeText(memorySearchQuery);
  const visible = state.memories.filter(memory => {
    const authorOK = memoryAuthorFilter === 'todos' || memory.author === memoryAuthorFilter;
    const haystack = normalizeText(`${memory.title || ''} ${memory.text || memory.summary || ''} ${(memory.tags || []).join(' ')} ${memory.sourceLabel || ''}`);
    return authorOK && (!query || haystack.includes(query));
  });
  visible.sort((a, b) => {
    if (memorySortMode === 'titulo') return String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR');
    const aDate = Number(a.ts || a.createdAt || 0), bDate = Number(b.ts || b.createdAt || 0);
    return memorySortMode === 'antigas' ? aDate - bDate : bDate - aDate;
  });
  count.textContent = `${visible.length} de ${state.memories.length}`;
  list.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement('p');
    empty.className = 'nt-memory-empty';
    empty.textContent = state.memories.length
      ? 'Nenhuma lembrança corresponde a essa busca ou filtro.'
      : 'Ainda não guardamos histórias. Vocês podem importar as memórias do site ou escrever a primeira aqui.';
    list.appendChild(empty);
    return;
  }

  visible.forEach(memory => {
    const card = document.createElement('article');
    card.className = 'nt-memory-card';
    const title = document.createElement('h4');
    title.textContent = memory.title || memory.sourceLabel || 'Lembrança';
    const body = document.createElement('p');
    body.textContent = String(memory.text || memory.summary || '').slice(0, 620);
    const meta = document.createElement('small');
    meta.textContent = [memory.author, memory.sourceLabel, dateLabel(memory.ts || memory.createdAt)].filter(Boolean).join(' · ');
    const actions = document.createElement('div');
    actions.className = 'nt-memory-card-actions';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'nt-memory-edit';
    edit.dataset.action = 'edit-memory';
    edit.dataset.memory = memory.id;
    edit.textContent = 'Editar';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'nt-memory-remove';
    remove.dataset.action = 'remove-memory';
    remove.dataset.memory = memory.id;
    remove.textContent = 'Remover';
    actions.append(edit, remove);
    card.append(title, body, meta, actions);
    list.appendChild(card);
  });
}

function editMemory(id) {
  const memory = state.memories.find(item => item.id === id);
  if (!memory) return;
  const title = window.prompt('Título da lembrança:', memory.title || '');
  if (title === null) return;
  const text = window.prompt('Texto da lembrança:', memory.text || memory.summary || '');
  if (text === null) return;
  const cleanTitle = title.trim().slice(0, 100);
  const cleanText = text.trim().slice(0, 1800);
  if (cleanText.length < 3) {
    createMessage('assistant', 'A lembrança precisa ter pelo menos três caracteres. Não alterei o registro.');
    return;
  }
  const duplicate = state.memories.some(item => item.id !== id &&
    normalizeText(`${item.title || ''} ${item.text || item.summary || ''}`) === normalizeText(`${cleanTitle} ${cleanText}`));
  if (duplicate) {
    createMessage('assistant', 'Já existe uma lembrança com esse mesmo conteúdo. Não salvei uma cópia.');
    return;
  }
  memory.title = cleanTitle || 'Lembrança';
  memory.text = cleanText;
  memory.tags = classifyTopics(`${cleanTitle} ${cleanText}`);
  memory.editedAt = Date.now();
  renderMemories();
  scheduleSave();
  createMessage('assistant', 'Atualizei essa lembrança no caderno. 📖');
}

function exportReadableMemories() {
  const lines = [
    'SOSO — CADERNO DE MEMÓRIAS',
    `Exportado em ${new Date().toLocaleString('pt-BR')}`,
    `Total: ${state.memories.length} lembranças`,
    '',
  ];
  for (const [index, memory] of state.memories.entries()) {
    lines.push(`${index + 1}. ${memory.title || memory.sourceLabel || 'Lembrança'}`);
    lines.push(`Autor: ${memory.author || 'Não informado'} | Data: ${dateLabel(memory.ts || memory.createdAt) || 'Não informada'}`);
    lines.push(`Origem: ${memory.sourceLabel || 'Registro local'}`);
    lines.push(String(memory.text || memory.summary || '').trim());
    lines.push('');
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `pestinha-caderno-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  createMessage('assistant', 'Preparei uma versão em texto do caderno, fácil de ler e imprimir. Lembrem-se de que ela contém histórias pessoais.');
}

function clearAllMemories() {
  if (!state.memories.length) {
    createMessage('assistant', 'Meu caderno já está vazio.');
    return;
  }
  if (!window.confirm(`Apagar definitivamente as ${state.memories.length} lembranças guardadas pelo Soso neste aparelho? Essa ação não pode ser desfeita sem um backup.`)) return;
  state.memories = [];
  state.importedSources = [];
  lastRetrievedMemoryIds = [];
  lastRetrievedMemoryIndex = 0;
  renderMemories();
  scheduleSave();
  createMessage('assistant', 'O caderno do Soso foi esvaziado neste aparelho. Isso não apaga as memórias originais da Casinha, do Love City ou de outras áreas do site.');
}

function sanitizeStudySourceUrl(value) {
  try {
    const url = new URL(String(value || ''));
    const allowedHosts = [
      'github.com', 'pt.wikipedia.org', 'pt.wikibooks.org',
      'pt.wikisource.org', 'en.wikisource.org', 'www.gutenberg.org', 'gutenberg.org',
    ];
    if (url.protocol !== 'https:' || !allowedHosts.includes(url.hostname)) return '';
    return url.href.slice(0, 700);
  } catch (_) {
    return '';
  }
}

function sanitizeStudyBoard(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const title = String(value.title || '').trim().slice(0, 120);
  const summary = String(value.summary || '').trim().slice(0, 1800);
  if (!title || !summary) return null;
  const rawDiagram = value.diagram && typeof value.diagram === 'object' ? value.diagram : null;
  let diagram = null;
  if (rawDiagram && ['flow', 'cycle', 'compare', 'outline'].includes(rawDiagram.type)) {
    const key = rawDiagram.type === 'compare' ? 'items' : 'nodes';
    const list = Array.isArray(rawDiagram[key]) ? rawDiagram[key].slice(0, 8) : [];
    const items = list.map(item => ({
      label: String(item?.label || '').slice(0, 90),
      detail: String(item?.detail || '').slice(0, 320),
    })).filter(item => item.label);
    if (items.length) {
      diagram = {
        type: rawDiagram.type,
        title: String(rawDiagram.title || 'Esquema visual').slice(0, 120),
        [key]: items,
      };
    }
  }
  const rawQuiz = value.quiz && typeof value.quiz === 'object' ? value.quiz : null;
  let quiz = null;
  if (rawQuiz) {
    const options = Array.isArray(rawQuiz.options) ? rawQuiz.options.slice(0, 5).map(option => String(option).slice(0, 300)) : [];
    const answer = Number(rawQuiz.answer);
    if (String(rawQuiz.prompt || '').trim() && options.length >= 2 && Number.isInteger(answer) && answer >= 0 && answer < options.length) {
      const selectedIndex = Number.isInteger(rawQuiz.selectedIndex) && rawQuiz.selectedIndex >= 0 && rawQuiz.selectedIndex < options.length
        ? rawQuiz.selectedIndex
        : null;
      quiz = {
        id: String(rawQuiz.id || '').slice(0, 100),
        prompt: String(rawQuiz.prompt).slice(0, 1400),
        options,
        answer,
        explanation: String(rawQuiz.explanation || '').slice(0, 1400),
        difficulty: String(rawQuiz.difficulty || '').slice(0, 32),
        skill: String(rawQuiz.skill || '').slice(0, 180),
        commonError: String(rawQuiz.commonError || '').slice(0, 400),
        whyWrong: String(rawQuiz.whyWrong || '').slice(0, 600),
        reviewHint: String(rawQuiz.reviewHint || '').slice(0, 400),
        selectedIndex,
        revealed: Boolean(rawQuiz.revealed) && selectedIndex !== null,
      };
    }
  }
  const reaction = ['helpful', 'unclear'].includes(value.reaction) ? value.reaction : null;
  return {
    id: String(value.id || ('study-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8))).slice(0, 100),
    title,
    question: String(value.question || '').slice(0, 500),
    summary,
    example: String(value.example || '').slice(0, 900),
    detail: String(value.detail || '').slice(0, 900),
    intent: String(value.intent || 'explain').slice(0, 30),
    diagram,
    source: String(value.source || 'Material local do Soso').slice(0, 120),
    sourceUrl: sanitizeStudySourceUrl(value.sourceUrl),
    relatedTopics: Array.isArray(value.relatedTopics) ? value.relatedTopics.slice(0, 5).map(item => String(item).slice(0, 90)).filter(Boolean) : [],
    quiz,
    author: ['Pietro', 'Emilly', 'Pietro e Emilly'].includes(value.author) ? value.author : 'Pietro',
    createdAt: Number(value.createdAt) || Date.now(),
    reaction,
    questionSignals: value.questionSignals && typeof value.questionSignals === 'object'
      ? Object.fromEntries(['carinho', 'brincadeira', 'conversa', 'historia', 'elogio', 'frustracao', 'quietude', 'curiosidade', 'descanso', 'voz'].map(key => [key, Math.max(0, Math.min(1, Number(value.questionSignals[key]) || 0))]))
      : null,
    questionTopics: Array.isArray(value.questionTopics) ? value.questionTopics.slice(0, 12).map(item => String(item).slice(0, 32)) : [],
  };
}

function makeStudyTextBlock(parent, label, text, className = '') {
  const value = String(text || '').trim();
  if (!value) return;
  const block = document.createElement('section');
  block.className = 'nt-study-text-block' + (className ? ' ' + className : '');
  const heading = document.createElement('strong');
  heading.textContent = label;
  const paragraph = document.createElement('p');
  paragraph.textContent = value;
  block.append(heading, paragraph);
  parent.appendChild(block);
}

function createStudyQuizElement(board, compact = false) {
  const quiz = board.quiz;
  if (!quiz) return null;
  const section = document.createElement('section');
  section.className = 'nt-study-quiz';
  const label = document.createElement('div');
  label.className = 'nt-study-quiz-label';
  label.textContent = 'QUESTÃO DE TREINO' + (quiz.difficulty ? ' · ' + quiz.difficulty.toUpperCase() : '');
  const prompt = document.createElement('p');
  prompt.className = 'nt-study-quiz-prompt';
  prompt.textContent = quiz.prompt;
  section.append(label, prompt);
  if (quiz.skill) {
    const skill = document.createElement('small');
    skill.className = 'nt-study-quiz-skill';
    skill.textContent = 'Habilidade: ' + quiz.skill;
    section.appendChild(skill);
  }

  if (compact) {
    const hint = document.createElement('small');
    hint.className = 'nt-study-quiz-hint';
    hint.textContent = quiz.revealed ? 'Questão já respondida no Mural.' : 'Abre o Mural de Estudos para escolher uma alternativa.';
    section.appendChild(hint);
    return section;
  }

  const choices = document.createElement('div');
  choices.className = 'nt-study-quiz-options';
  quiz.options.forEach((option, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nt-study-quiz-option';
    if (quiz.revealed && index === quiz.answer) button.classList.add('is-correct');
    if (quiz.revealed && index === quiz.selectedIndex && index !== quiz.answer) button.classList.add('is-wrong');
    button.dataset.action = 'study-quiz-answer';
    button.dataset.studyId = board.id;
    button.dataset.optionIndex = String(index);
    button.textContent = String.fromCharCode(65 + index) + ') ' + option;
    button.disabled = Boolean(quiz.revealed);
    button.setAttribute('aria-pressed', String(index === quiz.selectedIndex));
    choices.appendChild(button);
  });
  section.appendChild(choices);

  if (quiz.revealed) {
    const correct = quiz.selectedIndex === quiz.answer;
    const result = document.createElement('strong');
    result.className = 'nt-study-quiz-result ' + (correct ? 'is-correct' : 'is-wrong');
    result.textContent = correct
      ? 'Resposta correta! Boa resolução.'
      : 'Ainda não. A alternativa correta é ' + String.fromCharCode(65 + quiz.answer) + '.';
    section.appendChild(result);
    makeStudyTextBlock(section, 'Resolução comentada', quiz.explanation, 'nt-study-quiz-explanation');
    if (!correct && quiz.commonError) makeStudyTextBlock(section, 'Erro comum', quiz.commonError);
    if (!correct && quiz.whyWrong) makeStudyTextBlock(section, 'Onde costuma acontecer o erro', quiz.whyWrong);
    if (quiz.reviewHint) makeStudyTextBlock(section, 'Dica para revisar', quiz.reviewHint);
  }
  return section;
}

function createStudyCardElement(board, compact = false) {
  const card = document.createElement('article');
  card.className = 'nt-study-card' + (compact ? ' is-compact' : '');
  card.dataset.studyId = board.id;

  const meta = document.createElement('div');
  meta.className = 'nt-study-card-meta';
  meta.textContent = (board.intent === 'compare' ? 'COMPARAÇÃO' : 'MATERIAL DE ESTUDO') + ' · ' +
    new Date(board.createdAt || Date.now()).toLocaleDateString('pt-BR');
  const title = document.createElement('h3');
  title.textContent = board.title;
  card.append(meta, title);

  makeStudyTextBlock(card, 'Explicação', board.summary);
  const quizElement = createStudyQuizElement(board, compact);
  if (quizElement) card.appendChild(quizElement);
  if (board.diagram) {
    const diagram = document.createElement('section');
    diagram.className = 'nt-study-diagram is-' + board.diagram.type;
    const heading = document.createElement('strong');
    heading.className = 'nt-study-diagram-title';
    heading.textContent = board.diagram.title || 'Esquema visual';
    diagram.appendChild(heading);
    const list = document.createElement('div');
    list.className = board.diagram.type === 'compare' ? 'nt-study-compare-grid' : board.diagram.type === 'outline' ? 'nt-study-outline' : 'nt-study-flow';
    const items = board.diagram.type === 'compare' ? board.diagram.items : board.diagram.nodes;
    (items || []).forEach((entry, index) => {
      const node = document.createElement('div');
      node.className = 'nt-study-node';
      const nodeTitle = document.createElement('strong');
      nodeTitle.textContent = entry.label;
      const detail = document.createElement('small');
      detail.textContent = entry.detail;
      node.append(nodeTitle, detail);
      list.appendChild(node);
      if (['flow', 'cycle'].includes(board.diagram.type) && index < items.length - 1) {
        const arrow = document.createElement('span');
        arrow.className = 'nt-study-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = board.diagram.type === 'cycle' ? '↻' : '↓';
        list.appendChild(arrow);
      }
    });
    diagram.appendChild(list);
    card.appendChild(diagram);
  }
  if (board.example) makeStudyTextBlock(card, 'Exemplo prático', board.example);
  if (board.detail) makeStudyTextBlock(card, 'Um pouco mais a fundo', board.detail);

  if (board.relatedTopics?.length) {
    const related = document.createElement('section');
    related.className = 'nt-study-related';
    const heading = document.createElement('strong');
    heading.textContent = 'Conexões para explorar';
    related.appendChild(heading);
    const links = document.createElement('div');
    links.className = 'nt-study-related-links';
    board.relatedTopics.forEach(topic => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.action = 'study-related';
      button.dataset.studyId = board.id;
      button.dataset.query = 'Me explica ' + String(topic).slice(0, 75);
      button.textContent = topic;
      links.appendChild(button);
    });
    related.appendChild(links);
    card.appendChild(related);
  }

  const source = document.createElement('small');
  source.className = 'nt-study-source';
  source.textContent = board.source || 'Material local do Soso';
  card.appendChild(source);
  if (board.sourceUrl) {
    const sourceLink = document.createElement('a');
    sourceLink.className = 'nt-study-source-link';
    sourceLink.href = board.sourceUrl;
    sourceLink.target = '_blank';
    sourceLink.rel = 'noopener noreferrer';
    sourceLink.textContent = 'Abrir fonte original ↗';
    card.appendChild(sourceLink);
  }

  const actions = document.createElement('div');
  actions.className = 'nt-study-actions';
  if (compact) {
    const open = document.createElement('button');
    open.type = 'button';
    open.dataset.action = 'study-open';
    open.dataset.studyId = board.id;
    open.textContent = 'Ver no mural de estudos';
    actions.appendChild(open);
  } else {
    if (board.quiz && !board.quiz.revealed) {
      const waiting = document.createElement('small');
      waiting.className = 'nt-study-quiz-hint';
      waiting.textContent = 'Responde à questão para avaliar se a resolução ficou clara.';
      actions.appendChild(waiting);
    } else {
      const helpful = document.createElement('button');
      helpful.type = 'button';
      helpful.dataset.action = 'study-reaction';
      helpful.dataset.value = 'helpful';
      helpful.dataset.studyId = board.id;
      helpful.textContent = board.reaction === 'helpful' ? '✓ Ajudou' : '👍 Ajudou';
      helpful.setAttribute('aria-pressed', String(board.reaction === 'helpful'));
      helpful.disabled = Boolean(board.reaction);

      const unclear = document.createElement('button');
      unclear.type = 'button';
      unclear.dataset.action = 'study-reaction';
      unclear.dataset.value = 'unclear';
      unclear.dataset.studyId = board.id;
      unclear.textContent = board.reaction === 'unclear' ? '✓ Preciso de outra explicação' : '🤔 Não entendi';
      unclear.setAttribute('aria-pressed', String(board.reaction === 'unclear'));
      unclear.disabled = Boolean(board.reaction);
      actions.append(helpful, unclear);
    }

    const search = document.createElement('button');
    search.type = 'button';
    search.dataset.action = 'study-search';
    search.dataset.studyId = board.id;
    search.textContent = '🔎 Pesquisar no Google';
    actions.appendChild(search);
  }
  card.appendChild(actions);
  return card;
}

function renderStudyTimer() {
  const timer = createStudyTimerState(state.studyTimer);
  state.studyTimer = timer;
  const display = document.getElementById('nt-study-timer-display');
  const mode = document.getElementById('nt-study-timer-mode');
  const sessions = document.getElementById('nt-study-timer-sessions');
  if (display) display.textContent = formatStudyTimer(timer.remainingSeconds);
  if (mode) mode.textContent = timer.mode === 'focus' ? 'Foco' : 'Pausa';
  if (sessions) sessions.textContent = `${timer.completedSessions} bloco${timer.completedSessions === 1 ? '' : 's'} concluído${timer.completedSessions === 1 ? '' : 's'}`;
  document.querySelectorAll('[data-study-timer-display]').forEach(el => { el.textContent = formatStudyTimer(timer.remainingSeconds); });
  document.querySelectorAll('[data-study-timer-mode]').forEach(el => { el.textContent = timer.mode === 'focus' ? 'Foco' : 'Pausa'; });
  document.querySelectorAll('[data-study-timer-sessions]').forEach(el => { el.textContent = `${timer.completedSessions} bloco${timer.completedSessions === 1 ? '' : 's'} concluído${timer.completedSessions === 1 ? '' : 's'}`; });
  document.querySelectorAll('[data-action="study-timer-toggle"]').forEach(toggle => {
    toggle.textContent = timer.running ? 'Pausar' : 'Começar';
    toggle.setAttribute('aria-pressed', String(timer.running));
  });
  const focus = document.getElementById('nt-study-timer-focus');
  const pause = document.getElementById('nt-study-timer-break');
  if (focus && document.activeElement !== focus) focus.value = String(timer.focusMinutes);
  if (pause && document.activeElement !== pause) pause.value = String(timer.breakMinutes);
}

function tickStudyTimerNow() {
  const result = tickStudyTimer(state.studyTimer, Date.now());
  state.studyTimer = result.state;
  renderStudyTimer();
  if (result.completed) {
    const message = state.studyTimer.mode === 'break'
      ? 'Bloco concluído. Hora de respirar um pouco antes de continuar. ☕'
      : 'Pausa encerrada. Quando quiseres, começamos outro bloco de foco. 📚';
    createMessage('assistant', message);
    showReplyBubble(message);
    if (state.speakResponses) speak(message);
    scheduleSave();
  }
}

function ensureStudyTimerTicker() {
  if (studyTimerInterval) return;
  studyTimerInterval = window.setInterval(tickStudyTimerNow, 1000);
}

function handleStudyTimerAction(button) {
  const action = button.dataset.action;
  if (action === 'study-timer-toggle') {
    const timerRoot = button.closest('[data-study-timer]');
    const focus = timerRoot?.querySelector('[data-study-timer-focus]') || document.getElementById('nt-study-timer-focus');
    const pause = timerRoot?.querySelector('[data-study-timer-break]') || document.getElementById('nt-study-timer-break');
    state.studyTimer = setStudyTimerDurations(state.studyTimer, {
      focusMinutes: focus?.value,
      breakMinutes: pause?.value,
    });
    state.studyTimer = toggleStudyTimer(state.studyTimer, Date.now());
  } else if (action === 'study-timer-reset') {
    state.studyTimer = createStudyTimerState({ ...state.studyTimer, running: false, lastTickAt: null });
    state.studyTimer.remainingSeconds = (state.studyTimer.mode === 'break' ? state.studyTimer.breakMinutes : state.studyTimer.focusMinutes) * 60;
  }
  ensureStudyTimerTicker();
  renderStudyTimer();
  scheduleSave();
}

function renderStudyBoards() {
  const list = document.getElementById('nt-companion-study-board-list');
  const mainList = document.getElementById('study-board-list');
  const count = document.getElementById('nt-companion-study-count');
  const lists = [list, mainList].filter(Boolean);
  if (!lists.length) return;
  renderStudyTimer();
  if (count) count.textContent = String(state.studyBoards.length);
  document.querySelectorAll('[data-study-count]').forEach(el => { el.textContent = String(state.studyBoards.length); });
  lists.forEach(target => target.replaceChildren());
  if (!state.studyBoards.length) {
    const empty = document.createElement('p');
    empty.className = 'nt-study-empty';
    empty.textContent = 'Ainda não há materiais aqui. Peça ao Soso: “me explica fotossíntese”, “faz um esquema de mitose”, “compara mitose e meiose” ou “me passa uma questão de cinemática”.';
    lists.forEach(target => target.appendChild(empty.cloneNode(true)));
    return;
  }
  [...state.studyBoards].sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
    .forEach(board => lists.forEach(target => target.appendChild(createStudyCardElement(board, false))));
}

function handleStudyBoardAction(button) {
  const board = state.studyBoards.find(item => item.id === button.dataset.studyId);
  if (!board) return;
  const action = button.dataset.action;

  if (action === 'study-open') {
    setTab('estudos');
    return;
  }

  if (action === 'study-related') {
    const query = String(button.dataset.query || '').trim().slice(0, 120);
    if (query) void submitQuestion(query);
    return;
  }

  if (action === 'study-quiz-answer') {
    if (!board.quiz || board.quiz.revealed) return;
    const optionIndex = Number(button.dataset.optionIndex);
    if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= board.quiz.options.length) return;
    board.quiz.selectedIndex = optionIndex;
    board.quiz.revealed = true;
    const correct = optionIndex === board.quiz.answer;
    if (board.questionSignals) brain.reward(board.questionSignals, correct ? 0.65 : -0.4);
    updateLearnedTopics(board.questionTopics || [], correct ? 0.6 : -0.2);
    state.interactions++;
    const answerLabel = String.fromCharCode(65 + board.quiz.answer);
    const answerText = board.quiz.options[board.quiz.answer];
    const feedback = correct
      ? 'Acertou! A alternativa ' + answerLabel + ' está correta. 🧠'
      : 'A alternativa correta é ' + answerLabel + ') ' + answerText + '. Vamos conferir o raciocínio.';
    const explanation = board.quiz.explanation || 'Revê o enunciado e compara cada alternativa com o conceito estudado.';
    const reply = feedback + '\\n\\n' + explanation + (!correct && board.quiz.reviewHint ? '\\n\\nDica: ' + board.quiz.reviewHint : '');
    renderStudyBoards();
    renderChat();
    renderBrainStats();
    scheduleSave();
    createMessage('assistant', reply, {
      questionSignals: board.questionSignals || [],
      questionTopics: board.questionTopics || [],
      questionText: board.question || board.quiz.prompt,
      studyId: board.id,
      studyBoardId: board.id,
    });
    showReplyBubble(feedback);
    if (state.speakResponses) speak(feedback);
    return;
  }

  if (action === 'study-search') {
    const query = String(board.title || '').trim().slice(0, 200);
    if (!query) return;
    setTab('conversa');
    const reply = 'Preparei uma pesquisa complementar sobre "' + query + '". Os resultados abrem no Google para você conferir as fontes.';
    createMessage('assistant', reply, { googleSearchQuery: query });
    showReplyBubble(reply);
    if (state.speakResponses) speak(reply);
    return;
  }

  if (action !== 'study-reaction' || board.reaction) return;
  const helpful = button.dataset.value === 'helpful';
  board.reaction = helpful ? 'helpful' : 'unclear';
  if (board.questionSignals) brain.reward(board.questionSignals, helpful ? 0.7 : -0.45);
  updateLearnedTopics(board.questionTopics || [], helpful ? 0.45 : -0.15);
  state.studyDifficulty = recordStudyDifficulty(state.studyDifficulty, board, helpful);
  state.interactions++;
  renderStudyBoards();
  renderChat();
  renderBrainStats();
  scheduleSave();

  if (!helpful) {
    const adaptation = chooseStudyAdaptation(board);
    const extra = `${adaptation.label} sobre ${board.title}: ${adaptation.text}\n\n${makeStudyVerification(board)}`;
    createMessage('assistant', extra, {
      studyId: board.id,
      studyBoardId: board.id,
      studyAdaptation: adaptation.strategy,
    });
    showReplyBubble(extra);
    if (state.speakResponses) speak(extra);
  }
}

function renderBrainStats() {
  const stats = brain.getStats();
  const neurons = document.getElementById('nt-companion-neurons');
  const synapses = document.getElementById('nt-companion-synapses');
  const learned = document.getElementById('nt-companion-learned');
  const topics = document.getElementById('nt-companion-topics');
  const behaviorInfo = document.getElementById('nt-companion-behavior-info');
  const actionInfo = document.getElementById('nt-companion-action-info');
  const studyIntentInfo = document.getElementById('nt-companion-study-intent-info');
  if (neurons) neurons.textContent = String(stats.neurons);
  if (synapses) synapses.textContent = stats.synapses.toLocaleString('pt-BR');
  if (learned) learned.textContent = String(stats.trainingEvents);
  if (topics) {
    const sorted = Object.entries(state.learnedTopics || {}).filter(([, value]) => value > 0.5).sort((a, b) => b[1] - a[1]).slice(0, 5);
    topics.textContent = sorted.length ? sorted.map(([key]) => key[0].toUpperCase() + key.slice(1)).join(' · ') : 'Ainda estou conhecendo os assuntos de vocês.';
  }
  const behaviorStats = getBehaviorModelStats();
  if (behaviorInfo) behaviorInfo.textContent = `${behaviorStats.examples} exemplos em português · ${behaviorStats.labels} categorias · classificação local`;
  if (actionInfo) actionInfo.textContent = `${getSiteActionTargets().length} seções autorizadas · abas do Soso · ações de cuidado`;
  const studyStats = getStudyIntentStats();
  const radarStats = getRadarKnowledgeStats();
  if (studyIntentInfo) studyIntentInfo.textContent = `${studyStats.examples} exemplos de intenção · ${studyStats.categories} categorias · ${radarStats.documents} docs + ${radarStats.authorialQuestions} questões do Radar EEAR · recuperação local + fontes abertas`;
}

function setTab(tab) {
  document.querySelectorAll('#nt-companion-widget [data-companion-tab]').forEach(button => {
    button.classList.toggle('is-active', button.dataset.companionTab === tab);
  });
  document.querySelectorAll('#nt-companion-widget [data-companion-view]').forEach(view => {
    view.hidden = view.dataset.companionView !== tab;
  });
  if (tab === 'memorias') renderMemories();
  if (tab === 'estudos') renderStudyBoards();
  if (tab === 'cerebro') renderBrainStats();
}

function openPanel(open = true) {
  const panel = document.getElementById('nt-companion-panel');
  const launcher = document.getElementById('nt-companion-launcher');
  if (!panel) return;
  clearTimeout(panelCloseTimer);
  panelCloseTimer = null;
  isOpen = Boolean(open);
  if (launcher) {
    launcher.setAttribute('aria-expanded', String(isOpen));
    launcher.classList.toggle('is-open', isOpen);
    applyAvatarInteractionToElement(launcher, avatarInteraction?.getState() || 'tranquila');
  }
  if (!isOpen) {
    stopListening();
    stopWakeListening();
    interruptSpeech();
    panel.dataset.state = 'closing';
    launcher?.focus({ preventScroll: true });
    panel.inert = true;
    panel.setAttribute('aria-hidden', 'true');
    const finishClose = () => {
      if (isOpen) return;
      panelCloseTimer = null;
      panel.hidden = true;
      panel.dataset.state = 'closed';
    };
    if (panel.hidden || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) finishClose();
    else panelCloseTimer = window.setTimeout(finishClose, 180);
    return;
  }
  panel.hidden = false;
  panel.inert = false;
  panel.setAttribute('aria-hidden', 'false');
  panel.dataset.state = 'open';
  if (isOpen) {
    setTab('conversa');
    renderChat();
    const avoidMobileKeyboard = window.matchMedia?.('(max-width: 560px), (hover: none) and (pointer: coarse)').matches;
    const initialFocus = avoidMobileKeyboard
      ? panel
      : document.getElementById('nt-companion-input');
    initialFocus?.focus({ preventScroll: true });
    if (hasSavedVoiceOptIn() && !wakeListeningEnabled) void restoreSavedVoiceOnGesture();
  }
}

async function restoreSavedVoiceOnGesture() {
  const permission = await readMicrophonePermission();
  if (permission === 'granted') {
    await enableWakeListening({ conversation: true, restored: true });
  } else {
    updateWakeButton();
  }
}

function interruptSpeech() {
  speechSequence += 1;
  isSpeaking = false;
  lastSpokenText = '';
  try { window.speechSynthesis?.cancel(); } catch (_) {}
}

function speak(text) {
  if (!('speechSynthesis' in window) || !text) return false;
  const spoken = toSpeechText(text, 900);
  if (!spoken) return false;
  try {
    const sequence = ++speechSequence;
    window.speechSynthesis.cancel();
    lastSpokenText = normalizeText(spoken);
    lastSpokenAt = 0;
    isSpeaking = true;
    const finishSpeaking = () => {
      if (sequence !== speechSequence) return;
      isSpeaking = false;
      // O reconhecimento pode entregar o eco depois do evento onend da síntese.
      lastSpokenAt = Date.now();
    };
    const Utterance = window.SpeechSynthesisUtterance;
    if (typeof Utterance !== 'function' || typeof window.speechSynthesis.speak !== 'function') throw new Error('speech synthesis unavailable');
    const utterance = new Utterance(spoken);
    utterance.lang = 'pt-BR';
    utterance.rate = 0.96;
    utterance.pitch = 1.08;
    const voices = typeof window.speechSynthesis.getVoices === 'function' ? window.speechSynthesis.getVoices() : [];
    utterance.voice = voices.find(voice => /^pt-BR/i.test(voice.lang)) || voices.find(voice => /^pt/i.test(voice.lang)) || null;
    utterance.onend = finishSpeaking;
    utterance.onerror = finishSpeaking;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch (_) {
    isSpeaking = false;
    lastSpokenText = '';
    return false;
  }
}

function isLikelySpeechEcho(transcript) {
  return isSpeechEcho(transcript, lastSpokenText, lastSpokenAt, isSpeaking);
}

function stopListening() {
  try { recognition?.stop(); } catch (_) {}
  recognition = null;
  isListening = false;
  const button = document.getElementById(listeningSurface === 'study' ? 'study-question-mic' : 'nt-companion-mic');
  if (button) {
    button.classList.remove('is-listening');
    button.setAttribute('aria-label', 'Falar com o Soso');
    button.setAttribute('aria-pressed', 'false');
  }
}

function focusConversationInput(surface = listeningSurface) {
  const inputId = surface === 'study' ? 'study-question-input' : 'nt-companion-input';
  document.getElementById(inputId)?.focus({ preventScroll: true });
}

async function startListening(surface = 'widget') {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    const status = document.getElementById(surface === 'study' ? 'study-voice-status' : 'nt-companion-voice-status');
    if (status) status.textContent = 'Este navegador não oferece transcrição por voz. Digite a pergunta abaixo; a conversa continua funcionando normalmente.';
    focusConversationInput(surface);
    createMessage('assistant', 'Este navegador não oferece transcrição por voz. Você pode digitar normalmente; o balão continua mostrando minhas respostas e a leitura em voz alta é opcional.');
    return;
  }
  if (isListening) { stopListening(); return; }
  interruptSpeech();
  listeningSurface = surface === 'study' ? 'study' : 'widget';
  const inputId = listeningSurface === 'study' ? 'study-question-input' : 'nt-companion-input';
  const buttonId = listeningSurface === 'study' ? 'study-question-mic' : 'nt-companion-mic';
  const status = document.getElementById(listeningSurface === 'study' ? 'study-voice-status' : 'nt-companion-voice-status');
  if (!window.isSecureContext) {
    if (status) status.textContent = 'A voz precisa de uma página HTTPS. Você ainda pode digitar e conversar comigo.';
    focusConversationInput(surface);
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    if (status) status.textContent = 'Este navegador não oferece acesso ao microfone. Digite sua pergunta; a conversa continua funcionando.';
    focusConversationInput(surface);
    return;
  }
  try {
    if (status) status.textContent = 'Solicitando permissão do microfone…';
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(track => track.stop());
  } catch (_) {
    if (status) status.textContent = 'Microfone bloqueado. Permita o acesso nas configurações do site ou digite sua pergunta.';
    focusConversationInput(surface);
    createMessage('assistant', 'Não consegui acessar o microfone. Permita o acesso para falar comigo ou use o campo de texto.');
    return;
  }

  try {
    recognition = new Recognition();
  } catch (_) {
    if (status) status.textContent = 'Este navegador não conseguiu iniciar a voz. Digite sua pergunta normalmente.';
    focusConversationInput(surface);
    recognition = null;
    return;
  }
  recognition.lang = 'pt-BR';
  recognition.interimResults = false;
  recognition.continuous = false;
  recognition.onstart = () => {
    isListening = true;
    const button = document.getElementById(buttonId);
    button?.classList.add('is-listening');
    button?.setAttribute('aria-label', 'Parar de ouvir');
    button?.setAttribute('aria-pressed', 'true');
    setMood('escutando', 'Estou ouvindo… 🎙️');
  };
  recognition.onresult = event => {
    const transcript = event.results?.[0]?.[0]?.transcript || '';
    const input = document.getElementById(inputId);
    if (input) {
      if (transcript.trim()) voiceInputOrigin.mark(input);
      input.value = transcript;
      input.focus({ preventScroll: true });
    }
    const resultStatus = document.getElementById(listeningSurface === 'study' ? 'study-voice-status' : 'nt-companion-voice-status');
    if (resultStatus) resultStatus.textContent = transcript
      ? `Transcrição pronta: “${transcript}”. Revise ou edite antes de enviar.`
      : 'Não reconheci palavras. Você pode tentar de novo ou digitar.';
  };
  recognition.onerror = event => {
    if (event.error !== 'no-speech' && event.error !== 'aborted') {
      createMessage('assistant', 'Não consegui captar o áudio desta vez. Podemos tentar de novo ou você pode escrever.');
    }
    const errorStatus = document.getElementById(listeningSurface === 'study' ? 'study-voice-status' : 'nt-companion-voice-status');
    if (errorStatus) errorStatus.textContent = 'A voz falhou desta vez. Digite sua pergunta abaixo ou tente o microfone novamente.';
    focusConversationInput(listeningSurface);
  };
  recognition.onend = stopListening;
  try { recognition.start(); }
  catch (_) { stopListening(); }
}


function updateWakeButton() {
  const buttons = document.querySelectorAll('#nt-companion-widget [data-action="toggle-wake-listening"]');
  const status = document.getElementById('nt-companion-wake-status');
  buttons.forEach(button => {
    button.classList.toggle('is-listening', wakeListeningEnabled);
    button.classList.toggle('is-conversation-active', wakeConversationActive);
    button.setAttribute('aria-pressed', String(wakeListeningEnabled));
    const isCallout = button.classList.contains('nt-companion-voice-start');
    button.textContent = wakeListeningEnabled
      ? `🔴 ${isCallout ? 'Encerrar conversa por voz' : 'Desligar conversa por voz'}`
      : `🎧 ${isCallout ? 'Ativar conversa por voz' : 'Ligar conversa por voz'}`;
  });
  if (status) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) status.textContent = 'Este navegador não oferece escuta por voz. Digite normalmente; a conversa continua funcionando.';
    else if (wakeStartInFlight) status.textContent = 'Solicitando permissão do microfone…';
    else if (wakePermissionState === 'unsupported') status.textContent = 'Este navegador não oferece acesso ao microfone. Digite normalmente; a conversa continua funcionando.';
    else if (wakePermissionState === 'denied') status.textContent = 'Microfone bloqueado pelo navegador. Libere a permissão nas configurações do site e tente novamente.';
    else if (!wakeListeningEnabled) status.textContent = hasSavedVoiceOptIn()
      ? 'Sua preferência de voz está salva somente neste navegador. Toque em “Ativar conversa por voz” para ativar.'
      : 'Quer que eu te escute? Ative a conversa por voz; o microfone só será pedido após seu toque.';
    else if (wakeConversationActive) status.textContent = 'Conversa por voz ativa: pode falar normalmente, sem repetir “Soso”. “Agora não” ou “fica quietinho” desliga o microfone.';
    else status.textContent = 'Estou aguardando “Soso”. Depois da chamada, podemos conversar sem repetir o nome em cada frase.';
  }
}

function keepWakeConversationAlive() {
  wakeConversationActive = true;
  if (voiceAlwaysOn) {
    if (wakeConversationTimer) window.clearTimeout(wakeConversationTimer);
    wakeConversationTimer = null;
    updateWakeButton();
    return;
  }
  if (wakeConversationTimer) window.clearTimeout(wakeConversationTimer);
  wakeConversationTimer = window.setTimeout(() => {
    wakeConversationActive = false;
    wakeConversationTimer = null;
    updateWakeButton();
  }, VOICE_CONVERSATION_IDLE_MS);
  updateWakeButton();
}

function endWakeConversation() {
  wakeConversationActive = false;
  if (wakeConversationTimer) window.clearTimeout(wakeConversationTimer);
  wakeConversationTimer = null;
}
function cancelActiveReply() {
  replyGeneration += 1;
  try { activeReplyController?.abort(); } catch (_) {}
  activeReplyController = null;
}
function stopWakeListening({ announce = false, forgetPreference = false } = {}) {
  wakeListeningEnabled = false;
  voiceAlwaysOn = false;
  if (forgetPreference) saveVoiceOptIn(false);
  cancelActiveReply();
  if (isSpeaking) {
    speechSequence++;
    isSpeaking = false;
    try { window.speechSynthesis?.cancel(); } catch (_) {}
  }
  // A próxima ativação não deve herdar a janela de eco da sessão anterior.
  lastSpokenText = '';
  lastSpokenAt = 0;
  endWakeConversation();
  if (wakeRestartTimer) window.clearTimeout(wakeRestartTimer);
  wakeRestartTimer = null;
  const current = wakeRecognition;
  wakeRecognition = null;
  try { current?.abort(); } catch (_) {}
  updateWakeButton();
  if (announce) {
    const reply = 'Combinado. Desliguei o microfone e vou ficar quietinho. 🐾';
    createMessage('assistant', reply);
    showReplyBubble(reply);
  }
}

function startWakeRecognition() {
  if (!wakeListeningEnabled) return;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    stopWakeListening();
    createMessage('assistant', 'Este navegador não oferece reconhecimento de fala. Podes continuar digitando normalmente.');
    return;
  }
  const instance = new Recognition();
  wakeRecognition = instance;
  instance.lang = 'pt-BR';
  instance.continuous = true;
  instance.interimResults = false;
  instance.maxAlternatives = 1;
  instance.onresult = event => {
    for (let index = event.resultIndex; index < event.results.length; index++) {
      const result = event.results[index];
      if (!result.isFinal) continue;
      const transcript = String(result[0]?.transcript || '').trim();
      if (!transcript) continue;
      if (isLikelySpeechEcho(transcript)) continue;
      const turn = classifyWakeUtterance(transcript, wakeConversationActive);
      if (turn.type === 'stop') {
        stopWakeListening({ announce: true });
        return;
      }
      if (turn.type === 'ignore') continue;

      // A primeira chamada abre uma sessão conversacional. As próximas frases
      // são tratadas como turnos normais até 45 s de silêncio, sem repetir o nome.
      keepWakeConversationAlive();
      if (turn.text) {
        submitQuestion(turn.text, true);
      } else if (turn.type === 'wake') {
        const reply = 'Oi! Estou aqui. Pode falar normalmente, não precisa repetir meu nome a cada frase. 🐾';
        createMessage('assistant', reply);
        showReplyBubble(reply);
        if (state.speakResponses) speak(reply);
      }
    }
  };
  instance.onerror = event => {
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      stopWakeListening();
      createMessage('assistant', 'O navegador bloqueou o microfone. Confere a permissão do site e ativa a chamada por voz novamente quando quiser.');
    } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
      stopWakeListening();
      createMessage('assistant', 'A chamada por voz foi interrompida pelo navegador. Podes ativá-la novamente ou digitar.');
    }
  };
  instance.onend = () => {
    if (wakeRecognition === instance) wakeRecognition = null;
    if (wakeListeningEnabled && !document.hidden) {
      wakeRestartTimer = window.setTimeout(startWakeRecognition, 550);
    }
  };
  try {
    instance.start();
  } catch (_) {
    if (wakeRecognition === instance) wakeRecognition = null;
    stopWakeListening();
    createMessage('assistant', 'Não consegui iniciar o reconhecimento de fala. Tenta novamente pelo botão de chamada por voz.');
  }
}

function toggleWakeListening() {
  if (wakeListeningEnabled) {
    stopWakeListening({ forgetPreference: true });
    createMessage('assistant', 'Conversa por voz desligada. Não vou captar áudio até tu ativares de novo. 🐾');
    return;
  }
  enableWakeListening({ conversation: true });
}

async function enableWakeListening({ conversation = false, restored = false } = {}) {
  if (wakeListeningEnabled || wakeStartInFlight) return;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    showReplyBubble('Para falar comigo, este navegador precisa oferecer reconhecimento de voz. Enquanto isso, podes escrever no painel.');
    return;
  }
  if (!window.isSecureContext) {
    showReplyBubble('A chamada por voz precisa de HTTPS para pedir permissão ao microfone.');
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    wakePermissionState = 'unsupported';
    updateWakeButton();
    showReplyBubble('Este navegador não oferece acesso ao microfone. Enquanto isso, podes escrever no painel.');
    return;
  }
  wakeStartInFlight = true;
  updateWakeButton();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(track => track.stop());
  } catch (_) {
    wakePermissionState = 'denied';
    wakeStartInFlight = false;
    updateWakeButton();
    showReplyBubble(restored
      ? 'O navegador não retomou o microfone sem um novo gesto. Toque novamente em “Ativar conversa por voz” quando quiser.'
      : 'Para eu ouvir “Soso”, permita o microfone neste site. Depois, toque novamente no botão de voz para ligar quando quiser.');
    return;
  }
  wakePermissionState = 'granted';
  saveVoiceOptIn(true);
  wakeListeningEnabled = true;
  wakeStartInFlight = false;
  voiceAlwaysOn = Boolean(conversation);
  if (conversation) keepWakeConversationAlive();
  else endWakeConversation();
  updateWakeButton();
  setMood('escutando', conversation ? 'Estou ouvindo. Pode falar comigo normalmente. 🎙️' : 'Estou aguardando a chamada. Depois podemos conversar normalmente, sem repetir meu nome. 🎙️');
  startWakeRecognition();
}

function showReplyBubble(text, thinking = false) {
  const bubble = document.getElementById('nt-companion-bubble');
  if (!bubble) return;
  bubble.textContent = String(text || '');
  bubble.scrollTop = bubble.scrollHeight;
  bubble.classList.toggle('is-thinking', Boolean(thinking));
  bubble.setAttribute('aria-busy', thinking ? 'true' : 'false');
  motion.set(bubble, thinking && !text ? 'thinking' : 'responding');
  bubble.classList.add('is-visible', 'is-reply');
  clearTimeout(showReplyBubble.timer);
  clearTimeout(setMood.bubbleTimer);
  if (!thinking) showReplyBubble.timer = window.setTimeout(() => {
    bubble.classList.remove('is-visible', 'is-reply', 'is-thinking');
    bubble.setAttribute('aria-busy', 'false');
    motion.set(bubble, 'idle');
  }, 12000);
}

function updatePendingReply(message, text, pending = false) {
  message.text = String(text || '');
  message.pending = Boolean(pending);
  if (state.rememberConversation) state.messages = filterPersistableMessages(chatMessages, MAX_SAVED_MESSAGES);
  const list = document.getElementById('nt-companion-messages');
  if (!message.pending) {
    renderChat();
  }
  const item = list ? Array.from(list.children).find(node => node.dataset.messageId === message.id) : null;
  if (message.pending && item) {
    let paragraph = item.querySelector('p');
    if (!paragraph) { paragraph = document.createElement('p'); item.appendChild(paragraph); }
    paragraph.textContent = message.text;
    const typing = item.querySelector('.nt-chat-typing');
    if (message.pending && !message.text && !typing) {
      const indicator = document.createElement('span');
      indicator.className = 'nt-chat-typing';
      indicator.dataset.component = 'soso';
      motion.set(indicator, 'thinking');
      indicator.textContent = 'Soso está pensando';
      item.appendChild(indicator);
    } else if ((!message.pending || message.text) && typing) typing.remove();
    list.scrollTop = list.scrollHeight;
  } else if (!item) renderChat();
  if (message.text) showReplyBubble(message.text, pending);
  scheduleSave();
}

async function askExternalQuestion(messageId) {
  const question = pendingExternalQuestions.get(String(messageId || ''));
  if (!question) return;
  pendingExternalQuestions.delete(String(messageId));
  renderChat();
  const externalAI = createExternalAI({
    enabled: true,
    requestConsent: () => window.confirm(
      `Resposta local já está acima.\n\n` +
      `Se continuar, o texto abaixo será enviado ao servidor do Nosso Tempo e encaminhado à Groq somente se a integração estiver habilitada.\n\n` +
      `Pergunta exata: ${JSON.stringify(question)}\n\n` +
      `Nenhum histórico, contexto, memória, nome, foto ou áudio será enviado. A Groq informa que não retém dados de inferência por padrão, mas pode registrar entradas e saídas por até 30 dias para confiabilidade ou investigação de abuso, salvo obrigação legal maior. Não verifiquei se o ZDR está ativo nesta conta.\n\n` +
      `Enviar esta pergunta agora?`
    ),
  });
  const result = await externalAI.ask(question);
  if (result.kind === 'declined') return;
  if (result.kind === 'answer') {
    const answer = `Resposta externa opcional da Groq (somente a pergunta atual):\n\n${result.answer}`;
    createMessage('assistant', answer, { externalProvider: 'Groq' });
    showReplyBubble(answer);
    if (state.speakResponses) speak(answer);
    return;
  }
  const unavailable = 'Não consegui obter uma resposta externa agora. A resposta local continua acima; nenhuma memória ou histórico foi enviado.';
  createMessage('assistant', unavailable, { externalProvider: 'Groq' });
  showReplyBubble(unavailable);
}

async function submitQuestion(rawText, fromVoice = false, inputId = 'nt-companion-input') {
  const input = document.getElementById(inputId);
  const originatedFromVoice = Boolean(fromVoice || voiceInputOrigin.isMarked(input));
  const question = String(rawText || '').trim();
  if (!question) return;
  activeMessageSurface = inputId === 'study-question-input' ? 'study' : 'widget';
  pendingExternalQuestions.clear();
  renderChat();
  // Uma nova pergunta não deve deixar uma resposta anterior pendurada.
  cancelActiveReply();
  // Uma fala nova interrompe a resposta de voz em andamento; ecos da própria fala
  // já são filtrados no reconhecimento antes de chegar a esta função.
  if (isSpeaking) {
    speechSequence++;
    isSpeaking = false;
    try { window.speechSynthesis?.cancel(); } catch (_) {}
  }
  // Uma nova fala encerra a janela de eco da resposta anterior.
  lastSpokenText = '';
  lastSpokenAt = 0;
  recordInteraction('conversa', question, originatedFromVoice);
  // Reutiliza no feedback os mesmos sinais já enriquecidos pelo classificador comportamental.
  const signals = lastQuestionSignals || buildSensoryInput({ action: 'conversa', text: question, voice: originatedFromVoice }).signals;
  createMessage('user', question, { author: state.activeSpeaker });
  if (input) {
    voiceInputOrigin.clear(input);
    input.value = '';
    if (input instanceof HTMLTextAreaElement) {
      input.style.height = '';
      input.style.overflowY = 'hidden';
    }
  }

  const watchInvite = parseWatchInviteRequest(question);
  // O parser puro mantém a mesma intenção de vídeo (/v[ií]deo/) para o contrato legado.
  const asksEmilyToWatch = watchInvite.isRequest;
  if (asksEmilyToWatch) {
    if (watchInvite.needsLink) {
      const reply = 'Claro! Me manda o link do vídeo do YouTube que você quer compartilhar. Depois eu mostro a prévia para você confirmar antes de enviar o convite pelo Cinema em Dupla.';
      createMessage('assistant', reply, { questionSignals: signals, questionText: question });
      showReplyBubble(reply);
      if (state.speakResponses) speak(reply);
      return;
    }
    if (typeof window._ensureSiteFeature === 'function') await window._ensureSiteFeature('watchparty');
    if (typeof window._wpInviteVideo === 'function') {
      let result = 'failed';
      try { result = await window._wpInviteVideo({ url: watchInvite.youtubeUrl, title: watchInvite.title }); }
      catch (error) { console.warn('[Soso] Não foi possível abrir o convite:', error); }
      const reply = result === 'prepared'
        ? 'A prévia do vídeo está pronta no Cinema em Dupla. Ainda não enviei o convite nem o link. Revise e toque em “Confirmar e enviar convite” se quiser; se cancelar, nada será enviado. 🎬'
        : result === 'busy'
          ? 'Já há um convite em envio. Não preparei outro vídeo; aguarde o estado do Cinema antes de tentar novamente.'
        : result === 'sent'
        ? 'Convite enviado após sua confirmação! Quando ela entrar no Nosso-tempo, receberá o aviso e poderá abrir o link no Cinema em Dupla. 🎬'
        : result === 'cancelled'
          ? 'Convite cancelado. Não enviei o link nem o aviso.'
          : 'Não consegui preparar o convite; nada foi enviado. Confira a conexão e tente novamente.';
      createMessage('assistant', reply, { questionSignals: signals, questionText: question });
      showReplyBubble(reply);
      if (state.speakResponses) speak(reply);
      return;
    }
    const reply = 'O Cinema em Dupla não está disponível agora; não enviei nada.';
    createMessage('assistant', reply, { questionSignals: signals, questionText: question });
    showReplyBubble(reply);
    if (state.speakResponses) speak(reply);
    return;
  }

  try {
    const musicResult = await handleMusicCommand(question);
    if (musicResult?.handled) {
      createMessage('assistant', musicResult.reply, { questionSignals: signals, questionText: question });
      showReplyBubble(musicResult.reply);
      if (state.speakResponses) speak(musicResult.reply);
      renderBrainStats();
      renderStatus();
      return;
    }
  } catch (error) {
    console.warn('[Soso] Falha no comando musical:', error);
  }

  const studyIntent = classifyStudyIntent(question);
  const studyFollowUp = classifyStudyFollowUp(question);
  if (studyFollowUp) {
    const context = getRecentStudyFollowUpContext(chatMessages, question);
    if (!context) {
      const reply = 'Posso continuar contigo, sim. Qual assunto ou qual ficha de estudo você quer retomar?';
      createMessage('assistant', reply, { questionSignals: signals, questionText: question });
      showReplyBubble(reply);
      if (state.speakResponses) speak(reply);
      return;
    }
    const reuse = resolveLocalStudyFollowUp(state.studyBoards, {
      intent: studyFollowUp.intent,
      studyBoardId: context.boardId,
      topic: extractStudyTopic(context.anchor),
    });
    createMessage('assistant', reuse.reply, {
      questionSignals: signals,
      questionTopics: classifyTopics(question),
      questionText: question,
      studyId: reuse.board?.id || '',
      studyBoardId: reuse.studyBoardId,
    });
    showReplyBubble(reuse.reply);
    if (state.speakResponses) speak(reuse.reply);
    renderBrainStats();
    renderStatus();
    return;
  }
  const siteAction = studyIntent.isStudyRequest ? null : classifySiteAction(question);
  if (siteAction) {
    const result = performSiteAction(siteAction);
    if (!result.alreadyResponded) {
      createMessage('assistant', result.reply, { questionSignals: signals, questionTopics: classifyTopics(question), questionText: question, questionSpeaker: state.activeSpeaker });
      showReplyBubble(result.reply);
      if (state.speakResponses) speak(result.reply);
    }
    renderBrainStats();
    renderStatus();
    return;
  }

  if (shouldUseFreshInformationRoute(question, studyIntent)) {
    const reply = getFreshInformationReply();
    createMessage('assistant', reply, {
      questionSignals: signals,
      questionTopics: classifyTopics(question),
      questionText: question,
      googleSearchQuery: question.slice(0, 200),
    });
    showReplyBubble(reply);
    if (state.speakResponses) speak(reply);
    return;
  }

  let reply = responseFor(question);
  let googleSearchQuery = '';
  let studyBoardId = '';
  if (studyIntent.isStudyRequest && !isPersonalMemoryQuestion(question)) {
    const practiceRequest = studyIntent.intent === 'practice';
    if (practiceRequest) {
      // Quizzes são estritamente locais: este ramo não consulta Radar, rede ou Google.
      const localStudy = resolveLocalStudyFollowUp(state.studyBoards, {
        intent: 'practice',
        topic: extractStudyTopic(question),
      });
      reply = localStudy.reply;
      studyBoardId = localStudy.studyBoardId;
    } else {
      const studyQuestion = buildContextualQuestion(chatMessages, question);
      let material = getStudyMaterial(studyQuestion, reply);
      if (!material && reply.startsWith('Entendi:')) {
        try {
          material = await searchRadarKnowledge(studyQuestion, state.learnedTopics);
        } catch (error) {
          console.info('[Soso] A recuperação complementar não respondeu:', error);
        }
      }
      if (material) {
        if (reply.startsWith('Entendi:')) {
          reply = 'Encontrei material em ' + (material.source || 'uma fonte de estudo') + '. Separei um trecho, a referência e assuntos relacionados no Mural de Estudos. 📚';
        }
        const board = sanitizeStudyBoard({
          ...material,
          id: 'study-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
          question,
          intent: studyIntent.intent,
          author: state.activeSpeaker,
          createdAt: Date.now(),
          questionSignals: signals,
          questionTopics: Array.isArray(material.topicIds) && material.topicIds.length ? material.topicIds : classifyTopics(question),
          relatedTopics: material.relatedTopics || [],
        });
        if (board) {
          state.studyBoards = [...state.studyBoards, board].slice(-MAX_STUDY_BOARDS);
          studyBoardId = board.id;
          renderStudyBoards();
        }
      } else if (reply.startsWith('Entendi:')) {
        const topic = extractStudyTopic(question);
        const normalizedTopic = normalizeText(topic);
        const genericTopics = new Set(['isso', 'algo', 'alguma coisa', 'uma coisa', 'coisa', 'assunto', 'tema', 'conteudo', 'materia', 'tudo', 'essa parte']);
        if (topic.length >= 4 && !genericTopics.has(normalizedTopic)) {
          reply = 'Ainda não encontrei uma explicação local confiável sobre "' + topic + '". Preparei uma pesquisa complementar no Google para você conferir outras fontes.';
          googleSearchQuery = topic;
        }
      }
    }
  }
  const localReply = createMessage('assistant', reply, {
    questionSignals: signals,
    questionTopics: classifyTopics(question),
    questionText: question,
    questionSpeaker: state.activeSpeaker,
    studyBoardId,
    googleSearchQuery,
  });
  if (canOfferExternalQuestion(question, { fromVoice: originatedFromVoice, studyRequest: studyIntent.isStudyRequest })) {
    pendingExternalQuestions.set(localReply.id, question);
    renderChat();
  }
  showReplyBubble(reply);
  if (state.speakResponses) speak(reply);

  renderBrainStats();
  renderStatus();
}

function performSiteAction(action) {
  if (action.type === 'google_search_blocked') {
    return { reply: 'Não vou abrir uma pesquisa para localizar armas, drogas, substâncias perigosas, apostas ou conteúdo impróprio. Posso ajudar com informação geral de segurança, prevenção ou contexto educativo.' };
  }
  if (action.type === 'google_search') {
    const query = String(action.query || '').trim().slice(0, 200);
    if (query.length < 2) return { reply: 'Claro! Qual assunto queres pesquisar no Google?' };
    const reply = `Preparei a pesquisa por “${query}”. Abre os resultados no Google pelo link aqui embaixo. 🔎`;
    createMessage('assistant', reply, { googleSearchQuery: query });
    showReplyBubble(reply);
    if (state.speakResponses) speak(reply);
    return { alreadyResponded: true };
  }
  if (action.type === 'navigate') {
    const target = document.getElementById(action.id);
    if (!target) return { reply: `Não encontrei a seção ${action.label} nesta versão do site; não alterei nada.` };
    try { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    catch (_) { target.scrollIntoView(); }
    try {
      const nextUrl = new URL(window.location.href);
      nextUrl.hash = action.id;
      window.history.replaceState(window.history.state, '', nextUrl);
    } catch (_) {
      try { window.location.hash = action.id; } catch (_) {}
    }
    return { reply: `Pronto! Estou abrindo ${action.label} no Nosso Tempo. ✨` };
  }
  if (action.type === 'companion_tab') {
    setTab(action.tab);
    const labels = { memorias: 'meu caderno de memórias', cerebro: 'meu painel de aprendizado', conversa: 'nossa conversa' };
    return { reply: `Abri ${labels[action.tab] || 'essa aba'}. 🐾` };
  }
  if (action.type === 'cinema_tab') {
    const section = document.getElementById('sec-dueto');
    if (!section) {
      return { reply: 'O Cinema em Dupla não está disponível nesta página agora; não alterei nada.' };
    }
    try { section.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    catch (_) { section.scrollIntoView(); }
    return { reply: 'Abri o Cinema em Dupla. 🍿' };
  }
  if (action.type === 'home_tab') {
    const section = document.getElementById('sec-casinha');
    if (!section || typeof window._homeTab !== 'function') {
      return { reply: 'As abas da Casinha não estão disponíveis nesta página agora; não alterei nada.' };
    }
    try { section.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    catch (_) { section.scrollIntoView(); }
    window._homeTab(action.tab);
    return { reply: `Abri ${action.label}. 🏡` };
  }
  if (action.type === 'pet') {
    petAction(action.action);
    const replies = {
      carinho: 'Oba, recebi carinho! 💗',
      brincar: 'Vamos brincar! 🎾',
      descansar: 'Vou descansar um pouquinho. 💤',
    };
    return { reply: replies[action.action] || 'Prontinho!' };
  }
  if (action.type === 'save_previous_message') {
    const userMessages = chatMessages.filter(message => message.role === 'user');
    const previous = userMessages.length >= 2 ? userMessages[userMessages.length - 2] : null;
    if (!previous) return { reply: 'Manda primeiro a frase ou história que queres guardar. Depois diz “guarda isso na memória”.' };
    if (previous.savedMemoryId) return { reply: 'Essa mensagem já está guardada no meu caderno. 📖' };
    if (String(previous.text || '').trim().length < 12) return { reply: 'Essa mensagem ficou curta demais para virar uma lembrança. Podes me contar um pouco mais?' };
    saveMessageAsMemory(previous.id);
    return { alreadyResponded: true };
  }
  return { reply: 'Ainda não sei executar esse comando dentro do site.' };
}

function petAction(action) {
  if (action === 'carinho') recordInteraction('carinho');
  else if (action === 'brincar') recordInteraction('brincar');
  else if (action === 'descansar') recordInteraction('descansar');
  if (lastQuestionSignals) brain.reward(lastQuestionSignals, 0.12);
  renderBrainStats();
  renderStatus();
}

function renderStatus() {
  const energy = document.getElementById('nt-companion-energy');
  const bond = document.getElementById('nt-companion-bond');
  const joy = document.getElementById('nt-companion-joy');
  if (energy) energy.style.width = `${Math.round(state.energy)}%`;
  if (bond) bond.style.width = `${Math.round(state.bond)}%`;
  if (joy) joy.style.width = `${Math.round(state.joy)}%`;
  const energyValue = document.getElementById('nt-companion-energy-value');
  const bondValue = document.getElementById('nt-companion-bond-value');
  const joyValue = document.getElementById('nt-companion-joy-value');
  if (energyValue) energyValue.textContent = `${Math.round(state.energy)}%`;
  if (bondValue) bondValue.textContent = `${Math.round(state.bond)}%`;
  if (joyValue) joyValue.textContent = `${Math.round(state.joy)}%`;
}

function memoriesFromSite() {
  const imported = [];

  // Diálogos narrativos já escritos na Casinha. A importação só acontece após
  // a pessoa clicar no botão e confirmar no próprio painel do companheiro.
  for (const [key, lines] of Object.entries(DIALOGOS || {})) {
    if (!Array.isArray(lines) || !lines.length) continue;
    const text = lines.map(line => `${line.quem === 'emilly' ? 'Emilly' : 'Pietro'}: ${line.texto}`).join('\n');
    imported.push({
      id: `dialogo-${key}`,
      title: key.replace(/[_-]+/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()),
      text,
      source: 'casinha-dialogos',
      sourceLabel: 'Diálogos da Casinha',
      createdAt: Date.now(),
      author: 'Pietro e Emilly',
      tags: classifyTopics(text),
    });
  }

  for (const memory of SEEDED_MEMORIES || []) {
    imported.push({
      id: `memoria-dia-${memory.id}`,
      title: memory.type ? `Memória · ${memory.type}` : 'Memória do Dia',
      text: memory.summary || '',
      source: 'memoria-do-dia',
      sourceLabel: 'Memória do Dia',
      ts: memory.ts || null,
      author: 'Pietro e Emilly',
      tags: classifyTopics(memory.summary || ''),
    });
  }

  try {
    const core = window._loveCity?.getLoveCore?.();
    for (const memory of Array.isArray(core?.memories) ? core.memories : []) {
      imported.push({
        id: `love-city-${memory.id || `${memory.type || 'memoria'}-${memory.ts || imported.length}`}`,
        title: memory.type ? `Love City · ${memory.type}` : 'Lembrança do Love City',
        text: memory.summary || memory.text || '',
        source: 'love-city',
        sourceLabel: 'Love City',
        ts: memory.ts || null,
        author: 'Pietro e Emilly',
        tags: classifyTopics(memory.summary || memory.text || ''),
      });
    }
  } catch (error) {
    console.info('[Soso] Love City ainda não disponibilizou as memórias:', error);
  }

  return imported.filter(memory => String(memory.text || '').trim());
}

function importSiteMemories() {
  const known = new Set(state.memories.map(memory => memory.id));
  const knownContent = new Set(state.memories.map(memory => normalizeMemoryText(`${memory.title || ''} ${memory.text || memory.summary || ''}`)));
  const incoming = memoriesFromSite().filter(memory => {
    const fingerprint = normalizeMemoryText(`${memory.title || ''} ${memory.text || memory.summary || ''}`);
    if (known.has(memory.id) || knownContent.has(fingerprint)) return false;
    known.add(memory.id);
    knownContent.add(fingerprint);
    return true;
  });
  if (!incoming.length) {
    createMessage('assistant', 'Não encontrei lembranças novas para importar. As histórias disponíveis já estão aqui ou ainda não foram registradas nas fontes que consigo consultar.');
    return;
  }
  state.memories = [...state.memories, ...incoming].slice(-MAX_MEMORIES);
  state.importedSources = [...new Set([...(state.importedSources || []), 'Casinha', 'Memória do Dia', 'Love City'])];
  recordInteraction('historia', incoming.map(item => item.title).join(' '));
  scheduleSave();
  renderMemories();
  createMessage('assistant', `Prontinho! Importei ${incoming.length} registros da Casinha, da Memória do Dia e do Love City. Agora posso procurar nessas histórias quando vocês me perguntarem. 📚`);
}

function addManualMemory() {
  const titleInput = document.getElementById('nt-companion-story-title');
  const textInput = document.getElementById('nt-companion-story-text');
  const authorInput = document.getElementById('nt-companion-story-author');
  const title = titleInput?.value.trim() || 'Uma lembrança nossa';
  const text = textInput?.value.trim() || '';
  if (text.length < 8) {
    textInput?.focus();
    return;
  }
  const fingerprint = normalizeMemoryText(`${title} ${text}`);
  if (state.memories.some(memory => normalizeMemoryText(`${memory.title || ''} ${memory.text || memory.summary || ''}`) === fingerprint)) {
    createMessage('assistant', 'Essa história já parece estar no meu caderno. Não vou criar uma cópia dela. 📚');
    return;
  }
  if (state.memories.length >= MAX_MEMORIES) {
    createMessage('assistant', `Meu caderno já chegou ao limite de ${MAX_MEMORIES} lembranças. Removam uma antiga antes de guardar outra.`);
    return;
  }
  state.memories.push({
    id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    text,
    source: 'manual',
    sourceLabel: 'Escrita por vocês',
    author: authorInput?.value || 'Pietro e Emilly',
    createdAt: Date.now(),
    tags: classifyTopics(`${title} ${text}`),
  });
  if (titleInput) titleInput.value = '';
  if (textInput) textInput.value = '';
  recordInteraction('historia', `${title} ${text}`);
  renderMemories();
  renderStudyBoards();
  renderBrainStats();
  scheduleSave();
}

function saveMessageAsMemory(messageId) {
  const message = chatMessages.find(item => item.id === messageId && item.role === 'user');
  if (!message || message.savedMemoryId) return;
  const text = String(message.text || '').trim();
  if (text.length < 12) return;
  if (state.memories.length >= MAX_MEMORIES) {
    createMessage('assistant', `Meu caderno já chegou ao limite de ${MAX_MEMORIES} lembranças. Removam uma antiga antes de guardar outra.`);
    return;
  }
  const title = text.replace(/\s+/g, ' ').slice(0, 64).replace(/[.!?…]+$/, '') || 'Relato da conversa';
  const memoryId = `chat-${message.id}`;
  state.memories.push({
    id: memoryId,
    title,
    text,
    source: 'conversation-opt-in',
    sourceLabel: 'Relato guardado na conversa',
    author: message.author || state.activeSpeaker,
    createdAt: Date.now(),
    tags: classifyTopics(text),
  });
  message.savedMemoryId = memoryId;
  recordInteraction('historia', text);
  renderMemories();
  renderChat();
  renderBrainStats();
  scheduleSave();
  createMessage('assistant', 'Guardei esse relato no meu caderno. Assim posso encontrá-lo quando vocês perguntarem sobre ele. 📖');
}

function removeMemory(id) {
  state.memories = state.memories.filter(memory => memory.id !== id);
  renderMemories();
  scheduleSave();
}

function handleFeedback(button) {
  const id = button.dataset.message;
  const message = chatMessages.find(item => item.id === id);
  if (!message?.questionSignals || message.feedbackGiven) return;
  message.feedbackGiven = true;
  const good = button.dataset.value === 'good';
  let correctionSaved = false;
  if (!good && message.questionText) {
    const proposed = window.prompt('Qual seria a resposta correta para esta pergunta? Se não quiser ensinar uma resposta específica, deixe em branco.');
    if (proposed && proposed.trim().length >= 3) {
      const next = rememberCorrection(state.corrections, {
        question: message.questionText,
        answer: proposed,
        speaker: message.questionSpeaker || message.author || state.activeSpeaker,
      });
      correctionSaved = next !== state.corrections;
      if (correctionSaved) state.corrections = next;
    }
  }
  brain.reward(message.questionSignals, good ? 0.85 : -0.55);
  updateLearnedTopics(message.questionTopics || [], good ? 1.5 : -0.35);
  state.bond = clampNumber(state.bond + (good ? 1 : 0), 0, 100);
  state.interactions++;
  button.parentElement.querySelectorAll('button').forEach(item => { item.disabled = true; });
  const feedbackText = good
    ? 'Obrigado pelo feedback! Vou reforçar esse caminho. 💛'
    : correctionSaved
      ? 'Correção guardada. Vou reutilizá-la quando reconhecer esta mesma pergunta no mesmo perfil. 💛'
      : 'Obrigado por avisar. Ajustei o feedback, mas não vou inventar uma resposta nova sem uma correção explícita.';
  const note = document.createElement('small');
  note.className = 'nt-feedback-note';
  note.textContent = feedbackText;
  button.parentElement.appendChild(note);
  renderBrainStats();
  scheduleSave();
}

function exportCompanionBackup() {
  const payload = {
    format: 'nosso-tempo-companion-backup-v2',
    exportedAt: new Date().toISOString(),
    name: state.name,
    activeSpeaker: state.activeSpeaker,
    memories: state.memories.slice(-MAX_MEMORIES),
    learnedTopics: state.learnedTopics,
    corrections: state.corrections,
    studyBoards: state.studyBoards.slice(-MAX_STUDY_BOARDS),
    interactions: state.interactions,
    speakResponses: state.speakResponses,
    speakPreferenceSet: state.speakPreferenceSet,
    brainWeights: brain.exportWeights(),
    brainTrainingEvents: brain.getStats().trainingEvents,
    brainSeed: brain.seed,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `pestinha-memorias-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  createMessage('assistant', 'Preparei um backup do meu caderno e do aprendizado neural. O arquivo contém histórias pessoais; guardem-no com cuidado. 💛');
}

async function importCompanionBackup(file) {
  if (!file) return;
  if (file.size > 1_500_000) throw new Error('Esse arquivo é grande demais para um backup do Soso.');
  const backup = JSON.parse(await file.text());
  if (!['nosso-tempo-companion-backup-v1', 'nosso-tempo-companion-backup-v2'].includes(backup?.format) || !Array.isArray(backup.memories)) {
    throw new Error('O arquivo não parece ser um backup válido do Soso.');
  }
  const imported = backup.memories.slice(-MAX_MEMORIES).map(memory => ({
    id: String(memory?.id || `import-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`).slice(0, 140),
    title: String(memory?.title || 'Lembrança importada').slice(0, 100),
    text: String(memory?.text || memory?.summary || '').slice(0, 1800),
    source: 'backup-import',
    sourceLabel: String(memory?.sourceLabel || 'Backup importado').slice(0, 80),
    author: String(memory?.author || 'Pietro e Emilly').slice(0, 50),
    createdAt: Number(memory?.createdAt) || Date.now(),
    ts: memory?.ts != null && Number.isFinite(Number(memory.ts)) ? Number(memory.ts) : null,
    tags: Array.isArray(memory?.tags) ? memory.tags.slice(0, 12).map(tag => String(tag).slice(0, 32)) : [],
  })).filter(memory => memory.text.trim().length >= 3);
  const existingIds = new Set(state.memories.map(memory => memory.id));
  const existingContent = new Set(state.memories.map(memory => normalizeMemoryText(`${memory.title} ${memory.text}`)));
  const fresh = [];
  for (const memory of imported) {
    const fingerprint = normalizeMemoryText(`${memory.title} ${memory.text}`);
    if (existingIds.has(memory.id) || existingContent.has(fingerprint)) continue;
    fresh.push(memory);
    existingIds.add(memory.id);
    existingContent.add(fingerprint);
  }
  state.memories = [...state.memories, ...fresh].slice(-MAX_MEMORIES);
  if (Array.isArray(backup.corrections)) {
    state.corrections = backup.corrections.slice(-100).filter(item => item && ['Pietro', 'Emilly', 'Pietro e Emilly'].includes(item.speaker) && typeof item.question === 'string' && typeof item.answer === 'string');
  }
  if (Array.isArray(backup.studyBoards)) {
    const restoredBoards = backup.studyBoards.slice(-MAX_STUDY_BOARDS).map(sanitizeStudyBoard).filter(Boolean);
    const knownBoardIds = new Set(state.studyBoards.map(item => item.id));
    state.studyBoards = [...state.studyBoards, ...restoredBoards.filter(item => !knownBoardIds.has(item.id))].slice(-MAX_STUDY_BOARDS);
  }
  if (backup.learnedTopics && typeof backup.learnedTopics === 'object' && !Array.isArray(backup.learnedTopics)) {
    state.learnedTopics = { ...state.learnedTopics, ...Object.fromEntries(Object.entries(backup.learnedTopics).slice(0, 40).map(([key, value]) => [String(key).slice(0, 40), Math.max(0, Math.min(10000, Number(value) || 0))])) };
  }
  if (backup.format === 'nosso-tempo-companion-backup-v2' && Array.isArray(backup.brainWeights) && backup.brainWeights.length === SYNAPSE_COUNT && backup.brainWeights.every(value => Number.isFinite(Number(value)))) {
    const seed = Number(backup.brainSeed) >>> 0 || createBrainSeed();
    const trainingEvents = Math.max(0, Math.min(1_000_000, Math.floor(Number(backup.brainTrainingEvents) || 0)));
    brain = new SpikingBrain(backup.brainWeights, trainingEvents, seed);
    state.brainSeed = seed;
    state.brainTrainingEvents = trainingEvents;
  }
  state.interactions = Math.max(state.interactions, Math.min(1_000_000, Number(backup.interactions) || 0));
  if (['Pietro', 'Emilly', 'Pietro e Emilly'].includes(backup.activeSpeaker)) {
    state.activeSpeaker = backup.activeSpeaker;
    document.getElementById('nt-companion-memory-search')?.addEventListener('input', event => {
    memorySearchQuery = event.target.value.slice(0, 100);
    renderMemories();
  });
  document.getElementById('nt-companion-memory-filter')?.addEventListener('change', event => {
    memoryAuthorFilter = event.target.value;
    renderMemories();
  });
  document.getElementById('nt-companion-memory-sort')?.addEventListener('change', event => {
    memorySortMode = event.target.value;
    renderMemories();
  });
  const speakerSelect = document.getElementById('nt-companion-speaker');
    if (speakerSelect) speakerSelect.value = state.activeSpeaker;
  }
  renderMemories();
  renderStudyBoards();
  renderBrainStats();
  scheduleSave();
  createMessage('assistant', `Backup importado. Acrescentei ${fresh.length} lembranças novas; os registros repetidos foram ignorados. 📚`);
}

function createWidget() {
  if (document.getElementById('nt-companion-widget')) return;
  const widget = document.createElement('div');
  widget.id = 'nt-companion-widget';
  widget.innerHTML = `
    <div class="nt-companion-flight" id="nt-companion-flight" aria-hidden="true" hidden>
      <span class="nt-companion-flight-sprite">
        <span class="nt-companion-flight-pack" aria-hidden="true"></span>
        <span class="nt-companion-flight-pet">${petSVG()}</span>
      </span>
    </div>
	    <div class="nt-companion-bubble" id="nt-companion-bubble" data-component="soso" data-state="idle" aria-busy="false" role="status" aria-live="polite"></div>
	    <span class="nt-companion-avatar-status nt-sr-only" id="nt-companion-avatar-status" role="status" aria-live="polite"></span>
	    <button class="nt-companion-launcher" id="nt-companion-launcher" data-component="avatar" data-state="present" type="button" aria-label="Abrir a assistente Soso" aria-expanded="false" aria-controls="nt-companion-panel">
      <span class="nt-companion-launcher-pet" aria-hidden="true">${sosoAvatarImage()}</span>
      <span class="nt-companion-launcher-caption" aria-hidden="true">Soso · IA</span>
      <span class="nt-companion-launcher-dot" aria-hidden="true"></span>
    </button>
    <section class="nt-companion-panel" id="nt-companion-panel" role="dialog" aria-modal="false" aria-labelledby="nt-companion-title" aria-hidden="true" tabindex="-1" data-state="closed" hidden>
      <header class="nt-companion-header">
        <div class="nt-companion-avatar" aria-hidden="true">${sosoAvatarImage()}</div>
        <div class="nt-companion-heading">
          <strong id="nt-companion-title">Soso <span>✦</span></strong>
          <small>companheiro das memórias</small>
          <div class="nt-companion-presence"><i></i> conhecimento local · ${getKnowledgeStats().topics} temas · ${NEURON_COUNT} neurônios</div>
        </div>
        <button class="nt-companion-close" id="nt-companion-close" type="button" data-action="close" aria-label="Fechar conversa com Soso">×</button>
      </header>
      <nav class="nt-companion-tabs" aria-label="Seções do companheiro">
        <button type="button" data-companion-tab="conversa" class="is-active">💬 Conversa</button>
        <button type="button" data-companion-tab="memorias">📖 Memórias</button>
        <button type="button" data-companion-tab="estudos">🗂️ Estudos</button>
        <button type="button" data-companion-tab="cerebro">🧠 Cérebro</button>
      </nav>
      <div class="nt-companion-view" data-companion-view="conversa">
        <div class="nt-companion-chat-toolbar">
          <label class="nt-companion-speaker-label">Falando como <select id="nt-companion-speaker"><option value="Pietro">Pietro</option><option value="Emilly">Emilly</option><option value="Pietro e Emilly">Nós dois</option></select></label>
          <label><input type="checkbox" id="nt-companion-speak-enabled"> 🔊 Ler respostas em voz alta (opcional)</label>
          <button type="button" data-action="clear-chat">Apagar conversa</button>
          <button type="button" class="nt-companion-wake-toggle" data-action="toggle-wake-listening" aria-pressed="false">🎧 Ativar voz</button>
        </div>
        <small class="nt-companion-wake-status" id="nt-companion-wake-status" role="status" aria-live="polite">Quer que eu te escute? Ative a conversa por voz; o microfone só será pedido após seu toque.</small>
        <div class="nt-companion-voice-callout">
          <div><strong>Quer que eu te escute?</strong><small>Ative a conversa por voz. O navegador pedirá a permissão e você pode desligar quando quiser.</small></div>
          <button type="button" class="nt-companion-voice-start" data-action="toggle-wake-listening" aria-pressed="false">🎙️ Ativar conversa por voz</button>
        </div>
        <div class="nt-companion-local-note">
          <strong>🧠 Cérebro local ativo</strong>
          <small>A resposta inicial é local. Para perguntas comuns digitadas, você pode pedir uma resposta externa; nada é enviado sem sua confirmação para aquela pergunta.</small>
        </div>
        <div class="nt-companion-messages" id="nt-companion-messages" aria-live="polite" aria-relevant="additions"></div>
        <form class="nt-companion-composer" id="nt-companion-form">
          <label class="nt-sr-only" for="nt-companion-input">Escreva para a Soso</label>
          <textarea id="nt-companion-input" name="message" rows="2" maxlength="500" placeholder="Converse comigo sobre qualquer assunto…" enterkeyhint="send" aria-describedby="nt-companion-chat-hint"></textarea>
            <button type="button" id="nt-companion-mic" aria-label="Falar com o Soso" aria-pressed="false" title="Falar">🎙️</button>
          <button type="submit" aria-label="Enviar mensagem">➤</button>
        </form>
        <small class="nt-companion-chat-hint" id="nt-companion-chat-hint">Enter envia · Shift+Enter quebra linha</small>
        <small class="nt-companion-voice-status" id="nt-companion-voice-status" aria-live="polite">Depois da transcrição, revise o texto e toque em enviar.</small>
        <div class="nt-companion-prompts" aria-label="Perguntas sugeridas">
          <button type="button" data-action="quick-question" data-question="Como começou nossa história?">Como tudo começou?</button>
          <button type="button" data-action="quick-question" data-question="O que temos guardado sobre música e piano?">Música e piano</button>
          <button type="button" data-action="quick-question" data-question="O que está registrado sobre taekwondo e campeonatos?">Taekwondo</button>
        </div>
        <p class="nt-companion-privacy-note">A Soso responde localmente primeiro. Groq só recebe, após confirmação, a pergunta digitada escolhida; não enviamos histórico, memórias, fotos ou áudio.</p>
      </div>
      <div class="nt-companion-view" data-companion-view="estudos" hidden>
        <div class="nt-study-intro">
          <strong>Seu mural de estudos</strong>
          <p>Explicações, exemplos e esquemas que o Soso montou com o conhecimento local. As reações ajudam a ajustar as próximas explicações.</p>
          <div><span id="nt-companion-study-count">0</span> materiais guardados</div>
        </div>
        <section class="nt-study-timer" aria-labelledby="nt-study-timer-title">
          <div class="nt-study-timer-heading">
            <div><strong id="nt-study-timer-title">Estúdio de foco</strong><small id="nt-study-timer-mode">Foco</small></div>
            <span id="nt-study-timer-sessions">0 blocos concluídos</span>
          </div>
          <div class="nt-study-timer-display" id="nt-study-timer-display" role="timer" aria-live="polite">25:00</div>
          <div class="nt-study-timer-settings">
            <label>Foco <input id="nt-study-timer-focus" type="number" min="1" max="180" inputmode="numeric" value="25"> min</label>
            <label>Pausa <input id="nt-study-timer-break" type="number" min="1" max="180" inputmode="numeric" value="5"> min</label>
          </div>
          <div class="nt-study-timer-actions">
            <button type="button" data-action="study-timer-toggle" aria-pressed="false">Começar</button>
            <button type="button" data-action="study-timer-reset">Recomeçar</button>
          </div>
          <small class="nt-study-timer-note">O timer é local: não envia seus horários nem seu histórico para fora do aparelho.</small>
        </section>
        <div id="nt-companion-study-board-list" class="nt-companion-study-board-list"></div>
      </div>
      <div class="nt-companion-view" data-companion-view="memorias" hidden>
        <div class="nt-memory-intro">
          <strong>O caderno de vocês</strong>
          <p>Escolham o que o Soso pode guardar. Nada é importado sem vocês pedirem.</p>
          <button class="nt-companion-primary" type="button" data-action="import-memories">Importar histórias já escritas no site</button>
          <small>Inclui diálogos da Casinha, Memória do Dia e registros do Love City. Não importa fotos, mural privado nem conversas do navegador.</small>
        </div>
        <div class="nt-memory-backup">
          <strong>Levar as lembranças para outro aparelho</strong>
          <p>Exporte um arquivo privado e importe-o no outro navegador. O site não sincroniza esses dados automaticamente.</p>
          <div><button type="button" data-action="export-backup">Exportar backup completo</button><button type="button" data-action="export-readable">Exportar histórias em texto</button><button type="button" data-action="pick-backup">Importar backup</button></div>
          <button class="nt-memory-danger" type="button" data-action="clear-memories">Apagar todas as memórias do Soso</button>
          <input type="file" id="nt-companion-backup-file" accept="application/json,.json" hidden>
        </div>
        <div class="nt-memory-create">
          <label for="nt-companion-story-title">Título da lembrança</label>
          <input id="nt-companion-story-title" maxlength="80" placeholder="Ex.: Nosso primeiro passeio">
          <label for="nt-companion-story-text">O que aconteceu?</label>
          <textarea id="nt-companion-story-text" maxlength="1800" rows="4" placeholder="Contem a história com as palavras de vocês…"></textarea>
          <label for="nt-companion-story-author">Quem está contando?</label>
          <select id="nt-companion-story-author"><option>Pietro e Emilly</option><option>Pietro</option><option>Emilly</option></select>
          <button class="nt-companion-primary" type="button" data-action="save-memory">Guardar lembrança</button>
        </div>
        <div class="nt-memory-tools">
          <label class="nt-sr-only" for="nt-companion-memory-search">Buscar nas memórias</label>
          <input id="nt-companion-memory-search" type="search" maxlength="100" placeholder="Buscar por palavra, história ou assunto…">
          <label class="nt-sr-only" for="nt-companion-memory-filter">Filtrar por autor</label>
          <select id="nt-companion-memory-filter"><option value="todos">Todos</option><option value="Pietro">Pietro</option><option value="Emilly">Emilly</option><option value="Pietro e Emilly">Nós dois</option></select>
          <label class="nt-sr-only" for="nt-companion-memory-sort">Ordenar memórias</label>
          <select id="nt-companion-memory-sort"><option value="recentes">Mais recentes</option><option value="antigas">Mais antigas</option><option value="titulo">Título (A–Z)</option></select>
        </div>
        <div class="nt-memory-list-heading"><strong>Memórias guardadas</strong><span id="nt-companion-memory-count">0</span></div>
        <div class="nt-companion-memory-list" id="nt-companion-memory-list"></div>
        <div class="nt-memory-consent">
          <label><input type="checkbox" id="nt-companion-remember"> Guardar as próximas mensagens desta conversa neste aparelho</label>
          <small>Desativado por padrão. Isso não envia o conteúdo para a internet. Desmarcar interrompe novos registros; use “Apagar conversa” para excluir o histórico salvo.</small>
        </div>
      </div>
      <div class="nt-companion-view" data-companion-view="cerebro" hidden>
        <div class="nt-brain-card">
          <div class="nt-brain-orbit" aria-hidden="true"><span>🧠</span><i></i><i></i><i></i></div>
          <strong>Rede neural pulsada local</strong>
          <p>Neurônios LIF com conexões recorrentes e pesos que se ajustam com as interações e avaliações de vocês.</p>
        </div>
        <div class="nt-brain-stats">
          <div><strong id="nt-companion-neurons">470</strong><small>neurônios</small></div>
          <div><strong id="nt-companion-synapses">5.640</strong><small>sinapses</small></div>
          <div><strong id="nt-companion-learned">0</strong><small>reforços neurais</small></div>
        </div>
        <div class="nt-brain-topics"><span>Assuntos reconhecidos</span><p id="nt-companion-topics">Ainda estou conhecendo os assuntos de vocês.</p></div>
        <div class="nt-brain-topics"><span>Aprendizado de comportamento</span><p id="nt-companion-behavior-info">Carregando classificador local…</p><small>Modelo pequeno treinado com exemplos escritos para o Soso; não é uma IA generativa nem foi treinado com todo o dataset público.</small></div>
        <div class="nt-brain-topics"><span>Ações permitidas no site</span><p id="nt-companion-action-info">Carregando comandos disponíveis…</p></div>
        <div class="nt-brain-topics"><span>Entendimento de perguntas e estudos</span><p id="nt-companion-study-intent-info">Carregando classificador de estudos…</p><small>Identifica se você pediu explicação, resumo, exemplo, desenho, comparação ou pesquisa. A resposta continua limitada ao conhecimento local disponível.</small></div>
        <p class="nt-brain-explanation">A rede neural controla tendências de reação. A conversa não é premiada automaticamente: os pesos mudam com avaliações de vocês e interações de cuidado. As respostas em português, por enquanto, são construídas consultando as histórias guardadas; este módulo não é um modelo de linguagem generativo como o ChatGPT.</p>
        <button class="nt-companion-secondary" type="button" data-action="reset-brain">Reiniciar aprendizado neural</button>
      </div>
      <footer class="nt-companion-footer">
        <div class="nt-companion-bars">
          <label>Energia <span id="nt-companion-energy-value">78%</span><i><b id="nt-companion-energy"></b></i></label>
          <label>Alegria <span id="nt-companion-joy-value">66%</span><i><b id="nt-companion-joy"></b></i></label>
          <label>Vínculo <span id="nt-companion-bond-value">42%</span><i><b id="nt-companion-bond"></b></i></label>
        </div>
        <div class="nt-companion-actions">
          <button type="button" data-action="pet"><span class="nt-companion-action-icon" aria-hidden="true">${kittenImage()}</span><span>Carinho</span></button>
          <button type="button" data-action="play">🎾 Brincar</button>
          <button type="button" data-action="nap">💤 Descansar</button>
        </div>
      </footer>
    </section>`;
  document.body.appendChild(widget);
}

function sosoAvatarImage() {
  return '<img class="nt-companion-avatar-image" src="./assets/soso-avatar-soft.png" alt="" width="64" height="64" decoding="async">';
}

function kittenImage() {
  return '<img class="nt-companion-kitten-image" src="./assets/interactive-kitten-resting.png" alt="" width="36" height="36" loading="lazy" decoding="async">';
}

function petSVG() {
  const prefix = `nt-pet-${++petSvgSequence}`;
  return `<svg viewBox="0 0 120 120" class="nt-pet-svg" role="img" aria-label="Soso, uma criaturinha virtual rosa e azul">
    <defs>
      <linearGradient id="${prefix}-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd9e3"/><stop offset="1" stop-color="#ef82a4"/></linearGradient>
      <linearGradient id="${prefix}-belly" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8fa"/><stop offset="1" stop-color="#ffe6ee"/></linearGradient>
      <linearGradient id="${prefix}-ear" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8acc2"/><stop offset="1" stop-color="#c9b9fa"/></linearGradient>
    </defs>
    <ellipse cx="60" cy="108" rx="31" ry="6" fill="#7c3654" opacity=".12"/>
    <path d="M26 40 Q12 4 40 20 Q50 25 51 37 M94 40 Q108 4 80 20 Q70 25 69 37" fill="url(#${prefix}-ear)" stroke="#d86e93" stroke-width="2.5"/>
    <path d="M31 49 C24 24 43 12 60 17 C79 10 99 28 91 53 C108 72 93 105 61 105 C28 108 13 78 31 49Z" fill="url(#${prefix}-body)" stroke="#d76d91" stroke-width="2.5"/>
    <path d="M37 31 C30 17 44 7 54 20 C56 7 71 7 74 22 C84 12 94 22 84 35 C70 29 51 29 37 31Z" fill="#a85d82" stroke="#884566" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M44 22 Q48 16 52 23 M63 17 Q69 13 70 22 M80 24 Q85 20 86 27" fill="none" stroke="#f5c3d5" stroke-width="2" stroke-linecap="round" opacity=".85"/>
    <path d="M38 75 C43 65 76 64 83 77 C87 92 72 100 59 99 C43 99 33 89 38 75Z" fill="url(#${prefix}-belly)" opacity=".92"/>
    <ellipse cx="45" cy="57" rx="5.5" ry="7" fill="#493044" class="nt-pet-eye"/><ellipse cx="75" cy="57" rx="5.5" ry="7" fill="#493044" class="nt-pet-eye"/>
    <circle cx="47" cy="54" r="1.8" fill="white"/><circle cx="77" cy="54" r="1.8" fill="white"/>
    <ellipse cx="31" cy="69" rx="7" ry="4" fill="#ed8aa7" opacity=".65"/><ellipse cx="89" cy="69" rx="7" ry="4" fill="#ed8aa7" opacity=".65"/>
    <path d="M54 69 Q60 76 67 69" fill="none" stroke="#9d4d70" stroke-width="2.5" stroke-linecap="round" class="nt-pet-mouth"/>
    <path d="M51 24 Q60 17 69 24" fill="none" stroke="#fff" stroke-width="3" opacity=".65" stroke-linecap="round"/>
    <path d="M87 85 Q99 78 103 89" fill="none" stroke="#e5b4cb" stroke-width="5" stroke-linecap="round"/>
    <path d="M60 83 C55 77 47 84 60 93 C73 84 65 77 60 83Z" fill="#e96f98" opacity=".85"/>
    <path d="M37 96 Q60 108 83 96" fill="none" stroke="#7c9acb" stroke-width="4" stroke-linecap="round" opacity=".85"/>
    <circle cx="60" cy="99" r="3.2" fill="#fff3fb" stroke="#d76d91" stroke-width="1"/>
  </svg>`;
}

function bindEvents() {
	  const widget = document.getElementById('nt-companion-widget');
	  const launcher = document.getElementById('nt-companion-launcher');
	  const avatarStatus = document.getElementById('nt-companion-avatar-status');
	  avatarInteraction = createAvatarInteractionController({
	    onChange: ({ state: nextState }) => applyAvatarInteractionToElement(launcher, nextState, { liveRegion: avatarStatus }),
	  });
  applyAvatarInteractionToElement(launcher, avatarInteraction.getState());
	  const updateVisualViewport = () => {
    const metrics = getCompanionViewportMetrics(window.visualViewport);
    if (!metrics || !widget) return;
    widget.style.setProperty('--nt-companion-visual-height', metrics.height);
    widget.style.setProperty('--nt-companion-visual-bottom', metrics.bottom);
  };
  updateVisualViewport();
  window.visualViewport?.addEventListener('resize', updateVisualViewport, { passive: true });
  window.visualViewport?.addEventListener('scroll', updateVisualViewport, { passive: true });
  window.addEventListener('resize', updateVisualViewport, { passive: true });
  const flightLayer = document.getElementById('nt-companion-flight');
  const flightSprite = flightLayer?.querySelector('.nt-companion-flight-sprite');
  let flightActive = false;
  const cancelFlight = () => {
    if (!flightLayer || !flightSprite) return;
    flightActive = false;
    flightLayer.classList.remove('is-flying');
    flightLayer.hidden = true;
  };
  flightSprite?.addEventListener('animationend', event => {
    if (event.target !== flightSprite || event.animationName !== 'nt-soso-jetpack-flight') return;
    cancelFlight();
  });
  window.addEventListener('nt:active-area-change', event => {
    const detail = event.detail || {};
    const mode = document.body?.dataset.motion || 'normal';
    const prefersReducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const launcher = document.getElementById('nt-companion-launcher');
    const busy = Boolean(document.hidden || isOpen || isListening || flightActive || launcher?.classList.contains('is-dragging'));
    if (!flightLayer || !flightSprite || !shouldStartSosoFlight({
      areaId: detail.areaId,
      previousAreaId: detail.previousAreaId,
      motionMode: mode,
      prefersReducedMotion,
      busy,
    })) return;

    const area = document.getElementById(detail.areaId);
    const rect = area?.getBoundingClientRect();
    if (!rect) return;
    const viewportHeight = Math.max(0, Number(window.innerHeight) || 0);
    const maxTop = Math.max(12, viewportHeight - 72);
    const desiredTop = rect.top + Math.min(92, Math.max(24, rect.height * 0.14));
    const top = Math.max(12, Math.min(maxTop, desiredTop));
    flightLayer.style.setProperty('--nt-soso-flight-top', `${Math.round(top)}px`);
    flightLayer.dataset.motion = mode;
    flightLayer.hidden = false;
    flightActive = true;
    flightLayer.classList.add('is-flying');
  });
  window.addEventListener('nt:motion-mode-change', event => {
    const reducedBySystem = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    if (event.detail?.mode === 'off' || reducedBySystem) cancelFlight();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelFlight();
  });
  widget.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;

    if (button.dataset.companionTab) {
      setTab(button.dataset.companionTab);
      return;
    }

    const action = button.dataset.action;
    if (action === 'quick-question') {
      setTab('conversa');
      submitQuestion(button.dataset.question || '');
    }
    else if (action === 'ask-external-ai') void askExternalQuestion(button.dataset.message);
    else if (action === 'toggle-wake-listening') toggleWakeListening();
    else if (action === 'close') openPanel(false);
    else if (action === 'save-message-memory') saveMessageAsMemory(button.dataset.message);
    else if (action === 'export-backup') exportCompanionBackup();
    else if (action === 'export-readable') exportReadableMemories();
    else if (action === 'clear-memories') clearAllMemories();
    else if (action === 'edit-memory') editMemory(button.dataset.memory);
    else if (action === 'pick-backup') document.getElementById('nt-companion-backup-file')?.click();
    else if (action === 'pet') petAction('carinho');
    else if (action === 'play') petAction('brincar');
    else if (action === 'nap') petAction('descansar');
    else if (action === 'import-memories') {
      if (window.confirm('Importar os diálogos narrativos da Casinha, as memórias do dia e os registros do Love City para o Soso?')) importSiteMemories();
    } else if (action === 'save-memory') addManualMemory();
    else if (action === 'remove-memory') {
      const id = button.dataset.memory;
      if (window.confirm('Remover esta lembrança do Soso?')) removeMemory(id);
    } else if (action === 'feedback') handleFeedback(button);
    else if (action === 'study-reaction' || action === 'study-search' || action === 'study-open' || action === 'study-related' || action === 'study-quiz-answer') handleStudyBoardAction(button);
    else if (action === 'study-timer-toggle' || action === 'study-timer-reset') handleStudyTimerAction(button);
    else if (action === 'clear-chat') {
      if (window.confirm('Apagar o histórico de conversa salvo neste aparelho?')) {
        activeReplyController?.abort();
        activeReplyController = null;
        aiSessionMessageIds.clear();
        const bubble = document.getElementById('nt-companion-bubble');
        bubble?.classList.remove('is-visible', 'is-reply', 'is-thinking');
        chatMessages = [defaultWelcome()];
        state.messages = [];
        renderChat();
        scheduleSave();
      }
    } else if (action === 'reset-brain') {
      if (window.confirm('Reiniciar os pesos aprendidos? As histórias e lembranças não serão apagadas.')) {
        state.brainSeed = createBrainSeed();
        brain = new SpikingBrain(null, 0, state.brainSeed);
        state.brainWeights = null;
        state.interactions = 0;
        state.brainTrainingEvents = 0;
        state.learnedTopics = {};
        renderBrainStats();
        scheduleSave();
        createMessage('assistant', 'Reiniciei os pesos do meu cérebro. As lembranças continuam guardadas; vou aprender novas associações a partir de agora.');
      }
    }
  });

  document.getElementById('sec-estudos')?.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.id === 'study-question-mic') startListening('study');
    else if (button.dataset.studyPrompt) {
      const input = document.getElementById('study-question-input');
      if (input) {
        input.value = button.dataset.studyPrompt;
        input.focus({ preventScroll: true });
      }
    }
    else if (button.dataset.action === 'study-timer-toggle' || button.dataset.action === 'study-timer-reset') handleStudyTimerAction(button);
    else if (['study-reaction', 'study-search', 'study-open', 'study-related', 'study-quiz-answer'].includes(button.dataset.action)) handleStudyBoardAction(button);
  });

	  let dragStart = null;
	  launcher.addEventListener('focus', () => avatarInteraction?.send('focus'));
	  launcher.addEventListener('blur', () => avatarInteraction?.send('blur'));
  launcher.addEventListener('pointerdown', event => {
    if (isOpen || event.button !== 0) return;
    dragStart = { x: event.clientX, y: event.clientY, offsetX: petOffset.x, offsetY: petOffset.y, moved: false };
    try { launcher.setPointerCapture(event.pointerId); } catch (_) {}
  });
  launcher.addEventListener('pointermove', event => {
    if (!dragStart) return;
    const dx = event.clientX - dragStart.x;
    const dy = event.clientY - dragStart.y;
    if (Math.abs(dx) + Math.abs(dy) > 7) dragStart.moved = true;
    if (!dragStart.moved) return;
    const rect = launcher.getBoundingClientRect();
    const baseLeft = rect.left - petOffset.x;
    const baseTop = rect.top - petOffset.y;
    const minX = 8 - baseLeft;
    const maxX = window.innerWidth - rect.width - 8 - baseLeft;
    const minY = 8 - baseTop;
    const maxY = window.innerHeight - rect.height - 8 - baseTop;
    const x = clampNumber(dragStart.offsetX + dx, minX, maxX);
    const y = clampNumber(dragStart.offsetY + dy, minY, maxY);
    petOffset = { x, y };
    launcher.classList.add('is-dragging');
    launcher.style.translate = `${x}px ${y}px`;
    event.preventDefault();
  });
  const finishDrag = () => {
    if (dragStart?.moved) {
      launcher.dataset.dragged = 'true';
      window.setTimeout(() => { delete launcher.dataset.dragged; }, 260);
    }
    dragStart = null;
    launcher.classList.remove('is-dragging');
  };
  launcher.addEventListener('pointerup', finishDrag);
  launcher.addEventListener('pointercancel', finishDrag);
	  launcher.addEventListener('click', () => {
	    if (launcher.dataset.dragged === 'true') return;
	    avatarInteraction?.send('interact');
	    openPanel(!isOpen);
	  });
	  widget.addEventListener('keydown', event => {
	    if (event.key === 'Escape') {
	      event.preventDefault();
	      avatarInteraction?.send('escape');
	      if (isOpen) { interruptSpeech(); openPanel(false); }
	    }
	  });
  const chatForm = document.getElementById('nt-companion-form');
  const chatInput = document.getElementById('nt-companion-input');
  const studyQuestionInput = document.getElementById('study-question-input');
  const submitComposer = () => {
    if (typeof chatForm.requestSubmit === 'function') chatForm.requestSubmit();
    else chatForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  };
  chatInput.addEventListener('input', () => {
    voiceInputOrigin.clearIfEmpty(chatInput);
    chatInput.style.height = 'auto';
    const maxHeight = 128;
    const contentHeight = chatInput.scrollHeight;
    chatInput.style.height = `${Math.min(Math.max(contentHeight, 64), maxHeight)}px`;
    chatInput.style.overflowY = contentHeight > maxHeight ? 'auto' : 'hidden';
  });
  chatInput.addEventListener('keydown', event => {
    if (!shouldSubmitChatOnEnter(event)) return;
    event.preventDefault();
    submitComposer();
  });
  chatForm.addEventListener('submit', event => {
    event.preventDefault();
    submitQuestion(chatInput.value || '');
  });
  document.getElementById('nt-companion-mic').addEventListener('click', startListening);
  document.getElementById('study-question-form')?.addEventListener('submit', event => {
    event.preventDefault();
    submitQuestion(studyQuestionInput?.value || '', false, 'study-question-input');
  });
  studyQuestionInput?.addEventListener('input', () => voiceInputOrigin.clearIfEmpty(studyQuestionInput));
  document.getElementById('nt-companion-memory-search')?.addEventListener('input', event => {
    memorySearchQuery = event.target.value.slice(0, 100);
    renderMemories();
  });
  document.getElementById('nt-companion-memory-filter')?.addEventListener('change', event => {
    memoryAuthorFilter = event.target.value;
    renderMemories();
  });
  document.getElementById('nt-companion-memory-sort')?.addEventListener('change', event => {
    memorySortMode = event.target.value;
    renderMemories();
  });
  const speakerSelect = document.getElementById('nt-companion-speaker');
  speakerSelect.value = state.activeSpeaker;
  speakerSelect.addEventListener('change', event => {
    state.activeSpeaker = ['Pietro', 'Emilly', 'Pietro e Emilly'].includes(event.target.value) ? event.target.value : 'Pietro';
    const authorSelect = document.getElementById('nt-companion-story-author');
    if (authorSelect && state.activeSpeaker !== 'Pietro e Emilly') authorSelect.value = state.activeSpeaker;
    scheduleSave();
  });
  document.getElementById('nt-companion-backup-file').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (!window.confirm('Importar as lembranças deste arquivo? Elas serão mescladas ao caderno atual.')) return;
      await importCompanionBackup(file);
    } catch (error) {
      createMessage('assistant', error?.message || 'Não consegui importar esse backup.');
    } finally { event.target.value = ''; }
  });
  document.getElementById('nt-companion-remember').addEventListener('change', event => {
    state.rememberConversation = Boolean(event.target.checked);
    if (state.rememberConversation) state.messages = filterPersistableMessages(chatMessages, MAX_SAVED_MESSAGES);
    else state.messages = [];
    scheduleSave();
  });
  document.getElementById('nt-companion-speak-enabled').addEventListener('change', event => {
    state.speakResponses = Boolean(event.target.checked);
    state.speakPreferenceSet = true;
    if (!state.speakResponses) interruptSpeech();
    scheduleSave();
  });
}

function clampNumber(value, min, max) {
  return Math.max(min, Math.min(max, Number(value) || 0));
}

function startNeedsClock() {
  clearInterval(needsTimer);
  needsTimer = window.setInterval(() => {
    const previousEnergy = state.energy;
    const previousJoy = state.joy;
    applyElapsedNeeds();
    if (previousEnergy !== state.energy || previousJoy !== state.joy) {
      renderStatus();
      scheduleSave();
    }
  }, 60_000);
}

function startIdleBehavior() {
  const wander = () => {
    if (document.hidden || isOpen || isListening) return;
    const launcher = document.getElementById('nt-companion-launcher');
    if (!launcher) return;
    const rect = launcher.getBoundingClientRect();
    const baseLeft = rect.left - petOffset.x;
    const baseTop = rect.top - petOffset.y;
    const minX = 8 - baseLeft;
    const maxX = window.innerWidth - rect.width - 8 - baseLeft;
    const minY = 8 - baseTop;
    const maxY = window.innerHeight - rect.height - 8 - baseTop;
    petOffset = {
      x: clampNumber(petOffset.x + (Math.random() * 100 - 50), minX, maxX),
      y: clampNumber(petOffset.y + (Math.random() * 76 - 38), minY, maxY),
    };
    launcher.style.translate = `${petOffset.x}px ${petOffset.y}px`;
    const idleResult = brain.stimulate({
      quietude: 0.22,
      curiosidade: Math.max(0.12, Math.min(0.55, state.curiosity / 180)),
      descanso: state.energy < 32 ? 0.75 : 0,
    }, { reward: 0, steps: 20 });
    if (state.energy < 32 || idleResult.output === 'descansar') setMood('sonolento');
    else if (idleResult.output === 'surpresa' && state.curiosity > 55) setMood('surpreso');
    else if (Math.random() > 0.55 && state.energy > 25) setMood('curioso');
  };
  const scheduleWander = () => {
    clearTimeout(wanderTimer);
    wanderTimer = window.setTimeout(() => {
      wander();
      scheduleWander();
    }, 9000 + Math.random() * 9000);
  };
  scheduleWander();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(wanderTimer);
    else scheduleWander();
  });
  return () => clearTimeout(wanderTimer);
}

export async function initCompanion() {
  if (document.getElementById('nt-companion-widget')) return;
  await loadState();
  createWidget();
  bindEvents();
  window.addEventListener('pestinha:watch-invite', event => {
    const from = event.detail?.from === 'pietro' ? 'Pietro' : 'Emilly';
    const content = String(event.detail?.content || 'um vídeo').slice(0, 120);
    const message = `${from} pediu para você assistir: ${content}. O convite está aqui no Cinema em Dupla. 🎬`;
    createMessage('assistant', message, { welcome: true, source: 'watchparty-invite' });
    showReplyBubble(message);
    if (state.speakResponses) speak(message);
    setMood('surpreso', 'Chegou um convite de cinema! 🎬');
  });
  window.addEventListener('watchparty:video-state', event => {
    const detail = event.detail || {};
    const notice = getCinemaNotice(detail);
    const key = `${detail.id || detail.url || detail.title || 'cinema'}:${detail.status || ''}`;
    if (!notice || key === lastCinemaNoticeKey) return;
    lastCinemaNoticeKey = key;
    createMessage('assistant', notice, { welcome: true, source: 'watchparty-state' });
    showReplyBubble(notice);
    if (state.speakResponses) speak(notice);
    if (detail.status === 'received') setMood('surpreso', 'Chegou um convite de cinema! 🎬');
  });
  renderChat();
  renderMemories();
  renderStudyBoards();
  ensureStudyTimerTicker();
  renderBrainStats();
  renderStatus();
  startNeedsClock();
  await readMicrophonePermission();
  updateWakeButton();
  // O microfone só inicia por ação explícita no botão de voz.
  // Ao voltar para a aba, não reativa sozinho: a pessoa decide quando ouvir.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopWakeListening(); stopListening(); }
    else updateWakeButton();
  });
  window.addEventListener('pagehide', () => { stopWakeListening(); stopListening(); clearInterval(studyTimerInterval); studyTimerInterval = null; clearTimeout(remoteSaveTimer); void pushRemoteMemory(true); }, { once: true });
  document.getElementById('nt-companion-memory-search')?.addEventListener('input', event => {
    memorySearchQuery = event.target.value.slice(0, 100);
    renderMemories();
  });
  document.getElementById('nt-companion-memory-filter')?.addEventListener('change', event => {
    memoryAuthorFilter = event.target.value;
    renderMemories();
  });
  document.getElementById('nt-companion-memory-sort')?.addEventListener('change', event => {
    memorySortMode = event.target.value;
    renderMemories();
  });
  const speakerSelect = document.getElementById('nt-companion-speaker');
  if (speakerSelect) speakerSelect.value = state.activeSpeaker;
  const authorSelect = document.getElementById('nt-companion-story-author');
  if (authorSelect && state.activeSpeaker !== 'Pietro e Emilly') authorSelect.value = state.activeSpeaker;
  const remember = document.getElementById('nt-companion-remember');
  if (remember) remember.checked = state.rememberConversation;
  const speakEnabled = document.getElementById('nt-companion-speak-enabled');
  if (speakEnabled) speakEnabled.checked = state.speakResponses;
  setMood('curioso', 'Oi! Sou o Soso. 🐾');
  startIdleBehavior();
  console.info(`[Soso] ativo: ${NEURON_COUNT} neurônios, ${SYNAPSE_COUNT} conexões esparsas; conversa local sem API externa`);
}
