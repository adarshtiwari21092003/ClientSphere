# ClientSphere

Enterprise CRM, Sales Pipeline and Workflow Automation Platform.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend | Express, Node.js, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT |
| Styling | Tailwind CSS |
| Visualization | Recharts |
| Infrastructure | Docker Compose |

## Features

- User authentication
- Role-based access control
- Company management
- Contact management
- Sales deal pipeline
- Task management
- Record ownership protection
- Dashboard interface

## Project Structure

```text
ClientSphere/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   ├── src/
│   │   └── Dockerfile
│   └── web/
│       ├── app/
│       ├── lib/
│       └── Dockerfile
├── docs/
│   ├── architecture.md
│   ├── setup.md
│   └── api.md
├── docker-compose.yml
├── package.json
├── .env.example
└── README.md
```

## Local Development

See [docs/setup.md](docs/setup.md).

## Architecture

See [docs/architecture.md](docs/architecture.md).

## API Reference

See [docs/api.md](docs/api.md).

## Security

Environment secrets must remain outside Git. Authentication, authorization, and record ownership are enforced by the API.
