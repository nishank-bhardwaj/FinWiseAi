from __future__ import annotations

import re
from pathlib import Path
from typing import Iterable

from docx import Document
from docx.document import Document as DocumentType
from docx.table import _Cell, Table
from docx.text.paragraph import Paragraph


ROOT = Path(__file__).resolve().parent
TEMPLATE = Path(
    r"C:\Users\mail2\Downloads\AI FinWise"
    r"\Sample FitMate_AI_Document_04_Technical_Architecture_and_Technology_Stack.docx"
)
OUTPUT = ROOT / "FinWise_Document_02.docx"


PARAGRAPHS = {
    0: "FINWISE",
    1: "FinWise AI — 3D Financial Observatory & Decision Simulator",
    2: "TECHNICAL ARCHITECTURE, TECHNOLOGY STACK & API INTEGRATION AND PROTOTYPE EVIDENCE",
    3: "DOCUMENT 02",
    5: "MSE-2  |  Prototype Development Stage",
    6: (
        "KIET  |  AI Fundamentals & Python Programming\n"
        "Team Name: [Enter team name]\n"
        "Team Members & Roll Numbers: [Enter names and roll numbers]\n"
        "Version: 1.0  |  Date: [Enter date]"
    ),
    10: "How to use this document",
    11: "This document records the FinWise technologies and features present in the supplied project codebase.",
    12: "Version numbers are taken from package-lock.json; package.json declares compatible version ranges.",
    13: "Technology choices below are tied to the files and functions that use them.",
    14: "Implemented MSE-2 scope is separated from proposed ESE enhancements.",
    15: "Source references are provided. No runtime screenshots, API traces, or test logs were supplied or verified for this document.",
    17: (
        "FinWise is a TypeScript web application for student financial planning. Its React interface presents a "
        "3D financial observatory, cash-flow KPIs, expense management, scenario controls, comparisons, AI analysis "
        "and profile/history panels. An Express server hosts the API and Vite development middleware. Financial "
        "projections are calculated deterministically in the browser/server code; Gemini provides optional "
        "decision analysis and chat. Firebase Authentication and Cloud Firestore support sign-in and per-user "
        "profile, expense and saved-simulation data."
    ),
    19: "Core technical capabilities",
    21: "Implemented Technology Stack",
    22: (
        "This is the stack evidenced by the supplied source and lockfiles, not a proposed alternative stack. "
        "Exact resolved package versions are listed where package-lock.json records them; ranges in package.json "
        "are not presented as exact installed versions."
    ),
    24: "Frontend Technical Design",
    25: "Implemented screens and components",
    27: "Frontend quality expectations and current evidence",
    28: "The interface uses a consistent dark navy surface, emerald accents, top navigation, KPI strip, workspace drawer and bottom scenario dock.",
    29: "Expense and profile inputs have client-side checks/clamping; server routes check required simulation and analysis payloads.",
    30: "The interface exposes loading states for authentication/data sync and Gemini analysis/chat.",
    31: "Firestore failures are surfaced through a centralized error handler; API and Gemini errors are returned to the UI.",
    32: "The app is a full-viewport 3D workspace with responsive layout classes; no device/browser test results were found.",
    33: "GEMINI_API_KEY is read by the Express server. Do not copy secret values into browser code or this document.",
    34: "Implemented frontend-to-backend interaction",
    36: (
        "The internal routes below are implemented in server.ts. The Gemini provider operation is invoked through "
        "the Google GenAI SDK; a provider URL is not hard-coded in this repository."
    ),
    37: "Backend and TypeScript Application Design",
    38: (
        "The backend is Node.js/Express written in TypeScript, not Python. It serves health and download routes, "
        "runs the deterministic simulation, calls Gemini for analysis/chat, and uses Vite middleware in development. "
        "The simulation engine is also imported directly by the React client."
    ),
    40: "Implemented deterministic simulation flow",
    42: (
        "The finance engine computes projections and health metrics from profile, active expenses and a scenario. "
        "Gemini generates explanatory analysis separately; it does not replace the deterministic calculation."
    ),
    43: "Database and Data Design",
    44: (
        "Firebase Cloud Firestore is used through the Firebase JavaScript SDK. The data model is nested under "
        "users/{uid}, with expenses and simulations subcollections. Firestore rules restrict access by signed-in "
        "verified owner and validate record keys and value bounds."
    ),
    46: "Data handling expectations and implemented controls",
    47: "Firestore paths are scoped to users/{uid}; rules require the authenticated UID to match the path owner.",
    48: "The service layer sanitizes strings and clamps numeric fields before writes; rules independently validate stored records.",
    49: "Stored data includes a financial profile, expense labels/amounts, and saved scenario metrics; chat history is held in client state.",
    50: "Default profile and expense values in src/data/defaultState.ts are demo data; replace them with synthetic data for presentations.",
    51: "Profile, expenses and saved simulations are persisted in Firestore; current scenario and chat state are managed by the React app.",
    52: "Do not describe data as permanently stored unless the relevant Firestore write path is enabled and verified.",
    53: "Open-Source Frameworks and Libraries",
    54: (
        "The project uses the open-source frameworks and libraries listed below. The package versions are lockfile "
        "resolutions for this workspace, not an assertion that every install method succeeds."
    ),
    56: (
        "No README.md, requirements.txt, automated test suite, or deployment manifest was found at the project root. "
        "package.json provides dev, build, preview and type-check scripts."
    ),
    57: "AI Model and Decision Support Design",
    58: "Implemented hybrid approach",
    59: (
        "The deterministic TypeScript engine calculates cash-flow outcomes and comparisons. Gemini is used for "
        "numbers-backed narrative analysis and follow-up chat through the server. Core calculations do not depend on AI."
    ),
    61: "Prompt and response handling in the current implementation",
    62: "The analysis request sends profile, expenses and scenario context; chat also sends recent message history and the current question.",
    63: "Analysis requests Gemini JSON output with verdict, headline, summary, cash-flow notes, alternatives and action plan; chat returns a reply string.",
    64: "The server prompt asks for concise, practical, numbers-backed guidance and concrete alternatives.",
    65: "The server checks required request fields and requests a structured analysis schema; chat currently checks for a non-empty message.",
    66: "The analysis response is parsed and mapped to the UI type; this is not a complete runtime schema-validation layer.",
    67: "Provider, parsing and route errors are caught and returned as HTTP errors; no offline AI fallback is implemented.",
    68: "Implemented Gemini analysis response contract",
    70: (
        "The analysis schema is defined in server.ts and includes optional suggested-scenario values. The separate "
        "chat route returns { reply: string }. These are code-level contracts; successful live responses were not verified here."
    ),
    71: "API and Service Communication",
    73: (
        "The internal Express routes and SDK integrations are documented below. Code presence is not proof of a "
        "successful live provider request; runtime evidence was not generated in this task."
    ),
    74: "Security and Privacy Requirements",
    76: "Technical Quality Attributes and Evidence",
    78: "Testing Strategy for MSE-2 Prototype",
    80: "Focused validation cases for the implemented financial workflow",
    81: "Valid profile, active expenses and EMI scenario produce 12 monthly projections and option comparisons (financeMath.ts).",
    82: "Compare zero-interest and positive-interest EMI inputs, and confirm the computed monthly payment and interest differ as expected.",
    83: "A one-time scenario applies the purchase outflow at its configured start month.",
    84: "A subscription scenario applies recurring monthly outflow; disabling an expense excludes it from calculations.",
    85: "Missing profile, expenses or scenario returns HTTP 400 on /api/simulate and /api/ai/analyze; empty chat message returns HTTP 400.",
    86: "Missing Gemini configuration or provider/JSON errors should return an error response; no live failure test result is recorded.",
    87: "Firestore rules cover verified-owner access and data bounds; no emulator/security-rule test results were found.",
    89: "Technical Feasibility and Constraints",
    92: "API INTEGRATION & PROTOTYPE EVIDENCE",
    94: (
        "Status rule: this document marks features implemented when source code is present and marks execution evidence "
        "as unverified when no run log, screenshot, or test output was supplied. Planned ESE work is not represented as completed."
    ),
    95: "API Integration Overview",
    97: (
        "The code includes internal Express endpoints, Firebase Authentication/Firestore SDK usage, and Gemini API calls "
        "through @google/genai. The Gemini provider URL is SDK-managed rather than declared as a literal endpoint in server.ts."
    ),
    98: "API Selection and Justification",
    99: (
        "Source evidence establishes which services are used. The repository does not record a provider comparison, "
        "pricing review, or written selection rationale; these should be added by the team before submission."
    ),
    101: (
        "Codebase decision: React/TypeScript, Express, Firebase Auth/Firestore and @google/genai are implemented. "
        "server.ts uses model ID gemini-4-hydrogen. A separate evidence-based provider-selection rationale is not present."
    ),
    102: "Integration Architecture",
    103: (
        "FinWise React UI\n"
        "    |-- Firebase Auth SDK: Google sign-in\n"
        "    |-- Firestore SDK: users/{uid}/expenses and /simulations\n"
        "    |-- deterministic financeMath.ts simulation\n"
        "    |-- POST /api/ai/analyze or /api/ai/chat\n"
        "             v\n"
        "       Express server (server.ts)\n"
        "             |-- @google/genai SDK; GEMINI_API_KEY from server environment\n"
        "             |-- JSON response / HTTP error\n"
        "             v\n"
        "       FinWise advisor UI\n"
        "\n"
        "The Firebase SDK connects directly from the client. The internal AI routes currently do not show "
        "server-side user authentication or rate limiting in the supplied source."
    ),
    104: (
        "The browser calls internal /api routes. The Express server validates minimum required fields, runs the "
        "simulation or calls Gemini, maps the result and returns JSON. Firebase Auth and Firestore use client SDK "
        "operations guarded by firestore.rules. Live service behavior was not verified here."
    ),
    105: "API Endpoint and Operation Register",
    106: (
        "Internal route paths below are copied from server.ts. Gemini is referenced by the SDK operation "
        "ai.models.generateContent; no literal provider URL or HTTP method is configured in project source."
    ),
    108: "Internal routes are distinct from the external Gemini and Firebase SDK services.",
    110: "Authentication and Secret Management",
    111: "Gemini server authentication uses GEMINI_API_KEY; Firebase sign-in uses GoogleAuthProvider and signInWithPopup.",
    112: "server.ts reads GEMINI_API_KEY from process.env and refuses to create the Gemini client when it is missing or the sample placeholder.",
    113: ".gitignore excludes .env* while allowing .env.example; never include secret values in reports or screenshots.",
    114: ".env.example names GEMINI_API_KEY and APP_URL; it contains placeholders, not usable credentials.",
    115: "Firestore rules enforce verified-owner access; no API-route authentication or rate limiting is present in server.ts.",
    116: "Mask credentials and personal financial information in logs, screenshots and demonstrations.",
    117: "Rotate any accidentally exposed provider credential and update the server environment.",
    118: (
        "# Illustrative server configuration; variable name only, no secret value\n"
        "GEMINI_API_KEY=<set in server environment>\n\n"
        "// server.ts\n"
        "const apiKey = process.env.GEMINI_API_KEY;\n"
        "if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {\n"
        "  throw new Error('GEMINI_API_KEY is not configured in environment secrets.');\n"
        "}"
    ),
    119: (
        "Implemented method: server-side GEMINI_API_KEY environment variable, loaded through dotenv/config. "
        "The actual key is intentionally omitted. APP_URL appears in .env.example but is not read by the supplied source."
    ),
    120: "Prototype Workflow and Implementation Record",
    122: "Financial Data Privacy and Responsible Decision Support",
    123: (
        "Gemini prompts currently include profile details, income/savings, expense titles and amounts, the active "
        "scenario and derived metrics; chat also includes recent conversation messages. Avoid real identifiers in demos."
    ),
    124: (
        "The data model handles user-entered financial profile and expense information. No bank-account linking, "
        "payment processing or transaction import is implemented in the supplied code."
    ),
    125: "The current UI does not display a detailed notice describing which financial fields are sent to Gemini; add one before broader use.",
    126: "AI output is decision-support content, not a guaranteed outcome or regulated personal financial recommendation.",
    127: "For high-impact borrowing, investment, tax or debt decisions, users should verify assumptions and consult a qualified professional.",
    128: "Analysis uses a structured response schema and errors are surfaced; comprehensive content-safety and factuality evaluation is not implemented.",
    129: "Implemented MSE-2 Scope vs ESE Enhancements",
    131: "Only source-backed current features are labelled implemented; suggestions in the ESE column are future work.",
    132: "Limitations and Risks",
    134: "Third-Party API Evidence Summary",
    135: "This table records source evidence and explicitly identifies live evidence that is not present in the workspace.",
    138: "Assessment marks depend on the official matrix and submitted evidence; this document does not claim a score.",
    139: "Team Declaration and Submission Checklist",
    140: "Technical facts are completed from source; team name, member/roll-number and date fields remain for the team to complete.",
    141: "Gemini and Firebase SDK integrations are present in code; provider documentation links and live-service tests still need to be attached.",
    142: "Payload contracts are documented from source; no captured live request/response is included.",
    143: "Implementation status distinguishes code present from runtime behavior not verified.",
    144: "No API key or secret value is included in this document.",
    145: "No successful end-to-end live API test is claimed because no test evidence was found.",
    146: "Live-provider, Firebase emulator, browser and failure-path execution evidence remains to be collected.",
    147: "MSE-2 code scope is separated from ESE enhancements in the tables below.",
    148: (
        "Team declaration: We confirm that the implementation status and evidence in this document reflect the work "
        "completed by our team. Any unverified runtime behavior and planned enhancements are identified as such."
    ),
    149: "Team representative: [Enter representative name]    Date: [Enter date]",
    150: "Faculty remarks: Not provided in the supplied workspace.",
}


TABLES: list[list[list[str]]] = [
    [[
        "Purpose / FinWise is a student-focused financial decision simulator. It combines a React and TypeScript "
        "interface, deterministic 12-month cash-flow modelling, Gemini-assisted narrative analysis, and Firebase "
        "Authentication/Cloud Firestore persistence. This document describes the implemented architecture, stack, "
        "internal routes, service integrations, security controls, limitations, and prototype evidence. Code is "
        "distinguished from runtime behavior that has not been verified."
    ]],
    [
        ["Field", "Details"],
        ["Project", "FinWise — FinWise AI 3D Financial Observatory & Decision Simulator"],
        ["Document", "Technical Architecture, Technology Stack & API Integration & Prototype Evidence"],
        ["Assessment stage", "MSE-2 — Prototype Development Stage"],
    ],
    [[
        "Implemented engineering approach / Deliver a working financial-planning vertical slice: edit the profile, "
        "manage expenses, configure a purchase scenario, inspect deterministic projections/comparisons, and request "
        "optional Gemini guidance. Avoid claiming production readiness or live integration without evidence."
    ]],
    [
        ["Capability", "Implemented technical responsibility"],
        ["Frontend", "React workspace: 3D observatory, KPI strip, drawer modules, sign-in and scenario controls."],
        ["Backend / application logic", "Express routes in server.ts; request checks, simulation response and AI service orchestration."],
        ["Financial engine", "TypeScript EMI calculation, 12-month projections, health metrics and four funding comparisons."],
        ["Database / persistence", "Firebase Cloud Firestore users/{uid} profile plus expenses and simulations subcollections."],
        ["External service integrations", "Gemini via @google/genai; Firebase Auth and Firestore via Firebase SDK."],
        ["Testing and diagnostics", "TypeScript no-emit script and explicit route/Firestore errors; no automated test suite found."],
    ],
    [
        ["Layer", "Technology and locked version", "Use in FinWise", "Evidence / status"],
        ["Frontend", "React 19.3.1; React DOM 19.3.1", "Component-based interactive financial workspace.", "package.json range ^19.0.1; package-lock.json resolution."],
        ["Build and development", "Vite 8.3.8; React plugin 6.3.0", "Builds frontend; Vite middleware runs with Express in development.", "vite.config.ts; server.ts."],
        ["Styling", "Tailwind CSS 4.3.5; @tailwindcss/vite 4.3.5", "Utility styling and dark observatory interface.", "src/index.css; vite.config.ts."],
        ["Backend", "Node.js; Express 4.22.3", "Internal JSON routes and production static hosting.", "server.ts; package-lock.json."],
        ["Language / runtime tooling", "TypeScript 7.0.2; tsx 4.23.15", "Typed client/server source; tsx starts server.ts.", "tsconfig.json; package.json scripts."],
        ["Database and authentication", "Firebase 13.4.0", "Google sign-in and Firestore profile/expense/simulation documents.", "src/firebase.ts; src/services/firestoreService.ts."],
        ["AI SDK", "@google/genai 3.6.1", "Server-side Gemini analysis and chat.", "server.ts; GEMINI_API_KEY environment variable."],
        ["3D and interaction", "Three.js 0.187.0; Motion 12.43.0", "Three-dimensional observatory and interface motion.", "src/scene; package-lock.json."],
        ["Validation / delivery", "No test runner or hosting manifest found", "package.json lint runs tsc --noEmit; build and preview scripts exist.", "No README.md or requirements.txt at project root."],
    ],
    [[
        "Stack status / The technologies above are present in the project. package-lock.json records the resolved "
        "versions shown; package.json retains semver ranges. The project is TypeScript/Node-based; Python is not "
        "used for its application backend."
    ]],
    [
        ["Screen / component", "Implemented responsibility", "MSE-2 code evidence"],
        ["Dashboard / sign-in", "3D financial observatory, KPI summary, Google sign-in gate.", "FinWiseScene.tsx, KpiStrip.tsx, AuthScreen.tsx."],
        ["Expenses & subscriptions", "Add, filter, activate/deactivate and delete expense items; show subscription load.", "drawer/ExpensesPanel.tsx."],
        ["Compare options", "Compare upfront, EMI, current plan and delayed-purchase strategies.", "drawer/ComparePanel.tsx; financeMath.ts."],
        ["AI advisor / chat", "Request structured analysis, apply an alternative and send follow-up questions.", "drawer/AdvisorPanel.tsx; server.ts."],
        ["Profile / history", "Edit baseline/currency, view saved simulations, reset demo data and sign out.", "drawer/ProfilePanel.tsx; firestoreService.ts."],
    ],
    [[
        "User changes a scenario in BottomControlDock\n"
        "        |\n"
        "        v\n"
        "React state updates and financeMath.ts recalculates metrics\n"
        "        |\n"
        "        +--> POST /api/simulate (optional server calculation)\n"
        "        |\n"
        "        +--> POST /api/ai/analyze or /api/ai/chat\n"
        "                    |\n"
        "                    v\n"
        "              Express / Gemini SDK\n"
        "                    |\n"
        "                    v\n"
        "              Advisor UI shows result or error"
    ]],
    [
        ["TypeScript component", "Implemented responsibility", "Programming concepts evidenced"],
        ["Domain types", "Typed profiles, expenses, scenarios, projections, comparisons and AI output.", "Interfaces, unions and typed data."],
        ["Financial engine", "Compute EMI, monthly projection, health score and option ranking.", "Functions, arrays, filtering, reductions and numeric calculations."],
        ["Request validation", "Check required profile/expenses/scenario on simulation and analysis routes.", "Conditions, arrays, JSON and HTTP status handling."],
        ["Gemini client", "Read GEMINI_API_KEY and call models.generateContent.", "Environment variables, SDK, async/await and exceptions."],
        ["Response mapping", "Parse analysis JSON and map alternatives into UI types.", "JSON parsing, mapping and conditional properties."],
        ["Firestore service", "Initialize account, subscribe to records and perform CRUD/batched updates.", "Async functions, SDK calls, callbacks and batch writes."],
        ["Express routes", "Expose health, archive, simulation, analysis and chat operations.", "HTTP routing, request/response objects and JSON."],
        ["React state / handlers", "Coordinate auth, Firestore subscriptions, active scenario, analysis and chat state.", "Hooks, state updates, callbacks and asynchronous fetch."],
    ],
    [[
        "IMPLEMENTED FINANCIAL SIMULATION\n"
        "1. Select active expenses; recurring costs count monthly and non-recurring costs use a 45% monthly estimate.\n"
        "2. Monthly income = profile income + 50% of irregular allowance.\n"
        "3. Calculate baseline expenses, emergency threshold, EMI and interest.\n"
        "4. Project baseline and scenario balances across 12 months, applying upfront/recurring outflows.\n"
        "5. Compute savings rate, EMI load, emergency runway, minimum balance and health score.\n"
        "6. Evaluate four funding alternatives; mark the highest composite safety/health result recommended.\n"
        "7. Return projections, metrics and comparisons. Gemini supplies separate narrative guidance."
    ]],
    [
        ["Firestore path / entity", "Fields evidenced in code", "Purpose and implementation status"],
        ["users/{uid}", "uid, name, email, currency, monthlyIncome, irregularAllowance, currentSavings, emergencyGoalMonths, monthlySavingsTarget, createdAt, updatedAt.", "Per-user profile. Created on first authenticated session and updated from Profile."],
        ["users/{uid}/expenses/{expenseId}", "ownerId, title, amount, category, isRecurring, date, active, timestamps.", "Expense/subscription input; add, toggle, delete and list operations."],
        ["users/{uid}/simulations/{simulationId}", "ownerId, scenario fields, healthScore, minBalance, monthlyOutflow, savedAtLabel, optional aiVerdict, createdAt.", "Saved scenario snapshots; create/list/delete in service layer."],
        ["Client-only state", "Current scenario, AI analysis and chat messages.", "Held in React state; chat history is not persisted by the shown Firestore service."],
    ],
    [
        ["Framework / library", "Use in FinWise", "Evidence"],
        ["React 19.3.1", "UI components and state-driven workspace.", "src/App.tsx and src/components."],
        ["Vite 8.3.8 / React plugin 6.3.0", "Development/build pipeline and React transform.", "vite.config.ts; package-lock.json."],
        ["Tailwind CSS 4.3.5", "Utility classes and styling.", "src/index.css and component class names."],
        ["Express 4.22.3", "Server routes and middleware.", "server.ts."],
        ["Firebase 13.4.0", "Authentication and Firestore SDK.", "src/firebase.ts; firestoreService.ts."],
        ["@google/genai 3.6.1", "Gemini structured analysis and chat.", "server.ts."],
        ["Three.js 0.187.0 / lucide-react 0.546.0", "3D scene and interface icons.", "src/scene; src/components."],
    ],
    [
        ["Part", "Implemented responsibility"],
        ["Application rules", "TypeScript financeMath.ts owns EMI, cash-flow projection, health scoring and comparison calculations."],
        ["Gemini model", "Generates decision explanation, alternatives and conversational replies when server credentials/service are available."],
        ["Response handling", "Analysis requests a JSON schema; parsing/API errors are caught. Complete financial correctness/safety validation is not implemented."],
        ["User review", "Users adjust scenarios, preview comparison options, apply suggested alternatives, and decide whether to use the guidance."],
    ],
    [[
        "Analysis response (server.ts):\n"
        "{\n"
        '  "verdict": "Recommended | Proceed with Caution | Delay Purchase",\n'
        '  "headline": "string", "summary": "string",\n'
        '  "cashFlowImpactNotes": ["string"],\n'
        '  "alternatives": [{"title":"string","monthlyImpact":"string","rationale":"string",\n'
        '    "suggestedScenario":{"downPayment":0,"tenureMonths":6,"annualInterestRate":0,"startMonth":0}}],\n'
        '  "actionPlan": ["string"]\n'
        "}\n"
        "Chat response: { reply: string }. Optional fields depend on the SDK response."
    ]],
    [
        ["Interaction", "Implemented method", "Technical consideration"],
        ["React UI → Express", "Same-origin JSON fetch calls to /api routes.", "Express limits JSON body to 1 MB; required fields are checked on simulation/analysis."],
        ["Express → Gemini", "@google/genai GoogleGenAI models.generateContent operation.", "Server-side GEMINI_API_KEY; provider URL handled by SDK; live call not verified."],
        ["React → Firebase Auth", "Firebase SDK Google sign-in popup.", "OAuth provider/configuration must be enabled in the Firebase project."],
        ["React → Firestore", "Firebase SDK document, query, snapshot and batch operations.", "Firestore rules require verified ownership; no emulator test evidence found."],
    ],
    [
        ["Area", "Implemented MSE-2 control / limitation", "ESE extension"],
        ["API credentials", "Gemini key read from server environment; .env* excluded by .gitignore.", "Managed secret store, rotation and deployment secret audit."],
        ["Input validation", "Required fields checked; service layer sanitizes/clamps writes.", "Runtime schemas, stricter bounds and abuse protection for every API route."],
        ["Data minimization", "Prompt includes financial profile, expenses, scenario and chat context.", "Consent, prompt minimization, retention/deletion policy and privacy review."],
        ["Transport", "Firebase/Gemini SDKs and local Express integration are present.", "Verify HTTPS and production transport configuration."],
        ["Error handling", "Routes return errors; Firestore helper logs operation/path and auth metadata.", "Structured redacted logging, monitoring and incident procedures."],
        ["Access control", "Firestore rules implement verified owner access; internal Express AI routes show no auth middleware.", "Authenticate/rate-limit server routes and test authorization."],
        ["Financial AI safety", "Structured analysis schema and decision-support wording; no full response audit.", "Evaluate accuracy, bias, disclaimers and unsuitable-output handling."],
    ],
    [
        ["Quality attribute", "Meaning in FinWise", "Evidence / current status"],
        ["Robustness", "Handle invalid requests and provider/database failures.", "Required-field checks and catch/error paths exist; execution tests not supplied."],
        ["Modifiability", "Separate view components, simulation engine, service layer and server routes.", "src/components, src/engine, src/services and server.ts."],
        ["Scalability", "Prototype supports individual authenticated records; no load-tested capacity claim.", "Firestore is used; load testing and operational configuration are not documented."],
        ["Buildability", "TypeScript app uses standard React/Vite/Express stack.", "package scripts exist; npm dependency resolution issue is visible in supplied install screenshot."],
        ["Usability", "Scenario controls and financial panels expose projections and comparison choices.", "UI code present; usability study or device test not supplied."],
        ["Maintainability", "Domain types, data access, calculation and UI are separated.", "Source modules present; no README or automated test suite found."],
    ],
    [
        ["Validation level", "What the source supports checking", "Evidence status"],
        ["Unit / calculation", "EMI, 12-month projections, metrics and comparison logic in financeMath.ts.", "Test cases are listed in this document; no test runner/results found."],
        ["API route", "Health, simulation, AI analyze/chat request validation and error responses.", "Routes are implemented in server.ts; no captured HTTP test output supplied."],
        ["Service integration", "Gemini SDK and Firebase Auth/Firestore calls.", "Code exists; live credentials, Firebase emulator and successful end-to-end evidence not verified."],
        ["UI workflow", "Sign-in gate, expense/profile forms, scenario dock and workspace panels.", "Components are present; no browser test recording supplied."],
        ["Failure handling", "Missing Gemini key, invalid payload, Firestore errors and provider errors.", "Error paths exist in source; no execution record supplied."],
    ],
    [
        ["Factor", "Assessment from codebase", "Action / limitation"],
        ["Team capability", "Web application uses TypeScript, React, Express, Firebase and a Gemini SDK.", "Document each team member's contribution; team details were not in workspace."],
        ["Time", "A working multi-panel prototype and financial engine are present in source.", "Prioritize verification and evidence before adding features."],
        ["Cost", "Gemini and Firebase are external services with account/quota requirements.", "Review current provider pricing/quotas; they are not documented in source."],
        ["Integration", "Gemini, Firebase and local Express introduce credentials/network/config dependencies.", "Test model availability, Firebase OAuth/rules, timeouts and deployment configuration."],
        ["Data", "Profile and expense records contain personal financial information.", "Use synthetic demo data and minimize what is sent to Gemini."],
        ["Future growth", "Authentication and storage are present; server-side API authorization/monitoring are absent.", "Treat ESE hardening as planned work, not completed functionality."],
    ],
    [
        ["Decision", "Codebase finding"],
        ["Frontend framework and reason", "React 19.3.1 is implemented; rationale is not documented."],
        ["Backend framework and reason", "Node.js/Express 4.22.3 TypeScript server is implemented; rationale is not documented."],
        ["Programming languages", "TypeScript 7.0.2 and JavaScript-based React/Node toolchain; no Python application backend found."],
        ["Database and reason", "Firebase Cloud Firestore 13.4.0; rationale is not documented."],
        ["AI provider/model", "Google GenAI SDK 3.6.1; model ID gemini-4-hydrogen in server.ts; availability not verified."],
        ["Open-source frameworks actually used", "React, Vite, Tailwind CSS, Express, Firebase SDK, @google/genai, Three.js and lucide-react; versions in package-lock.json."],
        ["Hosting/deployment", "Local server defaults to port 3000; production Express serves dist if present. Hosting provider not identified."],
        ["Known limitations", "No test suite/README; Gemini live call unverified; AI routes lack visible auth/rate limits; npm install peer conflict appears in provided screenshot."],
    ],
    [
        ["Item", "FinWise evidence / actual status"],
        ["External API / service name", "Google Gemini API through @google/genai; Firebase Authentication and Cloud Firestore SDKs are also used."],
        ["Official documentation URL", "No provider documentation URL is recorded in the supplied workspace; add the exact official URLs before submission."],
        ["Purpose in FinWise", "Gemini narrative decision analysis and chat; Firebase supports Google sign-in and per-user data persistence."],
        ["API category", "Generative AI inference; authentication and cloud document database."],
        ["Integration status", "Implemented in source; live Gemini/Firebase execution was not verified for this document."],
        ["Environment", "Local Express/Vite development configuration is present; deployed environment is not documented."],
        ["Reason for selection", "SDK usage is evidenced in source; a written provider comparison/selection rationale is not present."],
    ],
    [
        ["Selection factor", "What source evidence establishes"],
        ["Functional fit", "Gemini is called for analysis/chat; finance calculations are deterministic TypeScript."],
        ["Access and cost", "Pricing, quota and billing configuration are not recorded in the workspace."],
        ["Technical fit", "@google/genai SDK is imported by server.ts; package-lock resolution is 3.6.1."],
        ["Security and privacy", "Key is server environment variable; financial prompt fields are sent to Gemini; data notice is absent."],
        ["Reliability", "Errors are caught and returned; timeout/retry/monitoring policy is not implemented in visible source."],
        ["Decision", "Implementation demonstrates use, not a documented comparison or independent provider suitability assessment."],
    ],
    [
        ["ID", "Provider endpoint / operation", "HTTP method", "Purpose", "Status"],
        ["API-01", "Internal /api/simulate", "POST", "Run deterministic financial simulation.", "Implemented in server.ts; runtime test not supplied."],
        ["API-02", "Internal /api/ai/analyze → Gemini models.generateContent SDK operation", "POST internal; provider call SDK-managed", "Return structured decision analysis.", "Implemented in source; live call unverified."],
        ["API-03", "Internal /api/ai/chat → Gemini models.generateContent SDK operation", "POST internal; provider call SDK-managed", "Return conversational financial guidance.", "Implemented in source; live call unverified."],
    ],
    [
        ["Internal route(s) (implemented)", "Method", "Purpose"],
        [
            "GET /api/health; GET /api/download-zip; POST /api/simulate; POST /api/ai/analyze; POST /api/ai/chat",
            "GET / POST",
            "Health/model status, optional archive download, deterministic simulation, Gemini analysis and Gemini chat. Exact handlers are in server.ts.",
        ],
    ],
    [
        ["Step", "Implemented behavior", "Status / evidence"],
        ["1. Capture data", "React holds profile, expense list and active scenario; Google sign-in gates the workspace.", "Implemented: src/App.tsx and AuthScreen.tsx."],
        ["2. Validate data", "Simulation/analysis routes check required fields; chat checks non-empty message; expense/profile service sanitizes and clamps values.", "Implemented checks; comprehensive runtime request schemas are not present."],
        ["3. Call service", "Client calls internal /api/ai routes; server calls Gemini SDK. Firebase SDK calls Firestore directly from client.", "Code present; live calls not verified."],
        ["4. Process result", "Simulation returns computed metrics/comparisons; analysis JSON is parsed and mapped; errors become HTTP/UI errors.", "Implemented in server.ts and App.tsx; no captured response evidence."],
        ["5. Display result", "KPI strip, comparison drawer, AI verdict/notes/alternatives and chat response.", "Implemented components; visual/runtime evidence not supplied."],
        ["6. Review / modify", "User can adjust scenario, preview comparison options and apply AI-suggested scenario fields.", "Implemented in BottomControlDock, ComparePanel and AdvisorPanel."],
        ["7. Save scenario", "Saved simulation snapshots are written to users/{uid}/simulations; chat messages remain in React state.", "Firestore code present; persistence not emulator-tested."],
    ],
    [
        ["Capability", "MSE-2 prototype (actual status)", "Potential ESE enhancement (planned)"],
        ["Third-party API call", "Gemini SDK analyze/chat calls and Firebase SDK integrations exist in source; live service success not verified.", "Provider abstraction, monitoring, rate limits and production resilience."],
        ["Decision support", "Deterministic calculations plus structured Gemini narrative and alternatives.", "Financial-domain evaluations, quality benchmarks and user feedback."],
        ["User profile/data", "Google sign-in; Firestore per-user profile, expenses and saved simulations.", "Consent, export/delete controls, retention policy and privacy assessment."],
        ["Error handling", "Required-field checks and catch/HTTP error paths; no robust retry/fallback.", "Structured redacted logs, retry/timeout policy and observability."],
        ["Deployment", "Express server supports Vite development and serves dist in production mode.", "Document and validate a secure hosting provider, secrets and HTTPS configuration."],
    ],
    [
        ["Risk / limitation", "Impact", "Mitigation / next step"],
        ["Gemini key/model/quota unavailable", "AI analysis/chat cannot complete; model ID availability is not verified here.", "Configure server secret and test current provider model/quota."],
        ["Network/provider dependency", "AI requests may fail; no AI fallback or retry is implemented.", "Add explicit timeout/retry/fallback behavior and communicate failures."],
        ["AI response uncertainty", "Narrative could be incomplete or misleading despite structured output.", "Validate runtime schema, test representative cases and show limitations."],
        ["Financial data exposure", "Prompts include profile, expense and scenario details.", "Minimize prompt fields, disclose transfer and use synthetic demo data."],
        ["Unauthenticated internal API routes", "Source shows no user auth/rate-limit middleware on Express API routes.", "Add server authentication, authorization, input schemas and abuse protection."],
        ["Dependency installation", "Provided npm install screenshot reports a peer-dependency conflict involving Vite/esbuild.", "Reconcile package versions/lockfile and verify a clean install in ESE."],
    ],
    [
        ["Evidence area", "Actual evidence / location"],
        ["Provider selection and justification", "Source shows @google/genai usage; written comparison/rationale not found."],
        ["Official API documentation", "No provider documentation URL is recorded in workspace; team must add the official reference."],
        ["Endpoint and method", "Internal routes and methods: server.ts; Gemini SDK operation is ai.models.generateContent."],
        ["Authentication without secret disclosure", "server.ts reads GEMINI_API_KEY; .env.example contains variable names/placeholders only."],
        ["Successful request and response", "Request/response schemas and handlers in server.ts; no captured live request/response supplied."],
        ["Application-level integration", "src/App.tsx, src/components/drawer/AdvisorPanel.tsx, src/services/firestoreService.ts."],
        ["Error handling / fallback", "server.ts route catches; App.tsx displays AI errors; no offline Gemini fallback implemented."],
        ["Testing outcomes", "No automated test suite or test logs found; this document does not claim a passed end-to-end test."],
        ["Repository / code reference", "server.ts; src/engine/financeMath.ts; src/firebase.ts; firestore.rules; package.json; package-lock.json."],
    ],
]


def paragraphs_in_cell(cell: _Cell) -> list[Paragraph]:
    return list(cell.paragraphs)


def all_paragraphs(document: DocumentType) -> Iterable[Paragraph]:
    yield from document.paragraphs
    for table in document.tables:
        yield from table_paragraphs(table)
    for section in document.sections:
        yield from section.header.paragraphs
        yield from section.footer.paragraphs


def table_paragraphs(table: Table) -> Iterable[Paragraph]:
    seen_cells: set[object] = set()
    for row in table.rows:
        for cell in row.cells:
            cell_element = cell._tc
            if cell_element in seen_cells:
                continue
            seen_cells.add(cell_element)
            yield from cell.paragraphs
            for nested in cell.tables:
                yield from table_paragraphs(nested)


def replace_paragraph_text(paragraph: Paragraph, new_text: str) -> None:
    runs = list(paragraph.runs)
    if not runs:
        if new_text:
            raise RuntimeError("Refusing to add a run to a paragraph without an existing run.")
        return

    old_lengths = [len(run.text) for run in runs]
    total_old = sum(old_lengths)
    if total_old == 0:
        if new_text:
            runs[0].text = new_text
        return

    cursor = 0
    allocated = 0
    for index, (run, old_length) in enumerate(zip(runs, old_lengths)):
        if index == len(runs) - 1:
            end = len(new_text)
        else:
            allocated += old_length
            end = round(len(new_text) * allocated / total_old)
        run.text = new_text[cursor:end]
        cursor = end


def table_shape(document: DocumentType) -> list[tuple[int, int]]:
    return [(len(table.rows), len(table.columns)) for table in document.tables]


def section_layout(document: DocumentType) -> list[tuple[int, ...]]:
    result = []
    for section in document.sections:
        result.append(
            (
                section.page_width,
                section.page_height,
                section.top_margin,
                section.bottom_margin,
                section.left_margin,
                section.right_margin,
                section.header_distance,
                section.footer_distance,
            )
        )
    return result


def paragraph_style_signature(document: DocumentType) -> list[tuple[str, str]]:
    return [
        (
            paragraph.style.style_id,
            paragraph._p.pPr.xml if paragraph._p.pPr is not None else "",
        )
        for paragraph in all_paragraphs(document)
    ]


def run_format_signature(document: DocumentType) -> list[tuple[str, ...]]:
    signature = []
    for paragraph in all_paragraphs(document):
        signature.append(
            tuple(
                run._r.rPr.xml if run._r.rPr is not None else ""
                for run in paragraph.runs
            )
        )
    return signature


def table_format_signature(document: DocumentType) -> list[str]:
    signature: list[str] = []

    def visit(table: Table) -> None:
        signature.append(table._tbl.tblPr.xml if table._tbl.tblPr is not None else "")
        signature.append(table._tbl.tblGrid.xml if table._tbl.tblGrid is not None else "")
        seen_cells: set[object] = set()
        for row in table.rows:
            signature.append(row._tr.trPr.xml if row._tr.trPr is not None else "")
            for cell in row.cells:
                cell_element = cell._tc
                if cell_element in seen_cells:
                    continue
                seen_cells.add(cell_element)
                signature.append(
                    cell_element.tcPr.xml if cell_element.tcPr is not None else ""
                )
                for nested in cell.tables:
                    visit(nested)

    for table in document.tables:
        visit(table)
    return signature


def apply_replacements(document: DocumentType) -> None:
    if len(document.paragraphs) <= max(PARAGRAPHS):
        raise RuntimeError("Template paragraph layout differs from the inspected source.")
    if len(document.tables) != len(TABLES):
        raise RuntimeError(
            f"Expected {len(TABLES)} template tables, found {len(document.tables)}."
        )

    for index, text in PARAGRAPHS.items():
        replace_paragraph_text(document.paragraphs[index], text)

    for table_index, expected_rows in enumerate(TABLES):
        table = document.tables[table_index]
        if len(table.rows) != len(expected_rows):
            raise RuntimeError(f"Unexpected row count in table {table_index}.")
        for row_index, row_values in enumerate(expected_rows):
            if len(table.rows[row_index].cells) != len(row_values):
                raise RuntimeError(
                    f"Unexpected column count in table {table_index}, row {row_index}."
                )
            for column_index, text in enumerate(row_values):
                cell = table.cell(row_index, column_index)
                replace_paragraph_text(cell.paragraphs[0], text)
                for extra in cell.paragraphs[1:]:
                    replace_paragraph_text(extra, "")

    # Replace any remaining project-name references without changing run properties.
    for paragraph in all_paragraphs(document):
        text = paragraph.text
        updated = re.sub(r"fitmate(?:\s+ai)?", "FinWise", text, flags=re.IGNORECASE)
        if updated != text:
            replace_paragraph_text(paragraph, updated)


def visible_text(document: DocumentType) -> str:
    return "\n".join(paragraph.text for paragraph in all_paragraphs(document))


def main() -> None:
    if not TEMPLATE.is_file():
        raise FileNotFoundError(f"Template not found: {TEMPLATE}")

    document = Document(TEMPLATE)
    original_shape = table_shape(document)
    original_layout = section_layout(document)
    original_paragraph_count = len(document.paragraphs)
    original_paragraph_styles = paragraph_style_signature(document)
    original_run_format = run_format_signature(document)
    original_table_format = table_format_signature(document)

    apply_replacements(document)
    document.save(OUTPUT)

    generated = Document(OUTPUT)
    if len(generated.paragraphs) != original_paragraph_count:
        raise RuntimeError("Top-level paragraph count changed.")
    if table_shape(generated) != original_shape:
        raise RuntimeError("Table dimensions changed.")
    if section_layout(generated) != original_layout:
        raise RuntimeError("Page size, margins, or header/footer distances changed.")
    if paragraph_style_signature(generated) != original_paragraph_styles:
        raise RuntimeError("A paragraph style or paragraph formatting property changed.")
    if run_format_signature(generated) != original_run_format:
        raise RuntimeError("A run's character formatting changed.")
    if table_format_signature(generated) != original_table_format:
        raise RuntimeError("A table, row, cell, shading, border, or width property changed.")

    content = visible_text(generated).casefold()
    forbidden = ("fitmate", "fitness", "workout", "exercise", "equipment")
    remaining = [term for term in forbidden if term in content]
    if remaining:
        raise RuntimeError(f"Template-domain terms remain: {remaining}")

    print(f"Created: {OUTPUT}")
    print(f"Top-level paragraphs: {len(generated.paragraphs)}")
    print(f"Tables retained: {len(generated.tables)} ({table_shape(generated)})")
    print(
        "Formatting checks passed: run/paragraph styles, table dimensions/properties, "
        "section layout."
    )
    print("Content check passed: no FitMate/fitness sample text remains.")


if __name__ == "__main__":
    main()
