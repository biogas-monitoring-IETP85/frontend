# Biogas Monitoring Frontend

React 19 + Vite 6 operator dashboard for the **Real-Time Biogas Quality Monitoring and H₂S Removal** system (AASTU Group 85, IETP4115).

> **Note:** This frontend displays data served by the FastAPI backend (`real`, `simulated`, or `replay` modes) and does not connect directly to sensors or hardware. Current verification uses simulator/replay and backend API responses while real ESP32 hardware integration is pending.

## Directory Structure

```text
frontend/
├── src/
│   ├── components/    # KPI cards, gap-aware time-series charts, alerts, operator forms, reports
│   ├── utils/         # Timestamp, number, and status formatting helpers
│   ├── api.js         # Fetch wrapper using VITE_API_BASE_URL
│   ├── App.jsx        # Root dashboard state and 5s polling loop
│   ├── main.jsx
│   └── styles.css
├── index.html
├── vite.config.js     # Dev server (port 3000) and /api proxy -> http://127.0.0.1:8000
├── package.json
├── .env.example
└── .gitignore
```

## Prerequisites

- Node.js (LTS recommended) and `npm`
- Running backend API (default `http://127.0.0.1:8000`) for live data, alerts, operator logs, and CSV export

## First-Time Setup

From `frontend/`:
```bat
npm install
```
On Windows PowerShell if script execution policy blocks `npm.ps1`, use `npm.cmd`:
```bat
npm.cmd install
```

## Development Server

From `frontend/`:
```bat
npm run dev
```
Open **`http://127.0.0.1:3000/`**.

- Vite serves on port `3000` (`host: 0.0.0.0`) and proxies all `/api/*` requests to `http://127.0.0.1:8000`.
- The dashboard polls the backend every **5 seconds** (`dashboard_refresh_s: 5`).

## Production Build

From `frontend/`:
```bat
npm run build
```
This outputs static assets to `frontend/dist/`.

### Local Integrated Serving with Backend
When `backend/` and `frontend/` sit side-by-side (`../frontend/dist` relative to `backend/`), running `python main.py` in `backend/` automatically serves `frontend/dist/` on **`http://127.0.0.1:8000/`**.

### Standalone Frontend Deployment
If deploying `frontend/dist/` separately (e.g., Nginx, Netlify, Vercel, Cloudflare Pages):
1. Copy `.env.example` to `.env` inside `frontend/`.
2. Set `VITE_API_BASE_URL=https://your-backend-host` (client-safe public API origin only; never place backend API keys in frontend env vars).
3. Run `npm run build` and ensure the backend `BIOGAS_CORS_ORIGINS` includes the deployed frontend origin.
