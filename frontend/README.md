# Frontend — Patient Admission Management

React + TypeScript + Vite. Talks to the FastAPI backend in `../backend`.

```bash
npm install
npm run dev        # http://localhost:5173 (proxies /api/v1 to localhost:8000)
npm run build      # production build (also type-checks)
npm run lint
```

Set `VITE_API_URL` (see `.env.example`) only when the backend is deployed to a
different origin than the frontend.

Full project setup, API reference and screenshots: see the repository root README.
