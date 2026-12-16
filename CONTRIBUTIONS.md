# Contributions

## M1

* **Amrit Tiwana:** Researched the External API and wrote the Endpoint List table.
* **Sitakant Sarangi:** Wrote the Problem & Users, Features, and Data Model sections.
* **Bhupinder Singh:** Set up the GitHub repo, created the wireframes, and is assembling the final proposal.

## M2

* **Amrit Tiwana:** Project setup (Node 24, ES modules, src structure), error handling middleware (404 handler + error handler), and external API endpoint (Frankfurter currency API with timeout, caching, and custom response shape).
* **Sitakant Sarangi:**M1 fixes, worked on CRUD flow and Validation.
* **Bhupinder Singh:** Worked on the Budget backend by adding sample data, validation, and all CRUD operations (GET, POST, PUT, PATCH, DELETE). Helped organize the Express routes in api/server.js, tested the API endpoints, and updated the README documentation for Milestone 2.


## M3
* **Amrit Tiwana:** Built Remittances List, Detail, Not Found, and Create pages. Fixed API rewrites in `next.config.mjs`. Handled form validation and API error states.
* **Sitakant Sarangi:** Build page.js and listing with loading.js.Validating ID's with not-found.js.
* **Bhupinder Singh:** Build NotificationContext.js, new/page.js, dynamic edit budget page ([id]/edit/page.js) with API integration and error handling.




## M4
* **Sitakant Sarangi:** Installed MongoDB and added remittances.js and database-api.test.js. Updated validate.js and README file.

* **Amrit Tiwana (M4):** Upgraded Remittances list page with URL-synced filtering, sorting, and pagination. Fixed Create form to properly display backend Zod 400 validation errors.
* **Bhupinder Singh:** Updated `web/app/budgets/page.js`, `web/app/budgets/new/page.js`, and `web/app/budgets/[id]/edit/page.js` so filters, sorting, and pagination stay synced in the URL, and displayed backend 400 field-level validation errors on the budget forms.

## M5
* **Sitakant Sarangi:** Worked on Client Registration, Login and Logout, Protected Routes and Ownership.
* **Bhupinder Singh:** Added `helmet` and rate limiting in `api/src/app.js`, updated `api/.env.example` and `web/.env.example`, and updated `api/README.md` with env details, rate-limit notes, and `jar.txt` `curl` steps.
* **Amrit Tiwana:** Swapped hashing to bcryptjs, added SESSION_SECRET startup guard, fixed update/delete to return 403 for non-owners, and added conditional Edit/Delete buttons to the remittances list.

## M6

* **Sitakant Sarangi:** Worked on MongoDB Atlas cluster, and render
* **Bhupinder Singh:** Deployed and verified the app on Vercel and Render, fixed `/budgets` header spacing and logout, and tested CRUD and URL filters.
* **Amrit Tiwana:** Built the Dark Mode toggle (Beyond-the-checklist feature), diagnosed and fixed deployment bugs (Vercel env vars, missing home link, stray "8", button overlap), fixed the API hiding `clientId` so Edit/Delete buttons appear, and built the missing Remittance Edit page.

