# TikitiHub

TikitiHub is a ticketing platform with a public event catalogue, organizer portal, system-owner dashboard, and ticket checkout supporting M-Pesa STK Push, manually confirmed M-Pesa Paybill, and Pesapal-hosted card payments.

## Run locally

Use Node.js 20.19 or newer and PostgreSQL 14 or newer. Start PostgreSQL first. On first setup, configure `server/.env` from `server/.env.example`, set `DATABASE_URL` to your local database, and follow the database setup instructions in [`server/README.md`](server/README.md).

Then run the API and frontend in separate terminals from the repository root:

```bash
npm run dev:api
```

```bash
npm run dev
```

Open `http://localhost:5173/organizers`. The frontend sends `/api/v1` requests through Vite's proxy to the API on port `5000`; no frontend `.env` or deployed API URL is needed locally. Confirm the API is running at `http://localhost:5000/health` if the portal reports it cannot connect. To create an initial system owner, configure the `INITIAL_*` environment values and run the seed command described in [`server/README.md`](server/README.md).

## System owner dashboard

After creating the initial owner with `npm run prisma:seed`, open `http://localhost:5173/admin` locally or `https://<your-frontend-domain>/admin` in production. Sign in with the tenant name, email, and password used for `INITIAL_TENANT_NAME`, `INITIAL_ADMIN_EMAIL`, and `INITIAL_ADMIN_PASSWORD`. The seed assigns the `SUPER_ADMIN` role; the dashboard is restricted to that role. No built-in or demo owner account exists. See [`server/README.md`](server/README.md) for the initial owner setup and production steps.

## Public events and caching

The public event feed uses a stable request URL and the backend's Redis cache (45-second TTL when Redis is configured, with a process-local fallback). Event changes invalidate the public-event cache. The frontend does not add a per-request refresh timestamp, so repeated requests can use cached results instead of forcing database queries.

## Deploying the frontend

This repository builds the frontend into the root `dist/` directory. Configure the frontend hosting service to build from the repository root with:

- Build command: `npm run build`
- Publish/output directory: `dist`
- Node.js: `20.19` or newer

Set `VITE_API_URL` in the frontend host's build environment to the complete deployed API URL, including `/api/v1`, for example:

```env
VITE_API_URL=https://your-api-domain.example.com/api/v1
```

Do not set it to `localhost` on a public deployment. Vite embeds this value into the JavaScript at build time, so changing the variable requires a fresh production build and redeploy. If the frontend and API share one origin and `/api` is reverse-proxied to the backend, `VITE_API_URL` can be omitted; production requests then use `/api/v1` on that origin.

Set backend `FRONTEND_URL` to the exact deployed frontend origin (scheme and host, without a path), for example:

```env
FRONTEND_URL=https://your-frontend-domain.example.com
```

## Organizer portal

Organizer sign-in uses the organization's name or slug, plus email and password. The system owner uses the separate `/admin` dashboard described above. See [`server/README.md`](server/README.md) for account provisioning and payment provider configuration.

For local frontend development, `VITE_API_URL` is optional: Vite proxies `/api` and `/health` to `http://localhost:5000`.


// the frontend of the website folder is in frontend folder while the backend is in server for the system