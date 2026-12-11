# Student Result Management System

A full stack academic results portal built with React, Express, and MySQL. It supports student course registration and results, teacher mark entry, and administrator course and user management.

## Features

- Role-based student, teacher, and administrator workflows with access checks in the API.
- Semester course registration controlled by administrator-set time windows.
- Validated mark entry, configurable grade calculation, GPA and cumulative CGPA views.
- Course assignment, user management, and printable course and semester tabulation sheets.
- Responsive interface with local illustration assets and no required third-party image requests.

## Requirements

- Node.js 20 or newer
- MySQL 8 or a compatible MySQL server
- A dedicated database and restricted database user for the application

## Local setup

1. Create the schema: `mysql -u root -p < backend/schema.sql`.
2. Copy `backend/.env.example` to `backend/.env`; set the database connection and a random `JWT_SECRET` of at least 32 characters. Keep `.env` private.
3. Install and start the API:

   ```sh
   cd backend
   npm ci
   npm run dev
   ```

4. In another terminal, install and start the frontend:

   ```sh
   cd frontend
   npm ci
   npm run dev
   ```

5. Open <http://localhost:5173>. The Vite development server forwards `/api` requests to the backend on port 5000.

The app does not create public demo accounts automatically. For a disposable local database only, set `ENABLE_DEMO_SEED=true` and `DEMO_PASSWORD` (at least 12 characters) in the backend environment, then run `npm run seed`. Never enable demo seeding in production. The seed creates `admin`, `teacher1`, and `student1` with the configured local demo password.

## Tests and build

```sh
cd backend && npm test
cd ../frontend && npm run build
```

## Production deployment

- Serve the frontend and API over HTTPS. Prefer a same-origin reverse proxy that routes `/api` to the backend. If hosting them separately, set `VITE_API_BASE_URL` at frontend build time and set `FRONTEND_ORIGIN` to the exact frontend origin in the API environment. Multiple exact origins can be comma-separated.
- Set `NODE_ENV=production`, `PORT`, `FRONTEND_ORIGIN`, and a cryptographically random `JWT_SECRET` of at least 32 characters. The API refuses to start in production without the origin and strong secret. Do not commit `.env` or expose secrets in build variables.
- Configure `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` for a production database user with only the permissions the app needs. Production database connections require TLS certificate validation. Restrict database network access to the API host and schedule encrypted backups.
- Build the frontend with `npm ci && npm run build`; serve `frontend/dist` from a static host or reverse proxy. Run the backend with `npm ci && npm start` under a process manager or container platform with health monitoring and log retention.
- Login attempts are throttled per API process and IP. For deployments with multiple instances, use a shared rate-limit store or edge protection. Apply platform-level request limits and security monitoring as well.
- Auth tokens are currently stored in browser local storage. For higher assurance deployments, use a same-site, HttpOnly secure cookie session and a CSRF protection strategy.

## Data and grading

Marks use attendance (10), class evaluation (10), two tests averaged together (20), and final exam (60). The default grade scale is in `backend/src/utils/grade.js`; confirm it matches the institution before using real records. GPA and CGPA are credit-weighted and use courses with published final marks.

## Project structure

```text
backend/   Express API, MySQL schema, route handlers, grade rules, tests
frontend/  React and Vite application
```
