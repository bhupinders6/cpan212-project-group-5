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
const sessionToken = 'a'.repeat(64);
const sessionCookie = `client_session=${sessionToken}`;

function mockLogin() {
  const session = mock.method(ClientSession, 'findOne', async () => ({ clientId: 'client-id' }));
  const client = mock.method(Client, 'findOne', async () => new Client({ id: 'client-id' }));
  return () => { session.mock.restore(); client.mock.restore(); };
}

before(async () => {
  server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

test('remittance endpoints use the database and preserve the response shape', async () => {
  const restoreLogin = mockLogin();
  const data = { recipient: 'Test', amount: 100, rate: 60, date: '2026-10-25', purpose: 'Family' };
  const document = new Remittance({ id: 'existing-id', ...data });
  const create = mock.method(Remittance, 'create', async () => document);
  const list = mock.method(Remittance, 'find', async () => [document]);
  const exists = mock.method(Remittance, 'exists', async () => ({ _id: document._id }));
  const update = mock.method(Remittance, 'findOneAndUpdate', async () => document);
  const remove = mock.method(Remittance, 'findOneAndDelete', async () => null);
  try {
    let response = await fetch(`${baseUrl}/api/remittances`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: sessionCookie }, body: JSON.stringify(data),
    });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { id: 'existing-id', ...data });
    assert.deepEqual(create.mock.calls[0].arguments[0], { ...data, clientId: 'client-id' });

    response = await fetch(`${baseUrl}/api/remittances`, { headers: { Cookie: sessionCookie } });
    assert.deepEqual(await response.json(), [{ id: 'existing-id', ...data }]);
    assert.equal(list.mock.callCount(), 1);
    assert.deepEqual(list.mock.calls[0].arguments[0], { clientId: 'client-id' });

    response = await fetch(`${baseUrl}/api/remittances/existing-id`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Cookie: sessionCookie }, body: JSON.stringify({ amount: 200 }),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(update.mock.calls[0].arguments[0], { id: 'existing-id', clientId: 'client-id' });
    assert.deepEqual(update.mock.calls[0].arguments[1], { amount: 200 });

    response = await fetch(`${baseUrl}/api/remittances/missing`, { method: 'DELETE', headers: { Cookie: sessionCookie } });
    assert.equal(response.status, 404);
  } finally {
    create.mock.restore(); list.mock.restore(); exists.mock.restore(); update.mock.restore(); remove.mock.restore(); restoreLogin();
  }
});

test('budget writes use validated fields and database failures surface', async () => {
  const restoreLogin = mockLogin();
  const data = { userId: 'user-1', currency: 'CAD', monthlyLimit: 1000, month: 'November', year: 2026 };
  const document = new Budget({ id: 'budget-id', ...data });
  const create = mock.method(Budget, 'create', async () => document);
  const list = mock.method(Budget, 'find', async () => { throw new Error('Database unavailable'); });
  try {
    let response = await fetch(`${baseUrl}/api/budgets`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ ...data, id: 'untrusted-id' }),
    });
    assert.equal(response.status, 201);
    const body = await response.json();
    assert.equal(body.id, 'budget-id');
    assert.equal(body._id, undefined);
    assert.deepEqual(create.mock.calls[0].arguments[0], { ...data, userId: 'client-id', clientId: 'client-id' });

    response = await fetch(`${baseUrl}/api/budgets`, { headers: { Cookie: sessionCookie } });
    assert.equal(response.status, 500);
    assert.equal((await response.json()).error.message, 'Database unavailable');
  } finally {
    create.mock.restore(); list.mock.restore(); restoreLogin();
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
    if (process.env.NODE_ENV === 'production') assert.match(cookie, /;\s*Secure(?:;|$)/i);
    else assert.doesNotMatch(cookie, /;\s*Secure(?:;|$)/i);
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
    if (process.env.NODE_ENV === 'production') assert.match(response.headers.get('set-cookie'), /;\s*Secure(?:;|$)/i);
    else assert.doesNotMatch(response.headers.get('set-cookie'), /;\s*Secure(?:;|$)/i);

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

test('production proxy keeps rate limits separate for forwarded client IPs', { skip: process.env.NODE_ENV !== 'production' }, async () => {
  const request = ip => fetch(`${baseUrl}/api/clients/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
    body: '{}',
  });
  const first = await request('198.51.100.10');
  const second = await request('198.51.100.11');
  const repeat = await request('198.51.100.10');
  assert.equal(first.status, 400);
  assert.equal(second.status, 400);
  assert.equal(repeat.status, 400);
  const remaining = response => Number(/r=(\d+)/.exec(response.headers.get('ratelimit'))[1]);
  assert.equal(remaining(first), remaining(second));
  assert.equal(remaining(repeat), remaining(first) - 1);
});

test('protected resources require a valid session and only expose the current client records', async () => {
  const tokenA = 'a'.repeat(64);
  const tokenB = 'b'.repeat(64);
  const hashA = createHash('sha256').update(tokenA).digest('hex');
  const hashB = createHash('sha256').update(tokenB).digest('hex');
  const session = mock.method(ClientSession, 'findOne', async query => {
    if (query.tokenHash === hashA) return { clientId: 'client-a' };
    if (query.tokenHash === hashB) return { clientId: 'client-b' };
    return null;
  });
  const client = mock.method(Client, 'findOne', async query => new Client({ id: query.id }));
  const mocks = [];
  const resources = [
    { path: 'budgets', model: Budget, data: { userId: 'spoofed', currency: 'CAD', monthlyLimit: 100, month: 'November', year: 2026 }, update: 'PUT' },
    { path: 'remittances', model: Remittance, data: { recipient: 'Test', amount: 100, rate: 1, date: '2026-11-01', purpose: 'Family' }, update: 'PATCH' },
  ];

  try {
    for (const resource of resources) {
      const { path, model, data, update } = resource;
      const records = [
        new model({ ...data, id: 'a-record', clientId: 'client-a' }),
        new model({ ...data, id: 'b-record', clientId: 'client-b' }),
        new model({ ...data, id: 'legacy-record' }),
      ];
      const matches = (record, query) => record.clientId === query.clientId && (!query.id || record.id === query.id);
      mocks.push(mock.method(model, 'find', async query => records.filter(record => matches(record, query))));
      mocks.push(mock.method(model, 'findOne', async query => records.find(record => matches(record, query)) || null));
      mocks.push(mock.method(model, 'findOneAndUpdate', async (query, changes) => {
        const record = records.find(item => matches(item, query));
        if (!record) return null;
        Object.assign(record, changes);
        return record;
      }));
      mocks.push(mock.method(model, 'findOneAndDelete', async query => {
        const index = records.findIndex(record => matches(record, query));
        return index < 0 ? null : records.splice(index, 1)[0];
      }));
      mocks.push(mock.method(model, 'create', async fields => {
        const record = new model({ ...fields, id: 'new-record' });
        records.push(record);
        return record;
      }));
      if (path === 'remittances') {
        mocks.push(mock.method(model, 'exists', async query => records.some(record => matches(record, query))));
      }

      const request = (suffix, options = {}, token = tokenA) => fetch(`${baseUrl}/api/${path}${suffix}`, {
        ...options,
        headers: { Cookie: `client_session=${token}`, 'Content-Type': 'application/json' },
      });

      for (const [suffix, method] of [['', 'GET'], ['', 'POST'], ['/a-record', 'GET'], ['/a-record', update], ['/a-record', 'DELETE']]) {
        const response = await fetch(`${baseUrl}/api/${path}${suffix}`, { method });
        assert.equal(response.status, 401);
      }
      let response = await request('', {}, 'c'.repeat(64));
      assert.equal(response.status, 401);
      response = await request('');
      assert.deepEqual((await response.json()).map(item => item.id), ['a-record']);
      response = await request('', {}, tokenB);
      assert.deepEqual((await response.json()).map(item => item.id), ['b-record']);

      for (const id of ['b-record', 'legacy-record']) {
        response = await request(`/${id}`);
        assert.equal(response.status, 404);
        response = await request(`/${id}`, { method: update, body: JSON.stringify(data) });
        assert.equal(response.status, 404);
        response = await request(`/${id}`, { method: 'DELETE' });
        assert.equal(response.status, 404);
      }

      const newData = path === 'budgets' ? { ...data, clientId: 'client-b' } : data;
      response = await request('', { method: 'POST', body: JSON.stringify(newData) });
      assert.equal(response.status, 201);
      assert.equal(records.find(record => record.id === 'new-record').clientId, 'client-a');
      if (path === 'budgets') assert.equal((await response.json()).userId, 'client-a');
      if (path === 'remittances') {
        response = await request('', { method: 'POST', body: JSON.stringify({ ...data, clientId: 'client-b' }) });
        assert.equal(response.status, 400);
      }

      response = await request('/a-record', { method: update, body: JSON.stringify(data) });
      assert.equal(response.status, 200);
      response = await request('/a-record', { method: 'DELETE' });
      assert.equal(response.status, 204);
    }
  } finally {
    for (const item of mocks) item.mock.restore();
    session.mock.restore(); client.mock.restore();
  }
});
