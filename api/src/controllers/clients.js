import { z } from 'zod';
import { randomBytes } from 'node:crypto';
import Client from '../models/client.js';
import ClientSession from '../models/clientSession.js';
import { hashPassword, hashToken, verifyPassword } from '../utils/auth.js';

const sessionDuration = 7 * 24 * 60 * 60 * 1000;

const clientSchema = z.object({
  name: z.string().trim().min(1, 'Name must not be empty.'),
  email: z.string().trim().email('Enter a valid email address.'),
  phone: z.string().trim().min(1, 'Phone must not be empty.'),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
}).strict();

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.').max(128),
}).strict();

function validateBody(schema, req, res) {
  const result = schema.safeParse(req.body);
  if (result.success) return result.data;

  const details = result.error.issues.map(issue => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
  res.status(400).json({ error: 'Validation failed.', details });
  return null;
}

function getSessionToken(req) {
  const cookies = (req.headers.cookie || '').split(';');
  const sessionCookie = cookies.map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith('client_session='));
  return sessionCookie ? sessionCookie.slice('client_session='.length) : null;
}

export const registerClient = async (req, res) => {
  const data = validateBody(clientSchema, req, res);
  if (!data) return;

  try {
    const { password, ...details } = data;
    const client = await Client.create({ ...details, passwordHash: await hashPassword(password) });
    res.status(201).json(client);
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      return res.status(409).json({ error: 'A client with this email is already registered.' });
    }
    throw error;
  }
};

export const loginClient = async (req, res) => {
  const data = validateBody(loginSchema, req, res);
  if (!data) return;

  const email = data.email.toLowerCase();
  const client = await Client.findOne({ email }).select('+passwordHash');
  const storedPasswordHash = client ? client.passwordHash : null;
  const passwordMatches = await verifyPassword(data.password, storedPasswordHash);
  if (!client || !passwordMatches) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + sessionDuration);

  // Store only a hash of the token; the browser receives the original.
  await ClientSession.create({
    tokenHash: hashToken(token),
    clientId: client.id,
    expiresAt,
  });

  res.set('Cache-Control', 'no-store');
  res.cookie('client_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: sessionDuration,
  });
  res.json(client);
};

export const getCurrentClient = async (req, res) => {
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
  res.json(client);
};

export const logoutClient = async (req, res) => {
  const token = getSessionToken(req);
  if (token && /^[0-9a-f]{64}$/.test(token)) {
    await ClientSession.deleteOne({ tokenHash: hashToken(token) });
  }

  res.set('Cache-Control', 'no-store');
  res.clearCookie('client_session', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
  res.json({ message: 'Logged out successfully.' });
};
