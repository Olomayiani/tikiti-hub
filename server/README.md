# TikitiHub backend

## Requirements

- Node.js 20.19 or newer
- PostgreSQL 14 or newer
- Redis 6 or newer (optional; enables shared caching across backend instances)

## First-time setup

```bash
cd server
npm ci
cp .env.example .env
```

Set `DATABASE_URL` in `.env` to a PostgreSQL database that already exists. Keep a strong, private value for `JWT_SECRET` and `JWT_REFRESH_SECRET`. For local frontend development, use:

```env
FRONTEND_URL=http://localhost:5173
```

Set `REDIS_URL` to your Redis connection string to enable shared caching for public event listings and global admin analytics. If Redis is not configured or temporarily unavailable, the backend continues with a small process-local cache.

Create the database tables:

```bash
npm run prisma:generate
npm run db:push
```

To provision an initial system owner, set deployment-specific values in the server environment and run `npm run prisma:seed`:

```env
INITIAL_TENANT_NAME=Your organization name
INITIAL_TENANT_SLUG=your-organization
INITIAL_ADMIN_EMAIL=admin@your-domain.example
INITIAL_ADMIN_PASSWORD=use-a-unique-strong-password
INITIAL_ADMIN_FIRST_NAME=Your
INITIAL_ADMIN_LAST_NAME=Name
```

The seed command creates no default tenant or public demo credentials.

## System owner dashboard access

The seed command creates the first system owner with the `SUPER_ADMIN` role. Once the frontend is running, visit `http://localhost:5173/admin`; in production, visit `https://<your-frontend-domain>/admin`. Sign in with:

- **Name:** the `INITIAL_TENANT_NAME` value used when seeding
- **Email:** the `INITIAL_ADMIN_EMAIL` value used when seeding
- **Password:** the `INITIAL_ADMIN_PASSWORD` value used when seeding

The owner dashboard is separate from the organizer portal at `/organizers`. No default credentials are provided. For a live deployment, remove the `INITIAL_*` bootstrap variables from the host after seeding.

## Production deployment

Deploy `server` as the API service, using Node.js 20.19 or newer and a managed PostgreSQL database. Configure environment variables in the hosting provider rather than deploying `.env`; keep `NODE_ENV=production`, `DATABASE_URL`, both JWT secrets, `FRONTEND_URL`, and a provider-supplied `PORT` set appropriately. Keep the existing `.env.example` placeholders unchanged.

Install dependencies and generate the Prisma client during the build. For a brand-new, empty database, initialize its schema once:

```bash
npm ci --include=dev
npm run db:setup
```

Set the `INITIAL_*` values in the hosting environment and run `npm run prisma:seed` once to create the first administrator. Do not use demo credentials or run the seed without setting those values; remove the bootstrap variables from the host after seeding. Start the API with `npm start`; configure the platform health check to request `/health`. In production, logs go to stdout/stderr for the hosting platform to collect; local file logs are development-only.

Do not run the initial schema setup against an existing production database without reviewing the schema changes and taking a backup.

## Payments

The public checkout supports M-Pesa STK Push, manually confirmed M-Pesa Paybill, and Pesapal-hosted card checkout. Configure provider credentials in the server environment; never put secrets in frontend variables.

- Set all `MPESA_*` Daraja values and expose the callback URL for STK Push.
- Set `MPESA_PAYBILL_NUMBER` to the live Paybill used for manual transfers. Organizers confirm receipt in the payment history before tickets are issued.
- Set `PESAPAL_CONSUMER_KEY`, `PESAPAL_CONSUMER_SECRET`, and `PESAPAL_ENVIRONMENT`. Register `https://<api-host>/api/v1/payments/card/ipn` as a GET IPN with Pesapal and set the returned identifier as `PESAPAL_IPN_ID`.
- Set `FRONTEND_URL` to the deployed frontend origin so card customers return to `/payment-return`.

Provider accounts, credentials, callbacks, and live-mode approval are required before these payment methods can accept production transactions.

## Run the API

```bash
npm run dev
```

The API runs at `http://localhost:5000`. Check it with:

```bash
curl http://localhost:5000/health
```

The customer event feed is available at `GET /api/v1/events/public`. Organizer event creation uses the authenticated `POST /api/v1/events` endpoint. When running the frontend with Vite, API requests go through its local proxy to `http://127.0.0.1:5000`; no frontend `VITE_API_URL` is needed for local development.

The public event list is cached for 45 seconds in Redis when configured, with a process-local fallback. Event mutations invalidate the public list cache. Public listing requests should use stable query parameters and must not add timestamps or other cache-busting values.

## Useful commands

```bash
npm run db:push          # sync the Prisma schema during local development
npm run prisma:migrate   # local development only; do not run migrate dev in production
npm run prisma:studio    # inspect records in Prisma Studio
npm run start             # run the API without nodemon
```
