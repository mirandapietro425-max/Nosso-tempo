export function shouldShowSosoWelcomeArt(messages) {
  return Array.isArray(messages)
    && messages.length === 1
    && messages[0]?.role === 'assistant'
    && messages[0]?.welcome === true
    && !messages[0]?.source
    && !messages[0]?.pending;
}
