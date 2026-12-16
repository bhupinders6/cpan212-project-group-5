import Client from '../models/client.js';
import ClientSession from '../models/clientSession.js';
import { hashToken } from '../utils/auth.js';

export function getSessionToken(req) {
  
  const cookies = (req.headers.cookie || '').split(';');
  const sessionCookie = cookies.map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith('client_session='));
  return sessionCookie ? sessionCookie.slice('client_session='.length) : null;
}

export async function requireClient(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const token = getSessionToken(req);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) {
    return res.status(401).json({ error: 'Not logged in.' });
  }

  const session = await ClientSession.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!session) {
    return res.status(401).json({ error: 'Not logged in.' });
  }

  const client = await Client.findOne({ id: session.clientId });
  if (!client) {
    return res.status(401).json({ error: 'Not logged in.' });
  }

  req.client = client;
  next();
}
