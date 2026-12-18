# Remittance Tracker

**Group 5**

Remittance Tracker helps international students in Canada track money sent home, estimate the amount received in INR using live exchange rates, and manage monthly budgets.

## Screenshots

![Home Page](docs/screenshots/home.png)
![Remittances Page](docs/screenshots/remittances.png)
![Dark Mode](docs/screenshots/darkmode.png)

## MVP Features

1. Add a remittance with the recipient, amount sent, exchange rate, date, and purpose.
2. View a list of saved remittances.
3. Edit an existing remittance.
4. Delete/cancel a remittance.
5. Estimate the amount received in INR and display the total sent and received.
6. Save remittance records in MongoDB so they persist across sessions and devices.
7. Update and store the sender's profile details.
8. Filter, sort, and page remittances (the view is kept in the URL, so a reload preserves it).

## Live Links

- **Web App (Vercel):** https://cpan212-project-group-5.vercel.app
- **API (Render):** https://cpan212-project-group-5.onrender.com

## Team & Contributions

- **Amrit Tiwana** — [@Amrit07x](https://github.com/Amrit07x) — Remittances pages, filter/sort/paging, auth fixes, Dark Mode, Edit page.
- **Bhupinder Singh** — [@bhupinders6](https://github.com/bhupinders6) — Budgets backend + pages, deployment (Vercel/Render), UI polish.
- **Sitakant Sarangi** — [@Sitakant-Sarangi](https://github.com/Sitakant-Sarangi) — MongoDB + Atlas, CRUD validation, registration/login/ownership.

Full per-milestone breakdown in [CONTRIBUTIONS.md](./CONTRIBUTIONS.md).

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React
- **Backend:** Node.js 24, Express 5
- **Database:** MongoDB Atlas (Mongoose)
- **External API:** Frankfurter Currency Exchange API

## How to Run Locally

1. Clone the repo.
2. **API:** `cd api`, copy `.env.example` to `.env`, set `MONGODB_URI` and `SESSION_SECRET`, then run `npm install`, `npm run seed` (loads sample data), and `npm run dev`.
3. **Web:** `cd web`, copy `.env.example` to `.env.local`, set `API_URL=http://localhost:4000`, then run `npm install` and `npm run dev`.
4. Open http://localhost:3000.

## Test Account

- **Email:** amrit.test5@gmail.com
- **Password:** RemitTest2026!
- *(This account already owns sample remittances.)*

## Beyond the Checklist

- **Dark Mode** — built by Amrit Tiwana. A global theme toggle that persists across sessions using React Context + localStorage. Shown working in the video.

## Video Presentation

https://youtu.be/eADZLJQofuo

## AI Use

An AI coding assistant was used to help connect the budgets page to the budget API and fix related API validation and CRUD issues. The assistant also helped check the changes with linting, a build, and API tests. AI was not used to create the entire project; team members' contributions are listed in [CONTRIBUTIONS.md](./CONTRIBUTIONS.md). Any additional AI use by team members should also be disclosed here.

## Known Problems

- The Render free API sleeps when idle; the first request after a pause can take up to ~2 minutes to wake.
- MongoDB Atlas network access is set to `0.0.0.0/0` for simplicity; the database is still protected by a dedicated Atlas user + password and the app's session/ownership checks.