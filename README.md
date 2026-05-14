Urban Waste Intelligence
=======================

Architecture scaffolding for a production-grade full-stack system.

Overview
- Frontend: React + Vite + Tailwind
- Backend: FastAPI (modular, versioned routers)
- Database: PostgreSQL (managed in Docker Compose)
- AI Service: separate Python ML microservice (FastAPI)
- Hardware: `hardware/esp32` firmware and docs

Contents
- `frontend/` — React app scaffold
- `backend/` — FastAPI app scaffold
- `ml_service/` — ML microservice scaffold
- `infra/` — deployment helpers (nginx, docker)
- `hardware/` — ESP32 firmware and schematics

Quick start (development using Docker):

```bash
# copy .env.example to .env and edit values
docker compose up --build
```

See each service README for service-specific commands.
