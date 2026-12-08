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

You can also set `PORT`. The API does not automatically load `.env` files; see `.env.example` for supported settings. Keep database credentials private.

Optional: run `npm run seed` to add sample records without overwriting existing ones. Sample records have no client owner and are hidden from protected routes. Old in-memory or browser records are not imported.

## Login and protection

- Register with a name, unique email, phone number, and password of 8 to 128 characters.
- Log in to receive a seven-day session cookie. Log out to end the session.
- Budgets and remittances require login and are only available to their owner. The API assigns the owner automatically.
- Older records without an owner stay in MongoDB but remain hidden. Clients registered without a password cannot log in until password setup is added.
- Production requires HTTPS. Login has no rate limiting yet; do not expose it publicly until brute-force protection is added.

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
# Register, then log in and save the session cookie
curl -X POST http://localhost:4000/api/clients/register -H "Content-Type: application/json" -d '{"name":"Sam Lee","email":"sam@example.com","phone":"+1 647 0100","password":"example-password"}'
curl -c cookies.txt -X POST http://localhost:4000/api/clients/login -H "Content-Type: application/json" -d '{"email":"sam@example.com","password":"example-password"}'

# Use the cookie for protected endpoints
curl -b cookies.txt http://localhost:4000/api/budgets
curl -b cookies.txt http://localhost:4000/api/remittances

# Log out
curl -b cookies.txt -c cookies.txt -X POST http://localhost:4000/api/clients/logout
```

Requests to protected endpoints without a valid session return `401`.
