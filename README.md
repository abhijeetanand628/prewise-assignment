# Prewise Flow — Request Management & Approval Workflow System

A full-stack request lifecycle management and approval workflow application built with **Next.js (App Router)**, **TypeScript (strict mode)**, **Zod**, and **Tailwind CSS**.

No database, Docker, or `.env` configuration is required—just install dependencies and run locally on any Windows, macOS, or Linux PC.

---

## Table of Contents

- [Run Locally in 3 Steps (Any PC)](#run-locally-in-3-steps-any-pc)
- [How to Use & Test in the Browser](#how-to-use--test-in-the-browser)
- [Troubleshooting Local Setup](#troubleshooting-local-setup)
- [Available Scripts](#available-scripts)
- [Workflow & Role Permissions](#workflow--role-permissions)
- [Architecture & Folder Structure](#architecture--folder-structure)
- [API Documentation](#api-documentation)
- [Assumptions & Design Decisions](#assumptions--design-decisions)
- [Deploying to Vercel](#deploying-to-vercel)

---

## Run Locally in 3 Steps (Any PC)

### 1. Check Prerequisites

You only need **Node.js (v20 or newer)** and **npm** (included with Node.js).

Verify in your terminal (PowerShell, Command Prompt, Terminal.app, or VS Code integrated terminal):

```bash
node -v
npm -v
```

> **Don't have Node.js installed?** Download the **LTS** installer from [nodejs.org](https://nodejs.org/), install it with default options, and reopen your terminal.

### 2. Open the Project Folder

If you cloned from GitHub:

```bash
git clone <your-repo-url>
cd prewise-request-management
```

Or if you downloaded a ZIP / already have the folder on your PC, open your terminal inside the project root (`prewise-request-management/`—the folder containing `package.json`).

### 3. Install & Start

```bash
npm install
npm run dev
```

Once the terminal prints `Ready in ...` on `http://localhost:3000`, open **[http://localhost:3000](http://localhost:3000)** in any browser.

> **Production Mode (Optional):** To run the optimized production build locally instead of dev mode:
> ```bash
> npm run build
> npm run start
> ```

---

## How to Use & Test in the Browser

The app comes pre-seeded with 5 realistic sample requests across every workflow state (`Draft`, `Submitted`, `Approved`, `Rejected`, `Cancelled`) and two demo accounts in the top navigation bar:

1. **Creator Mode (`Alex Rivera` · `creator-1`)**
   - Click **New Draft Request** to create a request (validates `title` ≥ 3 chars, `description` ≥ 10 chars, defaults to `Draft`).
   - Select any `Draft` request to **Edit Draft**, **Submit for Review** (`Draft → Submitted`), or **Cancel Request** (`Draft → Cancelled`).
   - You can also cancel a `Submitted` request before a Reviewer approves it (`Submitted → Cancelled`).
   - Requests that are `Approved`, `Rejected`, or `Cancelled` are locked and cannot be cancelled.
2. **Reviewer Mode (`Morgan Chen` · `reviewer-1`)**
   - Click **Reviewer** in the top-right role switcher.
   - Notice `Draft` requests are hidden by the backend—Reviewers only see `Submitted` and finalized requests.
   - Select any `Submitted` request and click **Approve Request** or **Reject Request** (with an optional decision note).
3. **Audit History**
   - Click any request row to inspect its **Workflow Progress** stepper and chronological **Audit History** showing every transition, actor ID, role, timestamp, and note.

---

## Troubleshooting Local Setup

| Issue | Fix |
| --- | --- |
| **`Port 3000 is already in use`** | Start on another port: `npx next dev -p 3001` and open `http://localhost:3001`. |
| **Windows PowerShell error: `npm.ps1 cannot be loaded because running scripts is disabled`** | Run commands in **Command Prompt (`cmd`)**, or enable local scripts in PowerShell once with:<br>`Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` |
| **`node` is not recognized / version below v20** | Install Node.js v20+ LTS from [nodejs.org](https://nodejs.org/) and restart your terminal/editor. |
| **Corrupted `node_modules` or build cache** | Delete `node_modules` and `.next`, then run `npm install` again:<br>- **macOS/Linux:** `rm -rf node_modules .next && npm install`<br>- **Windows PowerShell:** `Remove-Item -Recurse -Force node_modules,.next; npm install` |
| **Resetting sample data** | Data is stored in memory; simply restart the dev server (`Ctrl + C`, then `npm run dev`) to reset back to the 5 initial seed requests. |

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Next.js development server at `http://localhost:3000` |
| `npm run build` | Builds the production Next.js bundle |
| `npm run start` | Serves the production build locally |
| `npm test` | Runs all unit & API integration tests via Vitest |
| `npm run typecheck` | Runs strict TypeScript compiler checks (`tsc --noEmit`) |
| `npm run lint` | Runs ESLint across the repository |

---

## Workflow & Role Permissions

Every state transition is enforced on the backend by a centralized validator (`backend/domain/workflow.ts`):

```text
Draft ──(Creator: Submit)──▶ Submitted ──(Reviewer: Approve)──▶ Approved (terminal)
  │                              │
  │                              ├──(Reviewer: Reject)───▶ Rejected (terminal)
  │                              │
  └──(Creator: Cancel)───────────┴──(Creator: Cancel)────▶ Cancelled (terminal)
```

| Current Status | Target Status | Allowed Role | Backend Error if Violated |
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

Frontend and backend modules are cleanly separated into dedicated top-level `frontend/` and `backend/` folders, while Next.js App Router (`app/`) provides thin page and API route entrypoints:

```text
prewise-request-management/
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

## API Documentation

### Authentication / Role Headers

All write/transition endpoints require actor identification headers:

- `x-user-id`: Non-empty string (e.g., `creator-1`, `reviewer-1`)
- `x-user-role`: `"Creator"` or `"Reviewer"`

`GET /api/requests` and `GET /api/requests/:id` accept these headers optionally: when `x-user-role: Reviewer` is supplied, `Draft` requests are automatically excluded (`GET /api/requests/:id` returns `403` for a `Draft`).

### Endpoints

| Method | Endpoint | Role Required | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns service health check (`200 OK`) |
| `GET` | `/api/users` | Public | Returns seeded demo users (`Creator` and `Reviewer`) |
| `GET` | `/api/requests` | Optional | Lists requests; supports `?status=` and `?search=` |
| `POST` | `/api/requests` | `Creator` | Creates a new request in `Draft` status (`201 Created`) |
| `GET` | `/api/requests/:id` | Optional | Fetches a single request by ID (`403` if Reviewer queries a `Draft`) |
| `PATCH` | `/api/requests/:id` | `Creator` | Edits `title` / `description` while status is `Draft` |
| `POST` | `/api/requests/:id/submit` | `Creator` | Transitions `Draft → Submitted` |
| `POST` | `/api/requests/:id/approve` | `Reviewer` | Transitions `Submitted → Approved` |
| `POST` | `/api/requests/:id/reject` | `Reviewer` | Transitions `Submitted → Rejected` |
| `POST` | `/api/requests/:id/cancel` | `Creator` | Transitions `Draft` or `Submitted → Cancelled` |
| `POST` | `/api/requests/:id/transition` | Role-dependent | Generic transition endpoint (`{ "targetStatus": "...", "note": "..." }`) |

### Structured Error Format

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

### Quick API Test Examples

**macOS / Linux / Git Bash (`curl`):**

```bash
# 1. Create a Draft as Creator
curl -X POST http://localhost:3000/api/requests \
  -H "Content-Type: application/json" \
  -H "x-user-id: creator-1" \
  -H "x-user-role: Creator" \
  -d '{"title":"Deploy Payment Webhook v2","description":"Roll out signed webhook verification to production cluster."}'

# 2. Submit the Draft as Creator (replace REQ-1006 with returned ID if different)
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

**Windows PowerShell (`Invoke-RestMethod`):**

```powershell
# Create a Draft as Creator
$res = Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/requests" `
  -Headers @{ "x-user-id" = "creator-1"; "x-user-role" = "Creator"; "Content-Type" = "application/json" } `
  -Body '{"title":"Deploy Payment Webhook v2","description":"Roll out signed webhook verification to production cluster."}'

$res.request
```

---

## Assumptions & Design Decisions

1. **Simulated Demo Authentication via Headers:** Rather than adding full password/OAuth infrastructure (out of scope per PRD), the frontend sends `x-user-id` and `x-user-role` headers on every request, and the backend strictly validates and enforces those headers on every endpoint. Swapping header extraction for JWT/session verification in `backend/controllers/requestController.ts` requires no changes to business logic.
2. **Role-Based Permissions:** Access control is enforced by **role** (`Creator` vs `Reviewer`) matching the PRD's acceptance criteria, while `createdBy`, `reviewedBy`, and `history` record exact user IDs for full auditability.
3. **Terminal States:** `Approved`, `Rejected`, and `Cancelled` are terminal states. Cancellation is permitted from `Draft` and `Submitted` (before approval), and blocked once `Approved` or `Rejected`.
4. **In-Memory Store (`globalThis` Singleton):** Requests live in an in-memory store attached to `globalThis` so Next.js hot module reloading preserves state during development, pre-seeded with 5 requests across all 5 statuses.
5. **Clean `frontend/` + `backend/` Separation:** All UI code lives in `frontend/` and all API/workflow logic lives in `backend/`, connected by thin Next.js App Router entrypoints under `app/` so the entire full-stack app runs from a single command (`npm run dev`).

---

## Deploying to Vercel

This repository is pre-configured for zero-config deployment on **Vercel** (`vercel.json` included):

1. Push the repository to a public GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Keep the default **Next.js** preset (`npm run build`, `npm install`).
4. Click **Deploy**.

> **Note on Serverless In-Memory Storage:** Because the assignment uses in-memory storage without an external database, serverless functions on Vercel may reset state across cold starts or separate instances. For multi-instance production persistence, swap `backend/repositories/requestRepository.ts` with a database adapter (e.g., PostgreSQL/Prisma or Vercel KV) without modifying `workflow.ts` or `requestService.ts`.
