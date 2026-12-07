# Prewise Flow — Request Management & Approval Workflow System

A full-stack request lifecycle management and approval workflow application built with **Next.js (App Router)**, **TypeScript (strict mode)**, **Zod**, and **Tailwind CSS**.

The system enforces strict **role-based access control (RBAC)** and a **centralized state-machine workflow** on the backend so unauthorized actions and invalid status transitions are blocked regardless of client behavior.

---

## Table of Contents

- [Core Features](#core-features)
- [Workflow & Role Permissions](#workflow--role-permissions)
- [Architecture & Folder Structure](#architecture--folder-structure)
- [Getting Started](#getting-started)
- [Running Tests & Quality Checks](#running-tests--quality-checks)
- [API Documentation](#api-documentation)
- [Assumptions & Design Decisions](#assumptions--design-decisions)
- [Deploying to Vercel](#deploying-to-vercel)

---

## Core Features

- **Two Demo Roles with Instant Switching:**
  - **Creator (`creator-1` / Alex Rivera):** Create draft requests, edit drafts before submission, submit drafts for review, and cancel unapproved requests (`Draft` or `Submitted`).
  - **Reviewer (`reviewer-1` / Morgan Chen):** View submitted and finalized requests, and approve or reject `Submitted` requests with optional decision notes.
- **Backend-Enforced Workflow Engine:** Centralized `validateStatusTransition` function validates both role authorization and valid state transitions on every API request.
- **Zod Payload & Header Validation:** All incoming JSON bodies, route params, query strings, and actor headers are validated with Zod, returning structured field-level error payloads.
- **Audit History Timeline:** Every request records chronological status transitions (`fromStatus → toStatus`), acting user ID, role, timestamp, and optional notes.
- **Modern SaaS Dashboard UI:** Role-specific workspace banner, interactive KPI metric cards, status filters, search, master-detail view, loading skeletons, empty states, confirmation modals, and toast notifications.

---

## Workflow & Role Permissions

A request follows this exact state machine:

```text
Draft ──(Creator: Submit)──▶ Submitted ──(Reviewer: Approve)──▶ Approved (terminal)
  │                              │
  │                              ├──(Reviewer: Reject)───▶ Rejected (terminal)
  │                              │
  └──(Creator: Cancel)───────────┴──(Creator: Cancel)────▶ Cancelled (terminal)
```

| Current Status | Target Status | Allowed Role | HTTP Outcome if Violated |
| --- | --- | --- | --- |
| `Draft` | `Submitted` | `Creator` | `403 Forbidden` (wrong role) / `409 Conflict` (wrong status) |
| `Draft` | `Cancelled` | `Creator` | `403 Forbidden` (wrong role) |
| `Submitted` | `Approved` | `Reviewer` | `403 Forbidden` (wrong role) / `409 Conflict` (wrong status) |
| `Submitted` | `Rejected` | `Reviewer` | `403 Forbidden` (wrong role) / `409 Conflict` (wrong status) |
| `Submitted` | `Cancelled` | `Creator` | `403 Forbidden` (wrong role) |
| `Approved` | `Cancelled` | *None* | `409 Conflict` (`Approved requests cannot be cancelled.`) |
| `Rejected` / `Cancelled` | *Any* | *None* | `409 Conflict` (terminal state) |

---

## Architecture & Folder Structure

Frontend and backend modules are cleanly separated into dedicated top-level `frontend/` and `backend/` directories, while Next.js App Router (`app/`) provides thin page and API route entrypoints that delegate directly to them:

```text
prewise-request-management/
├── app/                              # Next.js App Router entrypoints (thin wiring only)
│   ├── api/
│   │   ├── health/route.ts           # GET /api/health
│   │   ├── users/route.ts            # GET /api/users
│   │   └── requests/
│   │       ├── route.ts              # GET, POST /api/requests
│   │       └── [id]/
│   │           ├── route.ts          # GET, PATCH /api/requests/:id
│   │           ├── submit/route.ts   # POST /api/requests/:id/submit
│   │           ├── approve/route.ts  # POST /api/requests/:id/approve
│   │           ├── reject/route.ts   # POST /api/requests/:id/reject
│   │           ├── cancel/route.ts   # POST /api/requests/:id/cancel
│   │           └── transition/route.ts # POST /api/requests/:id/transition
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                      # Renders RequestDashboard from @/frontend
├── backend/                          # All backend logic, validation, & persistence
│   ├── controllers/
│   │   └── requestController.ts      # HTTP parsing, header extraction, error serialization
│   ├── domain/
│   │   ├── types.ts                  # Core entities (User, RequestItem, Role, RequestStatus)
│   │   └── workflow.ts               # Centralized validateStatusTransition & state rules
│   ├── errors/
│   │   └── httpErrors.ts             # Structured AppError & HTTP status mapping
│   ├── repositories/
│   │   └── requestRepository.ts      # Seeded in-memory store (globalThis singleton)
│   ├── services/
│   │   └── requestService.ts         # Business logic & role-scoped queries
│   └── validation/
│       └── requestSchemas.ts         # Zod schemas for headers, queries, and payloads
├── frontend/                         # All UI components, client API, & presentation types
│   ├── components/
│   │   ├── ActionConfirmModal.tsx
│   │   ├── RequestDashboard.tsx
│   │   ├── RequestDetailPanel.tsx
│   │   ├── RequestFormModal.tsx
│   │   ├── RoleSwitcher.tsx
│   │   ├── StatsCards.tsx
│   │   ├── StatusBadge.tsx
│   │   └── ToastContainer.tsx
│   ├── lib/
│   │   ├── apiClient.ts              # Typed fetch client sending role headers
│   │   └── workflowDisplay.ts        # Status styling & date formatting helpers
│   └── types/
│       └── request.ts
├── tests/                            # Automated Vitest unit & API integration tests
│   ├── workflow.test.ts
│   └── api.test.ts
├── next.config.ts
├── package.json
├── tsconfig.json
├── vercel.json
└── vitest.config.ts
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20.x` (tested on Node 24)
- **npm** `>= 10.x`

No external database, Docker, or environment variables are required to run locally.

### Installation & Local Run

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build & Start

```bash
npm run build
npm run start
```

---

## Running Tests & Quality Checks

```bash
# TypeScript strict type-checking
npm run typecheck

# Unit & API integration tests (Vitest)
npm test

# ESLint checks
npm run lint

# Full Next.js production build
npm run build
```

---

## API Documentation

### Authentication / Role Headers

State-changing endpoints require actor identification headers:

- `x-user-id`: Non-empty string (e.g., `creator-1`, `reviewer-1`)
- `x-user-role`: `"Creator"` or `"Reviewer"`

`GET /api/requests` and `GET /api/requests/:id` accept these headers optionally: when `x-user-role: Reviewer` is supplied, `Draft` requests are automatically excluded (`GET /api/requests/:id` returns `403` for a `Draft`).

### Endpoints

#### `GET /api/health`
Returns service health status (`200 OK`).

#### `GET /api/users`
Returns the seeded demo users (`Creator` and `Reviewer`).

#### `GET /api/requests`
Lists requests ordered by `updatedAt` descending.
- **Query Params (optional):**
  - `status`: `Draft | Submitted | Approved | Rejected | Cancelled`
  - `search`: Case-insensitive match on `id`, `title`, or `description`
- **Response (`200 OK`):** `{ "requests": [...], "total": 5 }`

#### `POST /api/requests`
Creates a new request in `Draft` status. **Requires `Creator` role.**
- **Body:**
  ```json
  {
    "title": "Enable Edge Rate Limiting",
    "description": "Configure edge WAF rate limiting at 200 req/min per IP."
  }
  ```
- **Response (`201 Created`):** `{ "request": { ... } }`

#### `GET /api/requests/:id`
Fetches a single request by ID (`200 OK`, `404 Not Found`, or `403 Forbidden` if Reviewer requests a `Draft`).

#### `PATCH /api/requests/:id`
Edits `title` and/or `description` while the request is in `Draft` status. **Requires `Creator` role.**

#### Action Endpoints
All action endpoints accept an optional `{ "note": "..." }` JSON body and return `{ "request": { ... } }` (`200 OK`):

- `POST /api/requests/:id/submit` — `Draft → Submitted` (`Creator` only)
- `POST /api/requests/:id/approve` — `Submitted → Approved` (`Reviewer` only)
- `POST /api/requests/:id/reject` — `Submitted → Rejected` (`Reviewer` only)
- `POST /api/requests/:id/cancel` — `Draft | Submitted → Cancelled` (`Creator` only; blocked on `Approved`/`Rejected`/`Cancelled`)
- `POST /api/requests/:id/transition` — Generic transition endpoint accepting `{ "targetStatus": "...", "note": "..." }`

### Structured Error Format

All errors return a consistent JSON structure:

```json
{
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "Approved requests cannot be cancelled.",
    "details": {
      "currentStatus": "Approved",
      "targetStatus": "Cancelled",
      "allowedTransitions": []
    }
  }
}
```

| HTTP Status | Error Code | Meaning |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Invalid/missing body fields, query params, or malformed JSON |
| `401` | `UNAUTHORIZED` | Missing `x-user-id` or `x-user-role` header |
| `403` | `FORBIDDEN` | Acting role is not permitted to perform the requested operation |
| `404` | `NOT_FOUND` | Request ID does not exist |
| `409` | `INVALID_TRANSITION` | Transition violates the workflow state machine |

### Example `curl` Verification

```bash
# 1. Create a Draft as Creator
curl -X POST http://localhost:3000/api/requests \
  -H "Content-Type: application/json" \
  -H "x-user-id: creator-1" \
  -H "x-user-role: Creator" \
  -d '{"title":"Deploy Payment Webhook v2","description":"Roll out signed webhook verification to production cluster."}'

# 2. Submit the Draft as Creator
curl -X POST http://localhost:3000/api/requests/REQ-1006/submit \
  -H "x-user-id: creator-1" \
  -H "x-user-role: Creator"

# 3. Approve as Reviewer
curl -X POST http://localhost:3000/api/requests/REQ-1006/approve \
  -H "Content-Type: application/json" \
  -H "x-user-id: reviewer-1" \
  -H "x-user-role: Reviewer" \
  -d '{"note":"Verified signature verification tests."}'

# 4. Attempt to cancel Approved request (returns 409 Conflict)
curl -X POST http://localhost:3000/api/requests/REQ-1006/cancel \
  -H "x-user-id: creator-1" \
  -H "x-user-role: Creator"
```

---

## Assumptions & Design Decisions

1. **Simulated Demo Authentication via Headers:** Rather than adding full password/OAuth infrastructure (out of scope per PRD), the frontend passes `x-user-id` and `x-user-role` headers on every request, and the backend strictly validates and enforces those headers on every endpoint. Replacing header extraction with JWT/session verification in `requestController.ts` requires no changes to business logic.
2. **Role-Based vs. User-ID Ownership:** Permissions are enforced at the **role** level (`Creator` vs `Reviewer`) matching the PRD's acceptance criteria, while `createdBy`, `reviewedBy`, and full `history` entries still track exact user IDs for auditability.
3. **Terminal States:** `Approved`, `Rejected`, and `Cancelled` are terminal states. Cancelling is permitted from `Draft` and `Submitted` (before approval), and explicitly blocked once `Approved` or `Rejected`.
4. **In-Memory Store with `globalThis` Singleton:** Requests are persisted in an in-memory store attached to `globalThis` so hot module reloading in development preserves state across requests, seeded with 5 representative requests across all 5 statuses.
5. **Dual Organization (`frontend/` + `backend/` + `app/`):** All UI code lives under `frontend/` and all API/business logic lives under `backend/`, wired together via minimal Next.js App Router entrypoints under `app/` so the app runs as a single deployable full-stack Next.js service.

---

## Deploying to Vercel

This project is pre-configured for zero-infrastructure deployment on **Vercel** (`vercel.json` included):

1. Push the repository to a public GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Keep the default **Next.js** framework preset (Build Command: `npm run build`, Install Command: `npm install`).
4. Click **Deploy**.

> **Note on Serverless In-Memory Storage:** Because the PRD specifies in-memory storage without a database, Vercel serverless functions may reset memory on cold starts or scale across isolated instances. For multi-instance production persistence, swap `backend/repositories/requestRepository.ts` with a database adapter (e.g., PostgreSQL/Prisma or Vercel KV) without modifying `workflow.ts` or `requestService.ts`.
