# Contributing to SideLane Nagpur

Thank you for helping improve civic side-lane parking and curb management in Nagpur.

## Development Workflow

1. **Fork & Branch:** Create a feature branch from `main` (`git checkout -b feat/short-description`).
2. **Backend Setup (`FastAPI` + `Python 3.12`):**
   ```bash
   cd backend
   python -m venv .venv
   pip install -r requirements.txt
   pytest -v
   ```
3. **Frontend Setup (`React 18` + `Vite` + `TypeScript`):**
   ```bash
   cd frontend
   npm ci
   npm run build
   ```
4. **Data & Verification Rules:**
   - Never mix non-Nagpur test city records into `data/seeds_v2/`.
   - Never mark a candidate lane as `Field_Verified` without entrance/side-view/lighting evidence and Nagpur bounding-box validation.
   - Preserve existing `en`, `mr` (मराठी), and `hi` (हिन्दी) translations when adding UI strings in `frontend/src/lib/i18n.ts`.
5. **Pull Requests:** Ensure `pytest -v` and `npm run build` pass before opening a PR.
