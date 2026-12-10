# ClientSphere Setup Guide

## Requirements

- Node.js 24+
- npm
- PostgreSQL, or Docker Desktop with Docker Compose

## Local setup

1. Install API dependencies:

   `cd apps/api`

   `npm ci`

2. Configure `apps/api/.env` using `.env.example` as a reference.

3. Ensure PostgreSQL is running and the DATABASE_URL points to your development database.

4. Generate Prisma Client:

   `npx prisma generate`

5. Apply existing migrations:

   `npx prisma migrate deploy`

6. Start the API:

   `npm run dev`

7. In another terminal, install and start the frontend:

   `cd apps/web`

   `npm ci`

   `npm run dev`

## Docker setup

1. Copy `.env.example` to the project root as `.env`.
2. Review the development values.
3. Run `docker compose config --quiet`.
4. After reviewing the configuration, start with `docker compose up --build`.

Docker Compose uses its own database volume and maps PostgreSQL to host port 5436. It does not use your existing PostgreSQL database on port 5435.

## URLs

- Frontend: http://localhost:3000
- API health: http://localhost:4000/health
- API base: http://localhost:4000/api/v1

Never commit `.env` files or production secrets.
