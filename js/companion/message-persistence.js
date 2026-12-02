export function filterPersistableMessages(messages, limit = Infinity) {
  const safeMessages = (Array.isArray(messages) ? messages : [])
    .filter(message => message && typeof message === 'object'
      && !message.welcome
      && !message.pending
      && !message.externalProvider);
  if (limit === Infinity) return safeMessages;
  if (!Number.isInteger(limit) || limit < 0) {
    throw new RangeError('limit deve ser Infinity ou um inteiro não negativo');
  }
  if (limit === 0) return [];
  return safeMessages.slice(-limit);
}
