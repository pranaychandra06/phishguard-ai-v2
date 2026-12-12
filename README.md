<div align="center">

# 🛡️ PhishGuard AI 2.0

### Full-Stack Phishing Detection & Threat Intelligence Platform

![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-185%20passed-success)
![Coverage](https://img.shields.io/badge/Backend%20coverage-91%25-success)

**[Live Application](https://phishguard-ai-v2-ten.vercel.app) · [API Documentation](https://phishguard-ai-v2.onrender.com/docs) · [Original V1](https://github.com/pranaychandra06/phishguard-ai)**

</div>

## Overview

PhishGuard AI 2.0 is a full-stack cybersecurity portfolio project that uses machine learning to identify potentially phishing URLs. It combines URL-based feature extraction, risk classification, authenticated dashboards, cloud-backed scan history and downloadable security reports.

Version 2.0 evolves the original Streamlit prototype into a modular React and FastAPI application backed by PostgreSQL.

## Key features

| Feature | Description |
|---|---|
| URL Scanner | Analyze 20 lexical URL features without visiting the target website |
| Risk Classification | Phishing, Suspicious or Likely Safe with a model-derived risk score |
| Security Dashboard | Scan statistics, threat distribution and activity visualization |
| ML Analytics | Compare Random Forest, XGBoost and Logistic Regression |
| Authentication | Account registration, Argon2 password hashing and expiring JWT access tokens |
| Private History | User-scoped PostgreSQL records and optional scan history storage |
| Reports | Download PDF and CSV summaries |
| Account Security | Password changes invalidate previously issued access tokens |
| Threat Intelligence | Optional VirusTotal domain reputation integration with caching and request limits |
| Automated Testing | Unit, API, authentication, database, rate-limit and mocked threat-intelligence tests |

## System architecture

```mermaid
flowchart TD
    U[User] --> F[React + Tailwind CSS / Vercel]
    F -->|HTTPS REST API + JWT| B[FastAPI / Render]
    B --> A[Authentication and Rate Limiting]
    B --> M[URL Feature Extraction]
    M --> R[Random Forest Inference]
    R --> S[Risk Classification]
    B --> D[(Neon PostgreSQL)]
    B --> C[Threat Intelligence Cache]
    C -. Optional API .-> V[VirusTotal]
    S --> F
    F --> P[PDF and CSV Reports]
```

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router, Axios, Recharts, Framer Motion, Lucide |
| Backend | Python, FastAPI, Uvicorn, Pydantic, SQLAlchemy, Psycopg |
| Machine learning | Scikit-learn, XGBoost, Pandas, NumPy, Joblib |
| Security | JWT, Argon2, SlowAPI, explicit CORS allowlist |
| Reporting | jsPDF, jsPDF-AutoTable, CSV |
| Testing | Pytest, pytest-cov, pytest-asyncio, HTTPX |
| Infrastructure | Vercel, Render, Neon, GitHub Actions |

## Machine learning evaluation

The comparison experiment uses 20 URL-derived features and a hostname-grouped 80/20 train/test split to reduce exact-hostname overlap. Phishing is the positive class.

| Model | Accuracy | Precision | Recall | F1 score |
|---|---:|---:|---:|---:|
| Random Forest | 99.59% | 99.85% | 99.20% | 99.53% |
| XGBoost | 99.61% | 99.91% | 99.19% | 99.55% |
| Logistic Regression | 99.38% | 99.92% | 98.65% | 99.28% |

XGBoost achieved the highest F1 score in the comparison experiment. The deployed scanner uses the original Random Forest model; the comparison results are not necessarily its deployed-model metrics.

See [comparison results](backend/models/comparison/model_comparison.json) and [deployed model metrics](backend/models/metrics.json).

These are dataset-specific held-out results, not guarantees of real-world accuracy. Related domains may still occur across partitions. The risk score is not a calibrated probability.

### Risk thresholds

| Risk score | Classification |
|---|---|
| 70–100 | Phishing / High |
| 35 to below 70 | Suspicious / Medium |
| Below 35 | Likely Safe / Low |

## Dataset and attribution

The project uses the [PhiUSIIL Phishing URL Dataset](https://archive.ics.uci.edu/dataset/967/phiusiil+phishing+url+dataset) from the UCI Machine Learning Repository, licensed under CC BY 4.0. The original dataset contains 235,795 records. Training uses URL and label fields with preprocessing and derived lexical features.

Dataset DOI: [10.24432/C5KQ4N](https://doi.org/10.24432/C5KQ4N). Raw dataset files are excluded from the repository.

## Project structure

```text
phishguard-ai-v2/
├── .github/workflows/ci.yml
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── db_models.py
│   ├── security.py
│   ├── schemas.py
│   ├── rate_limiter.py
│   ├── threat_service.py
│   ├── train_models.py
│   ├── init_cloud_db.py
│   ├── models/
│   ├── routers/
│   ├── services/
│   ├── utils/
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   └── services/
│   └── package.json
└── README.md
```

## Local installation

Prerequisites: Git, Python 3.13, Node.js compatible with the project's Vite version, npm and PostgreSQL.

```bash
git clone https://github.com/pranaychandra06/phishguard-ai-v2.git
cd phishguard-ai-v2/backend
python -m venv venv
```

Activate the virtual environment (Windows PowerShell):

```powershell
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Create an empty local PostgreSQL database named `phishguard_db`. Configure `backend/.env` using the example file and your own credentials. For local database configuration, use the DB_* variables and leave DATABASE_URL unset. For a cloud database, use its SSL-enabled DATABASE_URL instead.

```dotenv
DB_HOST=localhost
DB_PORT=5432
DB_NAME=phishguard_db
DB_USER=postgres
DB_PASSWORD=replace_with_your_private_password
JWT_SECRET_KEY=replace_with_a_unique_random_secret
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
VT_MINUTE_LIMIT=3
VT_DAILY_LIMIT=100
```

Generate a private JWT secret with `python -c "import secrets; print(secrets.token_hex(32))"`. Never commit real credentials.

Initialize tables in the intended empty development database:

```bash
python -c "from database import Base, engine; import db_models; Base.metadata.create_all(bind=engine)"
python -m uvicorn main:app --host 127.0.0.1 --port 8001
```

In a separate terminal, from the project root:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
```

Set `frontend/.env` to:

```dotenv
VITE_API_URL=http://127.0.0.1:8001
```

```bash
npm run dev
```

Open `http://localhost:5173`. API documentation is at `http://127.0.0.1:8001/docs`.

## API reference

| Method | Endpoint | Authentication |
|---|---|---|
| GET | `/api/health` | No |
| POST | `/api/auth/register` | No |
| POST | `/api/auth/login` | No |
| GET | `/api/auth/me` | Yes |
| PUT | `/api/auth/change-password` | Yes |
| POST | `/api/scan` | Yes |
| GET | `/api/history` | Yes |
| GET | `/api/history/statistics` | Yes |
| DELETE | `/api/history` | Yes |
| GET | `/api/metrics` | Yes |
| GET | `/api/features` | Yes |
| GET | `/api/model-comparison` | Yes |
| GET | `/api/threat-intel` | Yes |
| GET / PUT | `/api/settings` | Yes |

## Testing and CI

The recorded local backend test run achieved **185 passing tests and 91% statement coverage**. Coverage is for backend code, not frontend or branch coverage.

Create a separate local PostgreSQL database named `phishguard_test_db` and configure local DB_* credentials before running tests. Do not point tests at production. VirusTotal tests use mocked requests.

```bash
cd backend
python -m pytest tests/ -v
python -m pytest tests/ --cov=main --cov=routers --cov=services --cov=utils --cov=security --cov=database --cov=db_models --cov=schemas --cov=rate_limiter --cov=threat_service --cov-report=term-missing --cov-report=html
```

GitHub Actions provides automated CI through `.github/workflows/ci.yml`.

## Deployment

| Component | Platform |
|---|---|
| Frontend | [Vercel](https://phishguard-ai-v2-ten.vercel.app) |
| Backend | [Render](https://phishguard-ai-v2.onrender.com/api/health) |
| Database | Neon PostgreSQL |

The live demo uses free-tier hosting. Initial requests may be delayed while the backend wakes up. The health endpoint confirms API availability, not database connectivity.

## Security and limitations

- Passwords are hashed with Argon2; authenticated routes enforce user-scoped access.
- JWTs expire and password changes revoke earlier tokens.
- Scan history stores domains and analysis results rather than complete submitted URLs.
- Explicit CORS origins and request rate limits are configured.
- Threat intelligence is optional. The public deployment does not currently have a verified active VirusTotal integration; a permitted API plan and private key are required to enable it.
- In-memory rate limits and caching are instance-local and reset on restart.
- URL-only detection cannot inspect page content or guarantee a website is safe. Do not submit confidential URLs or credentials to the demo.
- This is an educational portfolio project, not a production-certified security product.

## Roadmap

- Calibrated risk scores and independent temporal evaluation
- Shared rate-limit and cache storage
- Database migration automation
- Expanded frontend and end-to-end testing
- Additional permitted threat-intelligence sources

## Developer

**Kankala Pranay Chandra**  
B.Tech — Computer Science and Engineering (Cyber Security)  
Institute of Aeronautical Engineering, Hyderabad

[Portfolio](https://pranay-portfolio-beige.vercel.app/) · [GitHub](https://github.com/pranaychandra06) · [LinkedIn](https://www.linkedin.com/in/kankala-pranay-chandra-072110283/)

## License

Source-code licensing is not specified here. See the repository's LICENSE file if one is provided. Dataset and third-party dependencies retain their respective licenses.

---
<div align="center">Built to explore the intersection of cybersecurity, machine learning and full-stack engineering.</div>
