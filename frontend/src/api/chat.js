export async function sendChat(input, signal) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal,
  }).catch(() => null);
  const payload = response && await response.json().catch(() => null);

  if (!response?.ok || !payload) {
    throw new Error(payload?.error ?? 'Chat is temporarily unavailable. Try again.');
  }
  return payload;
}
