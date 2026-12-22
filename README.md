# FinWise AI

**AI-Powered Financial Decision-Support Application & 3D Financial Observatory**

FinWise AI helps students and young professionals understand how everyday purchases, subscriptions, EMIs, and recurring commitments affect their future cash flow and savings goals — while keeping the user as the final decision-maker.

---

## Problem Statement

Students and young adults often struggle to understand how purchases, subscriptions, EMIs, and other financial commitments may impact their future cash flow and financial goals. Because financial information is usually fragmented across notes, banking apps, and rough estimates, it is difficult to compare funding alternatives and see long-term consequences before committing money.

FinWise AI brings financial baselines, deterministic 12-month scenario simulation, side-by-side comparisons, interactive 3D visualization, and plain-language AI explanations into one unified workspace.

---

## Key Features

- **Authentication & Local Fallback:** Sign in with Email/Password or Google Sign-In via Firebase Auth, with automatic `localStorage` fallback mode for offline demos.
- **Personal Financial Dashboard (`/home`):** Manage currency (`INR` / `USD`), income sources, current savings, emergency-fund targets, fixed and variable expenses, subscriptions, and existing loans/EMIs.
- **Deterministic 12-Month Simulation Engine (`src/engine/financeMath.ts`):** Calculates reducing-balance EMIs, monthly surplus, savings rate, buffer runway, minimum projected 12-month cash balance, health index, and funding-strategy comparisons (Cash vs. EMI vs. Subscription).
- **3D Financial Observatory (`/visual`):** Interactive Three.js workspace visualizing your 12-month cash-flow horizon, health core, and commitment trade-offs with camera presets (`Overview`, `12-Mo Arc`, `Health Core`, `Top Split`) and live control dock sliders.
- **Workspace Drawer Panels:** Quick access to **Expenses & Subs**, **Compare Options**, **AI Advisor**, and **Profile & History**.
- **Server-Side Gemini AI Integration:** Generates structured financial verdicts, trade-off summaries, concrete alternatives, action plans, and context-aware follow-up Q&A via Google Gemini (`gemini-4-hydrogen`). Your `GEMINI_API_KEY` stays strictly on the server.
- **Strict Data Security:** Cloud Firestore records are scoped under `users/{userId}` with UID ownership enforcement, field whitelists, immutable timestamps, and numeric bounds in `firestore.rules`.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, TypeScript 7, Tailwind CSS 4, Motion, Lucide React |
| **Routing** | React Router DOM 7 (`/login`, `/home`, `/visual`) |
| **3D Visualization** | Three.js |
| **Backend** | Node.js, Express 4 (`server.ts`) |
| **AI Integration** | Google Gemini via `@google/genai` (`gemini-4-hydrogen`) |
| **Database & Auth** | Firebase Authentication & Cloud Firestore (+ `localStorage` fallback) |

> **Architecture Note:** All deterministic financial calculations currently run in TypeScript (`src/engine/financeMath.ts`) for instant simulation feedback. A dedicated Python calculation module/microservice is part of the planned ESE roadmap.

---

## Project Structure

```text
finwise-ai/
├── Document/                      # Design doc, architecture doc & MSE-2 PPT
├── finwise-ai/
│   ├── server.ts                  # Express backend & server-side Gemini proxy
│   ├── firestore.rules            # UID-scoped Firestore security rules
│   ├── firebase-blueprint.json    # Firestore data schema blueprint
│   ├── package.json               # Scripts & dependencies
│   ├── .env.example               # Environment variable template
│   └── src/
│       ├── App.tsx                # Protected routing (/login, /home, /visual)
│       ├── engine/
│       │   └── financeMath.ts     # EMI, bucketing & 12-month simulation engine
│       ├── scene/
│       │   ├── FinWiseScene.tsx   # Three.js 3D Financial Observatory
│       │   ├── materials.ts       # 3D scene materials
│       │   └── models.ts          # 3D geometry builders
│       ├── pages/
│       │   ├── AuthPage.tsx       # Login & Sign Up UI
│       │   ├── HomePage.tsx       # Financial baseline & expense dashboard
│       │   └── VisualPage.tsx     # 3D Observatory workspace
│       ├── components/
│       │   ├── TopBar.tsx
│       │   ├── KpiStrip.tsx
│       │   ├── BottomControlDock.tsx
│       │   ├── WorkspaceDrawer.tsx
│       │   ├── ErrorBoundary.tsx
│       │   ├── home/              # Income, expenses, loans & goals forms
│       │   └── drawer/            # Expenses, Compare, Advisor & Profile panels
│       ├── context/
│       │   └── FinanceContext.tsx # Global financial state & live simulation
│       ├── auth/                  # AuthContext, ProtectedRoute & localAuth
│       ├── services/              # firestoreService & localStorageService
│       └── types/
│           └── finance.ts         # Shared TypeScript interfaces
```

---

## API Endpoints

All routes are served by Express in `server.ts` (default port `3000`):

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns server status and active Gemini model (`{ ok: true, model }`) |
| `POST` | `/api/simulate` | Runs deterministic 12-month simulation on provided profile, expenses & scenario |
| `POST` | `/api/ai/analyze` | Returns structured Gemini analysis (verdict, headline, summary, alternatives, action plan) |
| `POST` | `/api/ai/chat` | Handles context-aware financial Q&A chat returning `{ reply }` |
| `GET` | `/api/download-zip` | Downloads a bundled project archive |

---

## Getting Started

### Prerequisites

- **Node.js** (v18 or higher recommended)
- **npm**
- A **Google Gemini API key** (for AI Advisor features)
- Optional: A **Firebase project** with Email/Password & Google Auth and Cloud Firestore enabled (the app also supports local fallback mode)

### 1. Clone the Repository

```bash
git clone [https://github.com/namanchaudharymca0226/finwise-ai.git](https://github.com/namanchaudharymca0226/finwise-ai.git)
cd finwise-ai/finwise-ai
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and add your secrets (never commit `.env` to GitHub):

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_gemini_api_key_here"
APP_URL="http://localhost:3000"
```

### 4. Run in Development Mode

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Available Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts Express + Vite middleware development server (`tsx server.ts`) |
| `npm run build` | Builds the production frontend bundle into `dist/` |
| `npm start` | Runs the production Express server |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run preview` | Previews the built Vite bundle |
| `npm run clean` | Removes build artifacts (`dist` and `server.js`) |

---

## Security Notes

- `GEMINI_API_KEY` is read exclusively inside `server.ts` and is never exposed to the browser bundle.
- Do **not** commit `.env`, API keys, or service credentials. Verify they remain excluded in `.gitignore`.
- Cloud Firestore enforces strict UID ownership (`request.auth.uid == userId`), immutable `createdAt` timestamps, and strict field validation via `firestore.rules`.

---

## Disclaimer

FinWise AI is an educational financial decision-support prototype. All projections are deterministic estimates based on user-entered assumptions, and AI-generated explanations are meant to support understanding — not replace certified financial advice. The user always remains the final decision-maker.
