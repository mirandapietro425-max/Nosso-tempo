/* Captura manual de voz do Pestinha, separada da conversa e do reconhecimento contínuo. */
export function voiceRecognitionConstructor(scope = globalThis) {
  return scope.SpeechRecognition || scope.webkitSpeechRecognition || null;
}

export function describeVoiceError(error) {
  const messages = {
    'not-allowed': 'O microfone foi bloqueado. Permita o acesso ao microfone nas configurações do navegador e tente novamente.',
    'service-not-allowed': 'O navegador não autorizou o serviço de reconhecimento. Verifique a permissão do microfone ou digite sua mensagem.',
    'audio-capture': 'Não encontrei um microfone disponível. Verifique o aparelho ou digite sua mensagem.',
    network: 'O reconhecimento de voz está indisponível pela rede neste momento. Você ainda pode digitar sua mensagem.',
    'no-speech': 'Não detectei fala. Toque no microfone e tente falar novamente, ou digite sua mensagem.',
    aborted: 'A escuta foi encerrada. Você pode tentar de novo ou digitar sua mensagem.',
    'language-not-supported': 'Este navegador não oferece reconhecimento em português. Você pode digitar sua mensagem.',
  };
  return messages[error] || 'Não consegui iniciar ou concluir a escuta. Tente novamente ou digite sua mensagem.';
}

/**
 * Cria uma sessão curta de reconhecimento. A UI, envio de transcrição e humor
 * ficam no chamador; este módulo controla a API do navegador e sua limpeza.
 */
export function createVoiceInput({
  scope = globalThis,
  onStatus = () => {},
  onListeningChange = () => {},
  onTranscript = () => {},
  onStart = () => {},
} = {}) {
  let activeRecognition = null;
  let listening = false;

  const setListening = (value) => {
    listening = Boolean(value);
    onListeningChange(listening);
  };

  function stop() {
    const current = activeRecognition;
    activeRecognition = null;
    setListening(false);
    try { current?.stop(); } catch (_) {}
  }

  function start() {
    const Recognition = voiceRecognitionConstructor(scope);
    if (!Recognition) {
      onStatus('Este navegador não oferece reconhecimento de voz. Digite sua mensagem no campo abaixo.');
      return;
    }
    if (listening) { stop(); return; }
    if (!scope.isSecureContext) {
      onStatus('Para usar o microfone, abra o site por uma conexão segura (HTTPS). Você pode digitar sua mensagem abaixo.');
      return;
    }

    onStatus('Preparando o microfone…');
    let instance;
    try { instance = new Recognition(); }
    catch (_) {
      onStatus('Não consegui preparar o reconhecimento de voz. Você pode digitar sua mensagem abaixo.');
      return;
    }

    activeRecognition = instance;
    instance.lang = 'pt-BR';
    instance.interimResults = false;
    instance.continuous = false;
    let errorReported = false;

    instance.onstart = () => {
      if (activeRecognition !== instance) return;
      setListening(true);
      onStatus('Estou ouvindo. Fale agora; se preferir, você também pode digitar.');
      onStart();
    };
    instance.onresult = (event) => {
      if (activeRecognition !== instance) return;
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) onTranscript(transcript);
    };
    instance.onerror = (event) => {
      if (activeRecognition !== instance) return;
      errorReported = true;
      onStatus(describeVoiceError(event.error));
    };
    instance.onend = () => {
      if (activeRecognition !== instance) return;
      const hadBeenListening = listening;
      activeRecognition = null;
      setListening(false);
      if (hadBeenListening && !errorReported) {
        onStatus('A escuta terminou. Toque no microfone para tentar de novo ou digite sua mensagem.');
      }
    };

    try { instance.start(); }
    catch (error) {
      activeRecognition = null;
      setListening(false);
      onStatus(describeVoiceError(error?.name === 'NotAllowedError'
        ? 'not-allowed'
        : error?.name === 'NotSupportedError' ? 'language-not-supported' : ''));
    }
  }

  return { start, stop, isListening: () => listening };
}
