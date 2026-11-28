function clean(value, limit = 900) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

export function chooseStudyAdaptation(board) {
  const diagram = board?.diagram;
  if (diagram?.type === 'compare' && diagram.items?.length) {
    return {
      strategy: 'lado-a-lado',
      label: 'Vamos comparar de outro jeito',
      text: diagram.items.map(item => `${clean(item.label, 100)}: ${clean(item.detail, 280)}`).join(' Depois, observe o que muda entre os dois.'),
    };
  }
  if (diagram?.nodes?.length) {
    return {
      strategy: 'passo-a-passo',
      label: 'Vamos por etapas',
      text: diagram.nodes.map((node, index) => `${index + 1}. ${clean(node.label, 100)} — ${clean(node.detail, 240)}`).join(' '),
    };
  }
  if (board?.example) {
    return {
      strategy: 'exemplo-cotidiano',
      label: 'Vamos por um exemplo',
      text: clean(board.example, 700),
    };
  }
  return {
    strategy: 'frase-curta',
    label: 'Vou simplificar',
    text: clean(board?.detail || board?.summary || 'Ainda não tenho informação suficiente para explicar esse assunto de outro jeito.', 700),
  };
}

export function makeStudyVerification(board) {
  const title = clean(board?.title, 120) || 'esse assunto';
  const diagram = board?.diagram;
  if (diagram?.type === 'compare' && diagram.items?.length >= 2) {
    return `Para conferir: qual é a principal diferença entre ${clean(diagram.items[0].label, 80)} e ${clean(diagram.items[1].label, 80)}? Responde com as tuas palavras.`;
  }
  if (diagram?.nodes?.length >= 2) {
    return `Pergunta rápida sobre ${title}: qual é a primeira etapa e o que acontece nela?`;
  }
  return `Pergunta rápida sobre ${title}: consegues explicar a ideia principal com um exemplo?`;
}

export function recordStudyDifficulty(previous = {}, board, helpful) {
  const key = clean(board?.title, 120).toLowerCase() || 'assunto';
  const current = previous[key] || { unclear: 0, helpful: 0, lastStrategy: '' };
  return {
    ...previous,
    [key]: {
      unclear: Math.max(0, Number(current.unclear) || 0) + (helpful ? 0 : 1),
      helpful: Math.max(0, Number(current.helpful) || 0) + (helpful ? 1 : 0),
      lastStrategy: helpful ? current.lastStrategy : chooseStudyAdaptation(board).strategy,
      updatedAt: Date.now(),
    },
  };
}
