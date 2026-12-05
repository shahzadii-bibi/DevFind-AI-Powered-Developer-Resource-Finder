async function requestChat(path, input, signal, errorMessage) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal,
  }).catch(() => null);
  const payload = response && await response.json().catch(() => null);

  if (!response?.ok || !payload) {
    throw new Error(payload?.error ?? errorMessage);
  }
  return payload;
}

export function sendChat(input, signal) {
  return requestChat('/api/chat', input, signal, 'Chat is temporarily unavailable. Try again.');
}

export function searchChatWeb(query, signal) {
  return requestChat('/api/chat/web-search', { query }, signal, 'Web search is temporarily unavailable. Try again.');
}
