export async function requestCatalog(path, signal) {
  const response = await fetch(path, { signal }).catch(() => null);
  const payload = response && await response.json().catch(() => null);

  if (!response?.ok || !payload) {
    throw new Error(payload?.error ?? 'The resource directory is temporarily unavailable.');
  }

  return payload;
}
