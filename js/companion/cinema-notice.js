const STATUS_NOTICES = Object.freeze({
  sent: 'O Cinema confirmou o envio do convite depois da sua confirmação. Registrei esse estado localmente; isso não prova que a outra pessoa já recebeu.',
  received: 'Chegou um convite confirmado no Cinema em Dupla. Você pode entrar, recusar ou deixar para depois.',
  deferred: 'O convite do Cinema ficou guardado para ver depois neste aparelho.',
  viewed: 'Registrei que o vídeo do Cinema foi marcado como visto neste aparelho.',
  error: 'O Cinema encontrou uma falha e não confirmou a operação. Nada deve ser tratado como enviado sem confirmação.',
});

export function getCinemaNotice(detail = {}) {
  const status = String(detail.status || '').toLowerCase();
  return STATUS_NOTICES[status] || '';
}
