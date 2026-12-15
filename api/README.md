# Remittance Tracker API

## Run locally

1. Install and start [MongoDB](https://www.mongodb.com/docs/manual/tutorial/install-mongodb-on-windows/), or use MongoDB Atlas.
2. In Windows Command Prompt, open the `api` folder and run:

   ```cmd
   npm install
   npm run dev
   ```

The API runs at `http://localhost:4000`. Check `http://localhost:4000/health` to see if it is running.

The default database is `mongodb://127.0.0.1:27017/remittance_tracker`. To use another database, set `MONGODB_URI` before starting the API:

```cmd
set "MONGODB_URI=your-mongodb-connection-string"
```

You can also set `PORT` and `NODE_ENV`. The API does not automatically load `.env` files; see `.env.example` (`NODE_ENV`, `PORT`, `MONGODB_URI`, `API_URL`) and `web/.env.example` (`NEXT_PUBLIC_API_URL`) for supported variables. Keep real database credentials private and never commit `.env` files.

On Render, use Node 24 and set `NODE_ENV=production`, `MONGODB_URI`, and `SESSION_SECRET` in the service environment. Production trusts one reverse-proxy hop and sets secure session cookies, so serve the app over HTTPS.

Optional: run `npm run seed` to add sample records without overwriting existing ones. Sample records have no client owner and are hidden from protected routes. Old in-memory or browser records are not imported.

## Login and protection

- Register with a name, unique email, phone number, and password of 8 to 128 characters.
- Log in to receive a seven-day session cookie. Log out to end the session.
- Budgets and remittances require login and are only available to their owner. The API assigns the owner automatically.
- Older records without an owner stay in MongoDB but remain hidden. Clients registered without a password cannot log in until password setup is added.
- Production requires HTTPS. Security headers (`helmet`) and rate limiting on `/api/clients` (`429` after repeated requests) are enabled.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/clients/register` | Register a client |
| POST | `/api/clients/login` | Log in |
| POST | `/api/clients/logout` | Log out |
| GET | `/api/clients/me` | Get the logged-in client |
| GET | `/api/budgets` | List your budgets |
| GET | `/api/budgets/:id` | Get a budget |
| POST | `/api/budgets` | Create a budget |
| PUT | `/api/budgets/:id` | Update a budget |
| DELETE | `/api/budgets/:id` | Delete a budget |
| GET | `/api/remittances` | List your remittances |
| GET | `/api/remittances/:id` | Get a remittance |
| POST | `/api/remittances` | Create a remittance |
| PATCH | `/api/remittances/:id` | Update a remittance |
| DELETE | `/api/remittances/:id` | Delete a remittance |
| GET | `/api/exchange-rates?from=CAD&to=INR&amount=100` | Get an exchange rate |

Budgets use `currency`, `monthlyLimit`, `month`, and `year`. Remittances use `recipient`, `amount`, `rate`, `date`, and `purpose`.

## Test

Run the API tests from the `api` folder:

```cmd
node --test test\database-api.test.js
```

To try the API with curl in a Bash terminal:

```bash
# Unauthenticated requests return 401
curl -i http://localhost:4000/api/budgets

# Register a client and log in (saves session cookie to jar.txt)
curl -i -X POST http://localhost:4000/api/clients/register -H "Content-Type: application/json" -d '{"name":"Sam Lee","email":"sam@example.com","phone":"+1 647 0100","password":"example-password"}'
curl -i -c jar.txt -X POST http://localhost:4000/api/clients/login -H "Content-Type: application/json" -d '{"email":"sam@example.com","password":"example-password"}'

# Check logged-in client and protected routes with the saved cookie
curl -i -b jar.txt http://localhost:4000/api/clients/me
curl -i -b jar.txt http://localhost:4000/api/budgets
curl -i -b jar.txt http://localhost:4000/api/remittances

# Trying to access another client's record ID while logged in returns 403
curl -i -b jar.txt http://localhost:4000/api/budgets/<OTHER_CLIENT_BUDGET_ID>

# Log out and delete the local cookie jar file
curl -i -b jar.txt -c jar.txt -X POST http://localhost:4000/api/clients/logout
rm -f jar.txt
