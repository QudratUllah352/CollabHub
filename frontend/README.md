# CollabHub frontend

Install the dependencies with `npm ci` in both `backend` and `frontend` using Node.js 24. Run `npm run dev` in each of those folders in separate terminals. Open http://localhost:5173.

## Authentication

Vite proxies `/api` to Express on port 5000. Use the same browser hostname throughout the flow. Express sets an HTTP-only session cookie. Each protected page checks `GET /api/auth/me` before rendering. Dashboard identity and logout use this session. The marketplace pages use TanStack Query for API reads and cache updates. The cache is scoped to the current page and cleared on navigation. Vite proxies /socket.io for live messages, presence, and typing. See [backend setup and API contracts](../backend/API.md).

Configure the backend with `backend/.env.example` as a guide. Set `CLIENT_URL` to the public frontend origin without a trailing slash. A MongoDB URI without a database name uses `collabhub`. Without SMTP in development, the backend prints verification and reset links in its terminal. Treat them as private. Verification links expire in 24 hours and reset links in one hour.

For deployment, forward `/api` to Express on the same origin or set `VITE_API_URL` to the HTTPS API base including `/api` before building. Keep database, SMTP and JWT credentials exclusively on the backend.

## Layout and checks

The single HTML entry loads `src/main.jsx`. Page titles and lazy-loaded components are registered in `src/routes.js`. The API client and form handlers live in `src/auth`. Static assets live in `public`.

- `npm test` builds the frontend and smoke-tests all pages with simulated sessions.
- `npm run test:auth` builds both projects and exercises the forms through Vite and Express and the marketplace workflow through withdrawal with a disposable MongoDB replica set and no outgoing email. The first run downloads a local MongoDB binary.
- `npm run build` generates static HTML aliases in `dist` for direct links. Use `npm run preview` to inspect the build.
