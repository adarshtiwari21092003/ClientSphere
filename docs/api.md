# ClientSphere API

Base URL: `/api/v1`

## Authentication

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`

## CRM resources

- `/companies`
- `/contacts`
- `/deals`
- `/tasks`

The API uses JWT authentication. Protected routes require a valid bearer token.

Role-based permissions and record ownership checks are enforced by the API.

For exact request and response fields, refer to the route implementations and validation schemas in `apps/api/src`.
