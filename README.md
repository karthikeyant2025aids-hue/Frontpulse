# PulseWorks frontend

React and Vite frontend for PulseWorks AI.

## Run locally

```bash
npm install
copy .env.example .env
npm run dev
```

Set `VITE_API_URL` to the backend origin in `.env`.

## Deploy to Vercel

Import this repository into Vercel and use the repository root as the project root. Add `VITE_API_URL` with the deployed Render API origin. The included `vercel.json` supports client-side routes.
