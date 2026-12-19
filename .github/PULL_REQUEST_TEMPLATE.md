## Summary

<!-- Briefly describe what this PR changes and why. -->

## Affected Areas

- [ ] Backend (`FastAPI` / `PostGIS`)
- [ ] Frontend (`React` / `Leaflet` / `i18n`)
- [ ] Data / Field Survey Seeds (`data/`)
- [ ] Docs / CI (`docs/`, `.github/`)

## Verification Checklist

- [ ] `pytest` passes in `backend/`
- [ ] `npm run build` (`tsc -b && vite build`) passes in `frontend/`
- [ ] `en`, `mr` (मराठी), and `hi` (हिन्दी) strings remain aligned if UI changed
- [ ] No `.env`, credentials, or non-Nagpur test city records committed
