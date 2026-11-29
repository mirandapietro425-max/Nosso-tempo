function clean(value, limit = 200) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, limit);
}

export function containsExternalLink(value) {
  return /https?:\/\/[^\s<>"']+/i.test(String(value ?? ''));
}

export function makeInviteConfirmationText({ recipient = 'Emilly', title = 'Cinema em Dupla', url = '' } = {}) {
  const who = clean(recipient, 80) || 'a outra pessoa';
  const what = clean(title, 120) || 'Cinema em Dupla';
  const lines = [`Confirmar convite para ${who}?`, `Conteúdo: ${what}`];
  const link = clean(url, 500);
  if (link) lines.push(`Link do YouTube escolhido:\n${link}`);
  lines.push('A pessoa receberá um aviso no Nosso Tempo. Se cancelar, nada será enviado.');
  return lines.join('\n\n');
}

export function makeLinkConfirmationText({ recipient = 'Emilly', message = '' } = {}) {
  const who = clean(recipient, 80) || 'a outra pessoa';
  const text = clean(message, 500);
  return `Enviar esta mensagem com link para ${who}?\n\n${text}\n\nCancelar mantém o texto no campo e não envia nada.`;
}

export function makePhotoConfirmationText({ recipient = 'Emilly', fileName = 'foto', sizeBytes = 0 } = {}) {
  const who = clean(recipient, 80) || 'a outra pessoa';
  const name = clean(fileName, 160) || 'foto';
  const bytes = Math.max(0, Number(sizeBytes) || 0);
  const size = bytes ? `${Math.max(1, Math.round(bytes / 1024))} KB` : 'tamanho não informado';
  return `Enviar esta foto para ${who} no Cinema em Dupla?\n\nArquivo: ${name} (${size}).\n\nAo confirmar, a foto será compartilhada na sessão. Cancelar não envia nada.`;
}
