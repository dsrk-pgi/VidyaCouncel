# CounselFlow

ABVMU CNET-2026 compliant MERN counseling platform for **SGPGIMS College of Nursing** with the official 60-seat matrix, 200-question exam structure, institutional pass gates, and admin reporting.

## Stack

- **Backend:** Node.js, Express, Mongoose (MongoDB)
- **Frontend:** React 19, Vite, Tailwind CSS v4 (dark olive `colorTokens` theme)

## Quick Start

```bash
# Install dependencies
npm run install:all

# Copy env and ensure MongoDB is running
copy backend\.env.example backend\.env

# Seed seat matrix (optional — server auto-seeds on first boot)
npm run seed

# Run API + UI
npm run dev
```

- API: http://localhost:5000
- UI: http://localhost:5173

## CNET-2026 Compliance Features

### Task 1 — Schema
- Candidate schema: 200 max questions, 5 subject marks (40 each), tie-breaking matrix array
- `seatmatrices` collection with `remaining_seats` virtual field

### Task 2 — Seat Matrix
- SGPGIMS 60-seat baseline (UR/EWS/OBC/SC/ST × OPEN/PH/EX/FF/NCC)
- Atomic `findOneAndUpdate` allocation gate on Approve

### Task 3 — Validation Pipeline
- Category-based percentile cutoffs (50/45/40)
- 12th PCB + English pass rules
- Age ≥ 17 on 31-Dec-2026
- PwD, OBC/EWS certificate, NCC quota gates

### Task 4 — Admin UI
- Live seat matrix modal with moss green / amber flags
- Audit trace drawer (5-subject marks, percentile gate, quota)
- Mobile candidate registration form
- EOD PDF + Excel export with CNET Percentile, Eligibility, Quota, Matrix Status columns

## Export Paths

Daily summaries are written to `backend/exports/` (configurable via `EXPORT_DIR`).

## Client Compression

Candidate mobile drafts use JSON → UTF-8 → base64 compression in `localStorage` (`frontend/src/utils/compression.js`).
