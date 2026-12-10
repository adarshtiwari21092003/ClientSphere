# ClientSphere Architecture

## Overview

ClientSphere is a CRM and sales workflow platform.

## Applications

- `apps/web`: Next.js frontend.
- `apps/api`: Express and TypeScript REST API.
- `apps/api/prisma`: Prisma schema and database migrations.

## Backend

The API provides authentication and CRM operations for:

- Users
- Companies
- Contacts
- Deals
- Tasks

## Database

PostgreSQL is accessed through Prisma ORM.

## Security

- JWT-based authentication
- Password hashing
- Role-based access control
- Record ownership checks
- Request validation

## Local infrastructure

Docker Compose provides an isolated PostgreSQL database and application containers.
