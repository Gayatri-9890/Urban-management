# Backend (FastAPI)

Structure:

- `app/main.py` — application factory
- `app/api/v1/` — versioned routers
- `app/core/` — configuration
- `app/db/` — database engine/session, models live here

Run (local):

```bash
python -m venv .venv
source .venv/Scripts/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Docker: built by root `docker-compose.yml`.

Auth endpoints (scaffold):

- `POST /api/v1/auth/register` — register new user (email, password, full_name, role)
 - `POST /api/v1/auth/register` — register new user. Accepts: `email`, `password`, `name`, `phone`, `role`, `worker_id`, `assigned_zone`, `compliance_score`, `total_collections`, `salary_bonus`
- `POST /api/v1/auth/login` — login (returns access_token and refresh_token)
- `POST /api/v1/auth/refresh` — exchange refresh token for new tokens
- `GET /api/v1/auth/me` — get current user (requires token)

Notes:
- Refresh tokens are stored on the `users.refresh_token` column in this scaffold. For production, store refresh tokens securely and support revocation and rotation.
- Set `SECRET_KEY`, `ACCESS_TOKEN_EXPIRE_MINUTES`, and `REFRESH_TOKEN_EXPIRE_DAYS` in env.
