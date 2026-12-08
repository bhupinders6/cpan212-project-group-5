import { after, before, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import app from '../src/app.js';
import Budget from '../src/models/budgetDocument.js';
import Client from '../src/models/client.js';
import ClientSession from '../src/models/clientSession.js';
import Remittance from '../src/models/remittance.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

test('remittance endpoints use the database and preserve the response shape', async () => {
  const data = { recipient: 'Test', amount: 100, rate: 60, date: '2026-10-25', purpose: 'Family' };
  const document = new Remittance({ id: 'existing-id', ...data });
  const create = mock.method(Remittance, 'create', async () => document);
  const list = mock.method(Remittance, 'find', async () => [document]);
  const exists = mock.method(Remittance, 'exists', async () => ({ _id: document._id }));
  const update = mock.method(Remittance, 'findOneAndUpdate', async () => document);
  const remove = mock.method(Remittance, 'findOneAndDelete', async () => null);
  try {
    let response = await fetch(`${baseUrl}/api/remittances`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { id: 'existing-id', ...data });
    assert.deepEqual(create.mock.calls[0].arguments[0], data);

    response = await fetch(`${baseUrl}/api/remittances`);
    assert.deepEqual(await response.json(), [{ id: 'existing-id', ...data }]);
    assert.equal(list.mock.callCount(), 1);

    response = await fetch(`${baseUrl}/api/remittances/existing-id`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: 200 }),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(update.mock.calls[0].arguments[0], { id: 'existing-id' });
    assert.deepEqual(update.mock.calls[0].arguments[1], { amount: 200 });

    response = await fetch(`${baseUrl}/api/remittances/missing`, { method: 'DELETE' });
    assert.equal(response.status, 404);
  } finally {
    create.mock.restore(); list.mock.restore(); exists.mock.restore(); update.mock.restore(); remove.mock.restore();
  }
});

test('budget writes use validated fields and database failures surface', async () => {
  const data = { userId: 'user-1', currency: 'CAD', monthlyLimit: 1000, month: 'November', year: 2026 };
  const document = new Budget({ id: 'budget-id', ...data });
  const create = mock.method(Budget, 'create', async () => document);
  const list = mock.method(Budget, 'find', async () => { throw new Error('Database unavailable'); });
  try {
    let response = await fetch(`${baseUrl}/api/budgets`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, id: 'untrusted-id' }),
    });
    assert.equal(response.status, 201);
    const body = await response.json();
    assert.equal(body.id, 'budget-id');
    assert.equal(body._id, undefined);
    assert.deepEqual(create.mock.calls[0].arguments[0], data);

    response = await fetch(`${baseUrl}/api/budgets`);
    assert.equal(response.status, 500);
    assert.equal((await response.json()).error.message, 'Database unavailable');
  } finally {
    create.mock.restore(); list.mock.restore();
  }
});

test('client registration hashes passwords and validates client details', async () => {
  const data = { name: 'Sam Lee', email: 'sam@example.com', phone: '+1 555 0100', password: 'strong-password' };
  const create = mock.method(Client, 'create', async fields => new Client({ id: 'client-id', ...fields }));
  try {
    let response = await fetch(`${baseUrl}/api/clients/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { id: 'client-id', name: data.name, email: data.email, phone: data.phone });
    const stored = create.mock.calls[0].arguments[0];
    assert.equal(stored.password, undefined);
    assert.match(stored.passwordHash, /^[0-9a-f]{32}:[0-9a-f]{128}$/);

    response = await fetch(`${baseUrl}/api/clients/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, email: 'not-an-email' }),
    });
    assert.equal(response.status, 400);
    assert.equal(create.mock.callCount(), 1);

    response = await fetch(`${baseUrl}/api/clients/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, password: 'short' }),
    });
    assert.equal(response.status, 400);
    assert.equal(create.mock.callCount(), 1);

    create.mock.mockImplementationOnce(async () => {
      const error = new Error('Duplicate email');
      error.code = 11000;
      error.keyPattern = { email: 1 };
      throw error;
    });
    response = await fetch(`${baseUrl}/api/clients/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    assert.equal(response.status, 409);
  } finally {
    create.mock.restore();
  }
});

test('login verifies credentials and creates an expiring session', async () => {
  let client;
  let session;
  const createClient = mock.method(Client, 'create', async fields => {
    client = new Client({ id: 'client-id', ...fields });
    return client;
  });

  const findClient = mock.method(Client, 'findOne', query => {
    if (query.email !== undefined) {
      return { select: async () => query.email === client.email ? client : null };
    }
    return Promise.resolve(query.id === client.id ? client : null);
  });
  const createSession = mock.method(ClientSession, 'create', async fields => { session = fields; });
  const findSession = mock.method(ClientSession, 'findOne', async query => (
    session && query.tokenHash === session.tokenHash && session.expiresAt > query.expiresAt.$gt ? session : null
  ));
  const post = (path, body) => fetch(`${baseUrl}/api/clients/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  try {
    let response = await post('register', {
      name: 'Sam Lee', email: 'sam@example.com', phone: '+1 555 0100', password: 'strong-password',
    });
    assert.equal(response.status, 201);

    response = await post('login', { email: 'SAM@example.com', password: 'strong-password' });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      id: 'client-id', name: 'Sam Lee', email: 'sam@example.com', phone: '+1 555 0100',
    });
    const cookie = response.headers.get('set-cookie');
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);
    const token = /client_session=([0-9a-f]{64})/.exec(cookie)[1];
    assert.notEqual(session.tokenHash, token);
    assert.equal(session.clientId, 'client-id');

    response = await fetch(`${baseUrl}/api/clients/me`, { headers: { Cookie: `client_session=${token}` } });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).id, 'client-id');

    session.expiresAt = new Date(0);
    response = await fetch(`${baseUrl}/api/clients/me`, { headers: { Cookie: `client_session=${token}` } });
    assert.equal(response.status, 401);
    response = await fetch(`${baseUrl}/api/clients/me`);
    assert.equal(response.status, 401);

    response = await post('login', { email: 'sam@example.com', password: 'wrong-password' });
    assert.equal(response.status, 401);
    response = await post('login', { email: 'missing@example.com', password: 'strong-password' });
    assert.equal(response.status, 401);
    client.passwordHash = undefined;
    response = await post('login', { email: 'sam@example.com', password: 'strong-password' });
    assert.equal(response.status, 401);
    assert.equal(createSession.mock.callCount(), 1);
  } finally {
    createClient.mock.restore(); findClient.mock.restore(); createSession.mock.restore(); findSession.mock.restore();
  }
});

test('logout removes the current session and clears the cookie', async () => {
  const token = 'a'.repeat(64);
  const tokenHash = createHash('sha256').update(token).digest('hex');
  let session = { tokenHash, clientId: 'client-id', expiresAt: new Date(Date.now() + 60000) };
  const remove = mock.method(ClientSession, 'deleteOne', async query => {
    if (session && query.tokenHash === session.tokenHash) session = null;
  });
  const findSession = mock.method(ClientSession, 'findOne', async query => (
    session && query.tokenHash === session.tokenHash ? session : null
  ));
  const cookie = `other=value; client_session=${token}`;
  try {
    let response = await fetch(`${baseUrl}/api/clients/logout`, {
      method: 'POST', headers: { Cookie: cookie },
    });
    assert.equal(response.status, 200);
    assert.deepEqual(remove.mock.calls[0].arguments[0], { tokenHash });
    assert.match(response.headers.get('set-cookie'), /client_session=;/);
    assert.match(response.headers.get('set-cookie'), /Expires=Thu, 01 Jan 1970/i);

    response = await fetch(`${baseUrl}/api/clients/me`, { headers: { Cookie: cookie } });
    assert.equal(response.status, 401);

    response = await fetch(`${baseUrl}/api/clients/logout`, { method: 'POST' });
    assert.equal(response.status, 200);
    assert.equal(remove.mock.callCount(), 1);

    remove.mock.mockImplementationOnce(async () => { throw new Error('Database unavailable'); });
    response = await fetch(`${baseUrl}/api/clients/logout`, {
      method: 'POST', headers: { Cookie: cookie },
    });
    assert.equal(response.status, 500);
    assert.equal(response.headers.get('set-cookie'), null);
  } finally {
    remove.mock.restore(); findSession.mock.restore();
  }
});
