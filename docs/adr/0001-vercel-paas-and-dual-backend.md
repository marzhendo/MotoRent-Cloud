# Vercel PaaS Frontend Hosting with Dual-Ready Backend Routing

**Status:** accepted

MotoRent Cloud originally targeted AWS S3/EC2 deployment, but Tugas 12 mandates free PaaS deployment on **Vercel** (`*.vercel.app`) alongside existing Docker containers that can also run persistently on **Heroku**. We decided to configure Vercel as a **Dual-Ready** target: by default, the root Vercel deployment bundles the Vite React frontend alongside a Python Serverless adapter (`/api/index.py` using `/tmp/store.json` when running serverless) so the public Vercel link works end-to-end out of the box without requiring external services; simultaneously, `VITE_API_BASE_URL` and a `heroku.yml` container manifest allow pointing the Vercel frontend to a persistent Heroku Container backend whenever cross-request state persistence beyond ephemeral serverless `/tmp` is needed.

## Considered Options

- **Vercel Static Frontend Only:** Rejected because without a reachable `/api` backend or fallback, the deployed Vercel site would fail login, filtering, and booking checks during live evaluation.
- **AWS EC2 / S3 Exclusive:** Rejected for Tugas 12 due to the mandatory Vercel PaaS requirement and voucher/budget constraints.

## Consequences

- Vercel serverless invocations reset `/tmp/store.json` back to seed data on cold starts or across isolated lambda containers, making Heroku Container (`heroku.yml`) preferable when persistent stateful sessions across refreshes are tested in production.
- Vehicle images uploaded by admins (`.webp` / `.svg`) are stored directly as validated data payloads inside the vehicle record rather than local container filesystem paths so uploads remain visible across Vercel serverless instances, Heroku dynos, and multi-node Docker containers alike.
