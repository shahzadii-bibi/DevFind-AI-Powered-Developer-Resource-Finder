export class AdminRequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function requestAdmin(path, { method = 'GET', data, signal } = {}) {
  const response = await fetch('/api/admin' + path, {
    method,
    headers: data === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
    signal,
  }).catch(() => null);
  const payload = response && await response.json().catch(() => null);

  if (!response?.ok) {
    throw new AdminRequestError(response?.status, payload?.error ?? 'The admin area is temporarily unavailable.');
  }

  return payload;
}
