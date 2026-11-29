const maxClients = 4096;

export function createRequestLimiter({ maxRequests, windowLengthMs = 60_000, message }) {
  const requests = new Map();
  let windowEnd = 0;

  return function limitRequests(request, response, next) {
    const now = Date.now();
    if (now >= windowEnd) {
      requests.clear();
      windowEnd = now + windowLengthMs;
    }

    const client = request.ip ?? 'local';
    const count = requests.get(client) ?? 0;
    if (count >= maxRequests || (count === 0 && requests.size >= maxClients)) {
      response.set('Retry-After', String(Math.ceil((windowEnd - now) / 1000)));
      return response.status(429).json({ error: message });
    }

    requests.set(client, count + 1);
    return next();
  };
}
