# Biogas Monitoring Frontend

React 19 + Vite 6 operator dashboard for the **Real-Time Biogas Quality Monitoring and H₂S Removal** system (AASTU Group 85, IETP4115).

> **Note:** This frontend displays data served by the FastAPI backend (`real`, `simulated`, or `replay` modes) after sign-in and does not connect directly to sensors or hardware.

## Authentication & Roles

- **Shared Login (`/`):** Unauthenticated users see the shared Login screen for both **Admin** and **Viewer** accounts (signing in with email and password).
- **Viewer Registration:** Click **Register as Viewer →** on the login page to self-register a read-only Viewer account (Full Name, Email, Password, Confirm Password).
- **Viewer Experience:** Read-only access to live readings, historical charts, alerts, reports, and authenticated CSV export. Creation forms, backup/restore controls, and rejected-payload diagnostics are hidden and blocked on the backend.
- **Admin Experience:** Full dashboard access, including recording manual readings/feed events, updating process/alarm configuration, and creating/restoring SQLite backups.
- **Logout:** Click **Logout** in the top bar to revoke the session token on the server and return to the login screen.

## Directory Structure

```text
frontend/
├── src/
│   ├── components/    # LoginPage, RegisterPage, KPI cards, charts, alerts, forms, reports
│   ├── utils/         # Timestamp, number, and status formatting helpers
│   ├── api.js         # Authenticated fetch & CSV blob downloader using VITE_API_BASE_URL
│   ├── App.jsx        # Auth session state, 5s polling loop, and role-aware tabs
│   ├── main.jsx
│   └── styles.css
├── index.html
├── vite.config.js     # Dev server (port 3000) and /api proxy -> http://127.0.0.1:8000
├── package.json
├── .env.example
└── .gitignore
```

## Prerequisites

- Node.js (LTS 18+ or 20+ recommended) and `npm`
- Running backend API (locally via Vite proxy, or deployed Render backend URL via `VITE_API_BASE_URL`)

## First-Time Local Setup

From `frontend/`:
```bat
npm install
```
*(On Windows PowerShell if script execution policy blocks `npm.ps1`, use `npm.cmd install`.)*

## Local Development Startup

From `frontend/`:
```bat
npm run dev
```
Open **`http://127.0.0.1:3000/`**. Vite proxies all `/api/*` requests to `http://127.0.0.1:8000` and polls the backend every **5 seconds** without overlapping in-flight requests.

## Production Build

From `frontend/`:
```bat
VITE_API_BASE_URL=https://your-backend-service.onrender.com npm run build
```
*(In PowerShell: `$env:VITE_API_BASE_URL="https://your-backend-service.onrender.com"; npm.cmd run build`.)*

- Production builds **require** `VITE_API_BASE_URL` and refuse to fall back silently to `localhost`.
- Output files are generated in `dist/`.

## Vercel Deployment Configuration

- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `npm install`
- **Environment Variables:**
  - `VITE_API_BASE_URL`: `https://your-backend-service.onrender.com` *(placeholder — replace with your actual Render backend URL, no trailing slash; never put backend API keys or signing secrets in `VITE_*` variables)*
  - `VITE_API_TIMEOUT_MS`: `15000` *(optional)*
- **Important:** Rebuild/redeploy on Vercel after modifying `VITE_*` build-time variables.
