# Kokane Practice OS (Fullstack)

This repository contains both the frontend Practice OS web application and the Python FastAPI backend.

## Project Structure

```
kokane-practice-os-fullstack/
├── frontend/             # Clean React 19 SPA (Vite + React 19 + TypeScript + Tailwind)
│   ├── src/              # App.tsx, main.tsx, PracticeApp.tsx, AuthScreen.tsx, api.ts
│   ├── index.html        # Single-page application entrypoint
│   ├── package.json      # Dependencies and scripts (vite, react, tailwind)
│   └── vite.config.ts    # Vite configuration
├── backend/              # Practice API (FastAPI + SQLAlchemy + SQLite/PostgreSQL)
│   ├── app/              # FastAPI application routers, models, schemas, services
│   ├── tests/            # Pytest test suite
│   ├── schema.sql        # Database schema
│   └── pyproject.toml    # Python dependencies and metadata
└── docker-compose.yml    # Optional PostgreSQL container for production/docker setups
```

## Running the Application

### 1. Backend (FastAPI API on port 8000)

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --host 127.0.0.1 --port 8000
```
- API Docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- Health check: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

### 2. Frontend (Practice OS on port 4321)

```bash
cd frontend
npm run dev -- --host 127.0.0.1 --port 4321
```
- Practice OS App: [http://127.0.0.1:4321/](http://127.0.0.1:4321/) (auto-redirects to `/app/`)
- Sign in / Register: [http://127.0.0.1:4321/app/login/](http://127.0.0.1:4321/app/login/)

## Configure firm information

Edit `src/config/site.ts` before launch:

- Office phone, email and full address
- Working hours
- Bar Council enrolment number and date
- Qualifications and association membership
- Confirmed professional structure and service list

Do not publish placeholder or unverified details. The current copy is deliberately conservative and should be reviewed and approved by the advocate before public release.

Optional public build variables are documented in `.env.example`. These values are public website content and must never contain secrets.

## Routes

- `/en/` and `/mr/`
- `/en/about/` and `/mr/about/`
- `/en/advocate-mangesh-kokane/` and Marathi equivalent
- `/en/legal-consultancy/` and Marathi equivalent
- `/en/documentation/` and Marathi equivalent
- `/en/contact/` and Marathi equivalent
- `/en/appointment/` and Marathi equivalent
- Disclaimer, privacy policy and terms in both languages

## AWS deployment

1. Create a private S3 bucket for the static site.
2. Create a CloudFront distribution with Origin Access Control (OAC) for that bucket.
3. Attach an ACM certificate created in `us-east-1` to CloudFront.
4. Configure the domain and DNS records.
5. Create an IAM role trusted by GitHub Actions OIDC with least-privilege access to the target bucket and CloudFront invalidation.
6. Add these GitHub repository secrets:
   - `AWS_DEPLOY_ROLE_ARN`
   - `AWS_S3_BUCKET`
   - `AWS_CLOUDFRONT_DISTRIBUTION_ID`
7. Ensure the workflow role can run `s3:ListBucket`, `s3:PutObject`, `s3:DeleteObject` on the target bucket and `cloudfront:CreateInvalidation` on the distribution.
8. Push to `main`.

The deployment workflow uses OIDC; do not store long-lived AWS access keys in GitHub secrets.

## Important launch checks

- Verify advocate enrolment and all professional details against original records.
- Verify the actual office address, phone, email and hours.
- Confirm every service description with the practice.
- Have the advocate review the site under applicable Bar Council of India and State Bar Council professional-conduct requirements before publication.
- The public website remains static; the private workspace now has a separate PostgreSQL-backed API for authentication, clients, matters, proceedings, tasks, calendar links, documents, discussions, reminders, dependencies, and audit logs.
- Update the privacy policy if any third-party services, analytics, forms or data collection are enabled.
- Add a real approved advocate/office photograph only after obtaining it.
- Review Marathi translation for legal accuracy before launch.

## Validation status

The Astro app passes `npm run check` and `npm run build`. The backend has passed Python import/OpenAPI/health smoke checks and its contract tests; run it against PostgreSQL before deployment.
