const windowLengthMs = 60_000;
const requestsPerWindow = 12;
const maxClients = 4096;
const requests = new Map();
let windowEnd = 0;

export function limitChatRequests(request, response, next) {
  const now = Date.now();
  if (now >= windowEnd) {
    requests.clear();
    windowEnd = now + windowLengthMs;
  }

  const client = request.ip ?? 'local';
  const count = requests.get(client) ?? 0;
  if (count >= requestsPerWindow || (count === 0 && requests.size >= maxClients)) {
    response.set('Retry-After', String(Math.ceil((windowEnd - now) / 1000)));
    return response.status(429).json({ error: 'Too many chat requests. Try again shortly.' });
  }

  requests.set(client, count + 1);
  return next();
}
