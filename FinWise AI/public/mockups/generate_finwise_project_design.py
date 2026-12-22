from __future__ import annotations

import re
import os
from pathlib import Path
from typing import Iterable
from zipfile import ZipFile

from docx import Document
from docx.document import Document as DocumentType
from docx.table import _Cell, Table
from docx.text.paragraph import Paragraph


ROOT = Path(__file__).resolve().parent
TEMPLATE = Path(
    r"C:\Users\mail2\Downloads\AI FinWise"
    r"\Sample FitMate_AI_Document_01_Project_Design_and_Solution.docx"
)
OUTPUT = ROOT / "FinWise_Project_Design_and_Solution_Document.docx"


PARAGRAPHS = {
    0: "FINWISE AI",
    1: "AI-Powered Financial Decision-Support Application",
    2: "PROJECT DESIGN & SOLUTION DOCUMENT",
    3: "MSE-2  |  Prototype Development Stage",
    4: "AI Fundamentals & Python Programming  •  KIET University",
    5: (
        "KIET  |  AI Fundamentals & Python Programming\n"
        "Team Name: [Enter team name]\n"
        "Team Members: [Enter names and roll numbers]\n"
        "  Date: [Enter date]"
    ),
    8: "How to use this document",
    9: "This document describes FinWise AI using the project source available in the workspace.",
    10: (
        "Implementation claims are limited to code present in the MSE-2 workspace. User research, interviews, "
        "competitor studies and live-service test evidence were not found and must not be inferred."
    ),
    11: (
        "Keep the MSE-2 prototype scope distinct from the ESE target. The current workspace is a TypeScript "
        "application; it does not contain a Python calculation module."
    ),
    12: "Architecture diagrams and data entities below reflect the current code where implemented; future capabilities are labelled as ESE plans.",
    13: "Executive Summary",
    14: (
        "FinWise AI is a financial decision-support prototype for students and young professionals. Users can "
        "maintain an income and savings baseline, record expenses and recurring commitments, and model a proposed "
        "purchase as an EMI, one-time cost or subscription. The application calculates 12-month cash-flow "
        "projections, financial-health metrics and alternative funding comparisons using deterministic "
        "TypeScript logic. An optional Gemini integration generates plain-language analysis and follow-up chat. "
        "Firebase Authentication and Cloud Firestore support sign-in and per-user profile, expense and saved "
        "simulation records. The user reviews the information and remains the final decision-maker."
    ),
    15: (
        "The MSE-2 source implements a focused workflow: sign in with Google, establish a financial profile, "
        "review or edit expenses, configure a decision scenario, inspect projections and funding comparisons, "
        "request AI explanation, and save a scenario snapshot. The application calculations are implemented in "
        "src/engine/financeMath.ts and the AI routes in server.ts. Although the project brief describes Python "
        "calculations, no Python calculation module or requirements.txt exists in the inspected workspace; "
        "calculations currently use TypeScript."
    ),
    16: "Background and Context",
    17: (
        "Students and young adults may have income, expenses, subscriptions, savings goals and repayment "
        "commitments spread across different records or informal estimates. That can make it difficult to see how "
        "a new purchase, EMI or recurring subscription could change monthly surplus, savings and future cash flow. "
        "FinWise brings these inputs into one scenario-planning workflow. This problem framing comes from the "
        "project brief; primary research results were not found in the repository."
    ),
    18: (
        "FinWise is an educational financial decision-support prototype. Its calculations are estimates based on "
        "user-entered assumptions; AI-generated explanations may be incomplete or incorrect. It does not provide "
        "certified financial, tax or investment advice, does not guarantee outcomes, and does not replace a qualified "
        "professional. The user alone decides whether to act."
    ),
    19: "Problem Definition",
    20: "Target problem",
    21: (
        "Students and young professionals can find it difficult to understand how purchases, subscriptions, EMIs "
        "and other financial commitments may affect future cash flow and savings goals. Fragmented financial "
        "information makes it harder to compare alternatives and reason about repayment timelines."
    ),
    22: "Who experiences the problem?",
    23: "Primary users: students and young professionals evaluating everyday purchases or recurring financial commitments.",
    24: (
        "Secondary stakeholders: educators or project reviewers interested in financial literacy. The current "
        "application does not implement a separate educator or advisor role."
    ),
    25: "Problem context",
    26: "User Research Summary and Evidence",
    27: (
        "The project brief describes a financial-planning problem, but no interview, survey, participant count, "
        "competitor review or research findings were found in the workspace. Do not report the project framing as "
        "validated user research. Before submission, add the team's actual research method, dates, participant "
        "count, anonymized results and consent-aware evidence."
    ),
    29: "Research evidence to attach",
    30: "Interview or survey questions and collection dates, if research was conducted.",
    31: "Anonymized response summary and actual participant count; exclude unnecessary personal financial details.",
    32: "Empathy map describing what target users say, think, do and feel, based on collected evidence.",
    33: "Explain how evidenced findings informed the financial problem statement and prototype choices.",
    34: "Include representative observations only when recorded and consented to; none were supplied in the workspace.",
    35: "Proposed Solution",
    36: (
        "FinWise AI combines a user-entered financial baseline with expense tracking and decision scenarios. "
        "Its implemented finance engine models one-time purchases, EMIs and recurring subscriptions over 12 months "
        "and compares alternative funding strategies. Gemini can produce a structured explanation and conversational "
        "follow-up. The app presents results for user review; it does not execute payments or make a decision for the user."
    ),
    37: "Proposed core workflow",
    39: "Proposed solution statement",
    40: "Novelty and Differentiation",
    41: (
        "The prototype's distinguishing workflow, as implemented, places a deterministic 12-month cash-flow "
        "simulation, funding-strategy comparison and optional AI explanation in one interactive financial "
        "observatory. This is a description of the project's feature combination, not a claim that competing "
        "products lack these capabilities. No competitor analysis was found in the workspace."
    ),
    43: "Competitor research required",
    44: (
        "For the final submission, compare at least three relevant budgeting or personal-finance products using "
        "verified public information or hands-on exploration. Record product, observed feature, source/date, "
        "opportunity and how FinWise differs. No such comparison is included in the repository."
    ),
    45: "Feasibility of the Concept",
    46: "Technical feasibility",
    47: (
        "The codebase already contains a React/TypeScript frontend, Express server, deterministic finance engine, "
        "Firebase client services and Gemini SDK integration. That makes a financial scenario-planning vertical "
        "slice technically feasible and partially implemented. Important gaps remain: the requested Python "
        "calculation layer is not present; no README or project tests were found; live Gemini/Firebase behavior "
        "and deployment are not verified; and API route authentication/rate limiting are not visible in server.ts."
    ),
    48: "Social and Business Impact",
    49: (
        "FinWise is intended to help users make financial trade-offs more understandable by showing modeled "
        "cash-flow effects and alternatives. Potential educational value includes improved awareness of recurring "
        "costs, repayment commitments and savings buffers. These are intended outcomes, not measured or guaranteed "
        "behavioral or financial results; evaluation evidence was not supplied."
    ),
    51: "Problem–Solution Fit",
    52: (
        "A problem–solution fit claim requires a traceable link between a researched user need, an implemented "
        "feature and user feedback. The source demonstrates expense entry, scenario simulation, comparisons and "
        "AI explanation, but the workspace contains no user-research or acceptance-test evidence. Feature presence "
        "alone does not establish fit."
    ),
    54: "Example user story",
    56: "Example acceptance criteria",
    57: "The user can enter or update monthly income, irregular allowance, current savings and an emergency-fund goal.",
    58: "The user can add, categorize, activate/deactivate and remove expenses or recurring commitments.",
    59: "The user can configure a one-time purchase, EMI or subscription with cost, down payment, tenure, APR and timing where applicable.",
    60: "The finance engine returns 12 monthly projections, financial-health metrics and alternative funding comparisons for valid inputs.",
    61: "The user can inspect health index, savings/cash-flow measures, emergency runway and minimum projected balance.",
    62: "The user can preview a comparison option or apply a supported AI-suggested scenario without losing final control.",
    63: "The signed-in user can save a simulation snapshot and view or delete saved snapshots from profile/history.",
    64: "Missing required API payload fields receive an error response; no comprehensive input-schema validation or live test result is claimed.",
    66: "SOLUTION ARCHITECTURE",
    67: "Architecture Overview",
    68: (
        "FinWise's implemented architecture consists of a React/Three.js client, an Express/TypeScript server, "
        "a shared deterministic finance engine, Firebase Authentication and Firestore accessed from the client, "
        "and a server-side Gemini SDK integration. The client manages the profile, expenses, scenario and user "
        "interface. The finance engine calculates projections and comparisons; Express exposes internal routes "
        "and invokes Gemini for optional narrative analysis and chat."
    ),
    70: "Architectural goals",
    71: "Support the implemented profile → expense → scenario → projection/comparison → review → save workflow.",
    72: "Model income, existing expenses/subscriptions, savings, purchase cost, EMI/recurring commitments and repayment timeline.",
    73: "Keep deterministic financial calculations distinct from Gemini-generated explanation.",
    74: "Validate required route payloads and Firestore writes; strengthen complete runtime validation as future work.",
    75: "Keep GEMINI_API_KEY on the server and use Firestore security rules for authenticated user-owned records.",
    76: "Separate the current MSE-2 implementation from security, evaluation and product extensions planned for ESE.",
    77: "System Context",
    78: "The system context identifies the user and external services interacting with the implemented FinWise application.",
    80: "High-Level System Architecture",
    82: (
        "The diagrams retain the template's ASCII layout and are relabelled to match source code. The app uses "
        "Firebase Auth/Firestore directly from the client; internal JSON routes are handled by Express; the "
        "server-side Google GenAI SDK calls Gemini. Local development uses Vite middleware. Production static "
        "serving is coded when dist exists, but no hosting provider or deployment was verified."
    ),
    83: "Component Architecture",
    85: "Separation of responsibilities",
    86: "The Gemini credential is read by server.ts from GEMINI_API_KEY; never publish secret values.",
    87: "financeMath.ts owns deterministic EMI, projection, health-score and comparison calculations.",
    88: "Gemini generates explanatory text; it does not replace the deterministic calculation or user decision.",
    89: "Firestore stores user profile, expenses and simulation snapshots under user-scoped paths.",
    90: "React components implement authentication/data loading and AI request states; live UX behavior still needs testing.",
    91: "End-to-End Application Workflow",
    93: "Workflow explanation",
    95: "AI Integration Architecture",
    97: "AI and application responsibility",
    98: "Prototype Architecture vs ESE Target Architecture",
    100: "MSE-2 prototype vertical slice",
    101: "Deployment Architecture — Current Code and Target",
    103: (
        "The repository configures an Express server on port 3000 by default. In development, server.ts attaches "
        "Vite middleware; in production, it serves dist when that directory exists. The browser directly uses "
        "Firebase Auth/Firestore client SDKs; Express uses the server-side Gemini SDK and GEMINI_API_KEY. No cloud "
        "hosting provider, deployed environment or HTTPS setup was identified. A secure hosted deployment with "
        "managed secrets and monitoring is ESE work, not a verified MSE-2 deployment."
    ),
    104: "Security, Privacy and Responsible-Use Architecture",
    106: "Architecture Decisions and Open Questions",
    108: "Architecture Risks and Mitigations",
    109: "Conclusion",
    110: (
        "This document describes FinWise AI as represented by the workspace: a TypeScript financial simulation "
        "application with React UI, Express routes, Firebase user-scoped persistence and optional Gemini "
        "explanations. Source code is not proof of a successful live deployment or tested provider interaction. "
        "The actual calculation module is TypeScript, despite the project brief's Python-based description. "
        "Research evidence, automated tests, live-service verification and deployment details remain to be added "
        "where completed. ESE work should address the explicitly identified security, validation and evaluation gaps."
    ),
    111: "Submission Declaration",
    112: (
        "We confirm that research, implementation status, prototype evidence and technical claims in this "
        "submission reflect work actually completed by our team. Unverified runtime behavior, missing evidence "
        "and future ESE functionality are identified as such."
    ),
    113: "Team representative: [Enter representative name]",
    114: "Date: [Enter date]",
}


TABLES: list[list[list[str]]] = [
    [[
        "Purpose of this document / This document describes FinWise AI's response to a financial-planning "
        "decision-support problem, its implemented MSE-2 workflow, architecture, data entities, technology layers, "
        "risks and ESE direction. It is grounded in the supplied project code. It does not claim that unverified "
        "research, live integrations, tests or deployments have been completed."
    ]],
    [
        ["Field", "Details"],
        ["Project title", "FinWise AI — AI-Powered Financial Decision-Support Application"],
        ["Document", "Project Design & Solution Architecture"],
        ["Assessment stage", "MSE-2 — Prototype Development Stage"],
        ["Team", "[Enter team name] — [Enter names and roll numbers]"],
    ],
    [[
        "MSE-2 scope / The workspace implements a financial profile, expense management, scenario configuration, "
        "deterministic 12-month simulation/comparison, optional Gemini analysis/chat, Google sign-in and Firestore "
        "persistence. Python calculations, research validation, live-service test evidence and production deployment "
        "are not present or verified. Expanded analytics, security hardening, evaluation and deployment are ESE targets."
    ]],
    [
        ["Context dimension", "FinWise input / model", "Potential user difficulty"],
        ["Income and disposable cash flow", "Monthly income plus a modeled portion of irregular allowance.", "A purchase can reduce monthly surplus available for other goals."],
        ["Existing expenses and subscriptions", "Categorized active recurring and non-recurring expenses.", "Fragmented commitments can obscure total baseline spending."],
        ["EMIs and recurring commitments", "Existing EMI category and proposed EMI/subscription scenario.", "New installments may increase monthly commitment load."],
        ["Savings and financial goals", "Current savings, monthly savings target and emergency-goal months.", "Upfront costs can reduce savings buffer or emergency runway."],
        ["Proposed purchase cost", "Total cost and down payment for scenario presets or edited scenario.", "Different funding choices create different upfront and total costs."],
        ["Repayment and timeline impact", "Tenure, annual interest rate and scenario start month; 12-month projection.", "Interest, timing and duration change projected balances."],
    ],
    [
        ["Research theme to investigate", "Question to ask", "Evidence to capture"],
        ["Income and cash-flow planning", "How do you currently estimate disposable income before a major purchase?", "Interview/survey summary; no findings in workspace."],
        ["Expenses and subscriptions", "How do recurring bills and subscriptions affect your monthly budget decisions?", "Anonymized responses and actual participant count."],
        ["EMI and repayment choices", "What information do you use to compare upfront payment and installments?", "Observed decision factors; no research results supplied."],
        ["Savings and goals", "How do you account for savings or emergency goals when considering a purchase?", "Themes with dates and method."],
        ["Purchase comparison", "Which alternatives would help you decide whether and when to buy?", "Validated user needs and scenario examples."],
        ["Financial explanations", "What makes a financial projection understandable and trustworthy to you?", "Quotes only with consent; remove identifying details."],
    ],
    [
        ["Step", "User / system activity", "Expected result"],
        ["1. Profile", "User signs in and establishes income, savings, currency and emergency-goal baseline.", "Baseline is held in the UI and profile is stored in Firestore."],
        ["2. Existing expenses", "User reviews, adds, categorizes or toggles expenses/recurring commitments.", "Active expense list informs the calculation."],
        ["3. Decision scenario", "User chooses or edits a one-time, EMI or subscription scenario.", "Cost, down payment, tenure, APR and timing are represented."],
        ["4. Calculation / comparison", "TypeScript finance engine projects balances and evaluates funding alternatives.", "12-month projections, metrics and comparisons are returned."],
        ["5. AI explanation / review", "Optional Gemini analysis/chat explains the computed scenario; user can adjust or preview alternatives.", "User reviews context and remains in control; AI is not the calculator of record."],
        ["6. Save / track", "User saves a simulation snapshot to the account.", "Snapshot is available in Profile / History when Firestore operation succeeds."],
    ],
    [[
        "FinWise AI / An educational financial decision-support prototype that combines user-entered financial "
        "baselines and commitments with deterministic scenario simulation, alternative comparison and optional "
        "AI-generated plain-language explanations, so users can explore possibilities and make their own decisions."
    ]],
    [
        ["Dimension", "Common approach to investigate", "FinWise implemented direction"],
        ["Cash-flow planning", "A budget may summarize past or current spending.", "Project baseline and scenario balances across 12 months."],
        ["Commitments", "Subscriptions and expenses may be tracked separately from a proposed purchase.", "Combine active expenses with one-time, EMI or subscription scenarios."],
        ["Purchase alternatives", "A single quoted payment may hide upfront, interest or timing trade-offs.", "Compare full upfront, short EMI, current plan and delayed purchase."],
        ["User control", "A recommendation may be presented without clear assumptions.", "User adjusts inputs, reviews alternatives and chooses whether to act."],
        ["Explanation", "Numerical outcomes can be difficult to interpret.", "Optional Gemini narrative uses deterministic metrics as prompt context."],
    ],
    [
        ["Capability", "MSE-2 prototype scope (source present)", "ESE extension (planned)"],
        ["Profile and goals", "Profile fields for income, irregular allowance, savings, savings target, currency and emergency-goal months.", "More complete profile, consent and user data controls."],
        ["Expenses and commitments", "Firestore expenses with categories, recurring flag, active toggle and amount.", "Import/recurring schedules, richer history and verified financial sources."],
        ["Scenario simulation", "One-time, EMI and subscription assumptions with 12-month projections.", "More scenario types, configurable assumptions and evaluation."],
        ["Comparison", "Four funding strategies evaluated by deterministic metrics.", "Broader alternatives and user-tested explanations."],
        ["AI guidance", "Gemini analyze/chat routes and structured analysis mapping are in source; live calls not verified.", "Runtime schema validation, privacy notice, evaluation and provider resilience."],
        ["Persistence", "Firebase Auth and Firestore profile/expenses/simulation snapshots.", "Data export/deletion, retention and operational backups."],
    ],
    [
        ["Stakeholder", "Potential value (not measured)", "Possible measure for validation"],
        ["Students / young professionals", "View modeled consequences of purchases and recurring commitments.", "Task completion, comprehension and user-rated usefulness."],
        ["Financial literacy educators", "A demonstration tool for discussing assumptions and trade-offs.", "Facilitator feedback and reviewed learning outcomes."],
        ["Project team", "Experience building an interactive simulation and AI-integrated workflow.", "Working source-backed vertical slice and reproducible tests."],
    ],
    [[
        "Responsible-use boundary / FinWise AI is an educational financial decision-support prototype. It does "
        "not provide certified financial, tax or investment advice, does not guarantee financial outcomes and "
        "does not execute financial transactions. Calculations depend on user-provided assumptions and may omit "
        "real-world factors; AI-generated explanations may be inaccurate or incomplete. The user remains the sole "
        "final decision-maker. Users should consult an appropriately qualified professional for consequential "
        "financial, tax, investment or debt decisions."
    ]],
    [
        ["User problem / need", "FinWise feature in source", "Expected value (not guaranteed)", "Validation evidence required"],
        ["Hard to see monthly cash-flow effect", "12-month baseline and simulated projections.", "A visible estimate of scenario impact.", "Run and inspect representative financial test cases."],
        ["Existing spending is fragmented", "Expense and subscription list, categories and active toggles.", "Model commitments together with a proposed scenario.", "User task test with varied expense categories."],
        ["EMI and upfront choices are difficult to compare", "Funding comparisons include upfront/monthly cost, interest and health score.", "Side-by-side trade-offs for review.", "Check calculations against independently calculated examples."],
        ["Savings buffer and timeline matter", "Emergency runway, thresholds, minimum projected balance and start month.", "Surface modeled buffer effects and timing.", "Test upfront and delayed scenarios at multiple balances."],
        ["Numbers need explanation", "Optional structured Gemini analysis and chat.", "Plain-language interpretation when service responds.", "Validate representative outputs and disclose provider limitations."],
    ],
    [[
        "User story / As a student or young professional, I want to enter my income, existing expenses, savings "
        "goals and a proposed purchase or EMI so that FinWise can show estimated cash-flow projections and compare "
        "alternatives, helping me make my own informed decision."
    ]],
    [[
        "Purpose / This document explains the FinWise AI system context, implemented component layers, user "
        "workflow, data movement, Firestore entities, AI integration boundary, current deployment code and ESE "
        "target. It distinguishes source-backed MSE-2 features from unverified runtime behavior and future work."
    ]],
    [[
        "Architecture principle / Separate the React experience, deterministic financial calculations, Express "
        "routes, Gemini narrative service and Firebase client persistence. Keep the financial engine and user "
        "decision distinct from AI-generated text; protect server credentials and accurately label unverified or planned behavior."
    ]],
    [[
        "                 +---------------------------+\n"
        "                 |      Student / User       |\n"
        "                 | profile, expenses, EMI    |\n"
        "                 +-------------+-------------+\n"
        "                               |\n"
        "                               v\n"
        "                 +---------------------------+\n"
        "                 |        FINWISE AI         |\n"
        "                 | financial decision support|\n"
        "                 +---+-------------------+---+\n"
        "                     |                   |\n"
        "                     v                   v\n"
        "          +------------------+  +----------------------+\n"
        "          | Application Data |  | Google Gemini API    |\n"
        "          | profile/expenses |  | analysis / chat      |\n"
        "          | scenario records |  | explanation          |\n"
        "          +------------------+  +----------------------+\n"
    ]],
    [
        ["Actor / system", "Interaction with FinWise", "Boundary / responsibility"],
        ["Student / young adult", "Enters baseline, expenses and purchase scenario; reviews projections and saves scenario.", "Makes the final decision; calculations are estimates."],
        ["FinWise application", "Validates required inputs, calculates cash flow, compares options and presents results.", "Owns deterministic application logic and user experience."],
        ["Google Gemini service", "Receives financial context for optional analysis or chat and returns generated text.", "Does not own financial records or the user's decision; response may be inaccurate."],
        ["Firebase Auth / Firestore", "Google sign-in and user-scoped profile, expense and simulation persistence.", "Access governed by Firebase configuration and firestore.rules."],
    ],
    [[
        "+--------------------------------------------------------------+\n"
        "|                       PRESENTATION LAYER                     |\n"
        "|  3D Observatory | Expenses & Subs | Compare / Advisor       |\n"
        "|  Profile/History | Scenario Controls | Sign-in UI            |\n"
        "+-------------------------------+------------------------------+\n"
        "                                | HTTPS / JSON requests\n"
        "+-------------------------------v------------------------------+\n"
        "|                    EXPRESS / APPLICATION LAYER              |\n"
        "|  API Routes | Request Checks | Gemini SDK Client            |\n"
        "|  Scenario / AI Orchestration | Vite middleware in dev       |\n"
        "+----------------------+------------------------+--------------+\n"
        "                       |                        |\n"
        "                       v                        v\n"
        "+-----------------------------+     +--------------------------+\n"
        "| FINANCIAL ENGINE            |     | FIREBASE CLIENT SERVICES |\n"
        "| EMI + 12-month projections  |     | Auth / Firestore SDK     |\n"
        "| Health + option comparisons |     | Profile / expenses       |\n"
        "| TypeScript financeMath.ts   |     | Saved simulations        |\n"
        "+--------------+--------------+     +------------+-------------+\n"
        "               |                                 |\n"
        "               v                                 v\n"
        "       +-------------------+              +---------------+\n"
        "       | Google Gemini API |              | Cloud         |\n"
        "       | server-side SDK   |              | Firestore     |\n"
        "       +-------------------+              +---------------+\n"
    ]],
    [
        ["Component", "Main responsibility", "Inputs", "Outputs", "MSE-2 status in workspace"],
        ["React user interface", "Financial profile, expenses, scenario dock, observatory, comparison, advisor and history panels.", "User actions and application state.", "Screens, controls, metrics and user requests.", "Implemented in src/components and src/App.tsx."],
        ["Profile / expense state", "Initialize defaults, subscribe to user records and update current application state.", "Firebase auth user and Firestore snapshots.", "Profile, expenses and simulation history in UI state.", "Implemented; requires Firebase configuration and authenticated account."],
        ["Scenario engine", "Calculate EMI, baseline/simulated monthly balances, health metrics and four comparisons.", "Profile, expenses and scenario.", "Projections, metrics and comparisons.", "Implemented in src/engine/financeMath.ts; not a Python module."],
        ["Express application routes", "Health, archive, simulation, Gemini analysis and chat endpoints.", "JSON requests and server environment.", "JSON result, file download or HTTP error.", "Implemented in server.ts; live execution not verified."],
        ["Gemini adapter / prompt", "Call @google/genai using server-side key and map structured analysis/chat.", "Financial context, deterministic metrics and chat question.", "Structured analysis or reply text.", "Source implemented; no live response evidence supplied."],
        ["Firebase data service", "Create/read/update/delete profile, expense and simulation documents.", "Authenticated UID and typed application records.", "Firestore documents, subscriptions and batch updates.", "Implemented in src/services/firestoreService.ts."],
        ["Firestore rules", "Restrict verified owner records and validate document fields and bounds.", "Auth claims, document paths and requested data.", "Allow/deny database operation.", "Rules present in firestore.rules; no emulator test evidence found."],
        ["Testing / diagnostics", "TypeScript no-emit check script and surfaced API/Firestore errors.", "TypeScript diagnostics and caught runtime errors.", "Build/type-check status or user-facing error.", "No project test files or test runner found."],
    ],
    [[
        "START\n"
        "  |\n"
        "  v\n"
        "Open FinWise\n"
        "  |\n"
        "  v\n"
        "Sign in / Baseline -----> Enter Scenario\n"
        "  |                                  |\n"
        "  +----------------+-----------------+\n"
        "                   v\n"
        "          Review Expenses\n"
        "     (income, bills, savings, cost, EMI)\n"
        "                   |\n"
        "                   v\n"
        "          Validate Required Inputs\n"
        "             /           \\\n"
        "         Invalid         Valid\n"
        "           |               |\n"
        "     Show field errors     v\n"
        "                    Run financial simulation\n"
        "                             |\n"
        "                             v\n"
        "                    Compare purchase options\n"
        "                             |\n"
        "                             v\n"
        "                    Optional Gemini explanation\n"
        "                       /           \\\n"
        "                  Error          Success\n"
        "                    |                |\n"
        "              Show clear error      v\n"
        "                               Display results\n"
        "                                     |\n"
        "                                     v\n"
        "                              User reviews options\n"
        "                                     |\n"
        "                                     v\n"
        "                              User makes decision\n"
        "                                     |\n"
        "                                     v\n"
        "                              Save snapshot\n"
        "                                     |\n"
        "                                     v\n"
        "                              View saved scenarios\n"
        "                                     |\n"
        "                                    END"
    ]],
    [
        ["Step", "System activity", "Design consideration"],
        ["Profile / baseline", "Read or edit income, currency, savings and emergency-goal fields.", "User-entered values; Firestore owner rules apply."],
        ["Existing commitments", "Include active recurring and non-recurring expense items in baseline calculation.", "Current engine applies a 45% monthly estimate to non-recurring items."],
        ["Scenario construction", "Build one-time, EMI or subscription input with applicable cost, down payment, tenure, APR and start month.", "Inputs are client state; API routes have required-field checks, not full schema validation."],
        ["Financial calculation", "Compute deterministic projections, financial-health metrics and comparisons.", "Simulation is TypeScript logic, not a model-generated result."],
        ["AI explanation", "Send financial context and deterministic metrics to Gemini through Express.", "Minimize data; no detailed transfer notice or complete output validation found."],
        ["Review / adjustment", "Display verdict, notes, alternatives and chat; user can preview/apply supported changes.", "AI output is informational; user controls action."],
        ["Snapshot persistence", "Write scenario metrics to users/{uid}/simulations.", "Client Firestore operation subject to rules; live save not tested here."],
    ],
    [[
        "User submits decision scenario\n"
        "              |\n"
        "              v\n"
        "      Express AI analysis / chat\n"
        "              |\n"
        "       Check required inputs\n"
        "              |\n"
        "              v\n"
        "       Run finance simulation\n"
        "              |\n"
        "              v\n"
        "       Google GenAI SDK  <---- server key\n"
        "              |\n"
        "              v\n"
        "       Receive Gemini reply\n"
        "              |\n"
        "              v\n"
        "       Parse / map analysis\n"
        "          /             \\\n"
        "      Invalid           Valid\n"
        "        |                 |\n"
        "  Return API error       v\n"
        "  Show UI error   Map / parse response\n"
        "                          |\n"
        "                          v\n"
        "                  Display to user for review"
    ]],
    [
        ["Responsibility", "Owned by"],
        ["Input capture and client state", "FinWise React application."],
        ["Deterministic cash-flow and EMI calculation", "TypeScript financeMath.ts; not Gemini."],
        ["Natural-language financial explanation / chat", "Gemini service via server-side @google/genai SDK, when configured and available."],
        ["Response parsing and mapping", "Express server; complete runtime schema/content validation is not implemented."],
        ["Firestore access control", "Firebase client SDK plus firestore.rules for verified user-owned records."],
        ["Final choice and action", "User; FinWise does not initiate payments or decide on a purchase."],
    ],
    [
        ["Area", "MSE-2 prototype (actual code)", "ESE target application (planned)"],
        ["User management", "Google sign-in through Firebase Auth; per-user document initialization.", "Review auth lifecycle, session controls and privacy consent."],
        ["Frontend", "React UI with 3D scene, expenses, comparison, advisor and profile/history.", "Accessibility, responsive/device testing and usability refinement."],
        ["Backend", "Node/Express server with internal routes and Vite dev middleware.", "Authenticated, versioned API with complete schemas and operational controls."],
        ["Financial calculation", "TypeScript EMI and 12-month cash-flow simulation with option comparison.", "Independent validation, edge-case tests and documented assumptions."],
        ["Database", "Firestore users, expenses and simulations subcollections; rules file present.", "Emulator/security-rule tests, retention and data export/deletion."],
        ["AI integration", "Gemini analysis/chat SDK calls are in source; live operation unverified.", "Consent, provider resilience, output evaluation and documented model availability."],
        ["Saved history", "Simulation snapshots saved/listed/deleted through Firestore service.", "Richer history, auditability and user-controlled retention."],
        ["Security", "Rules enforce verified owner data access; server AI API has no visible auth/rate limit.", "Server-side auth, rate limits, privacy review and monitoring."],
        ["Deployment", "Local server default and production static-serving branch are coded.", "Verified hosting, HTTPS, managed secrets, backup and operations guide."],
    ],
    [[
        "Recommended MSE-2 demonstration / Use synthetic financial data to sign in, review a profile and expenses, "
        "configure an EMI or one-time purchase, inspect the deterministic 12-month projection and funding comparisons, "
        "optionally request Gemini analysis when credentials/model access are available, then save and reopen the "
        "scenario snapshot. Capture evidence only after each service and result is actually verified."
    ]],
    [[
        "                 STUDENT BROWSER / CLIENT\n"
        "                          |\n"
        "                     HTTPS / SDK\n"
        "                          |\n"
        "                          v\n"
        "                FINWISE WEB CLIENT\n"
        "                          |\n"
        "                   Express API call\n"
        "                          |\n"
        "                          v\n"
        "                   EXPRESS SERVER\n"
        "                    /          \\\n"
        "                   v            v\n"
        "       FIREBASE SDK (direct)  GEMINI API\n"
        "                   \\\\          /\n"
        "                    \\\\        /\n"
        "                  logs / monitoring\n"
    ]],
    [
        ["Area", "Architecture requirement / current status"],
        ["Secrets", "GEMINI_API_KEY is read from the server environment; .env* is excluded by .gitignore. Do not include secret values."],
        ["Data minimization", "Gemini prompt includes profile name, financial baseline, active expenses/subscription labels and scenario; minimize sensitive detail and disclose transfer."],
        ["Transport", "No production HTTPS deployment was identified; configure and verify HTTPS before hosting."],
        ["Input handling", "Some route required-field checks and Firestore sanitization/clamping exist; complete runtime schemas remain future work."],
        ["AI output", "Analysis requests a response schema and maps JSON; validate all returned content before relying on it."],
        ["Error messages / API access", "Express catches service/parse errors; audit responses, and note no auth/rate-limit middleware is visible for internal routes."],
        ["Financial safety", "Educational decision support only; no certified financial, tax or investment advice or guaranteed outcomes; user decides."],
        ["Testing data", "Default profile/expense data is sample data in src/data/defaultState.ts; use synthetic records for demonstrations."],
    ],
    [
        ["Decision area", "Current workspace decision / evidence", "ESE follow-up or confirmation"],
        ["Client type", "React web application; full-viewport browser experience.", "Test target browsers, mobile layout and accessibility."],
        ["Frontend framework", "React 19.x, TypeScript, Vite, Tailwind CSS and Three.js are used.", "Rationale/competitor benchmark is not documented."],
        ["Backend", "Node.js/Express TypeScript server, internal routes and Vite dev middleware; not Python/FastAPI.", "Project brief says Python calculations; align requirement or implement/justify a Python service. Add route auth/rate limits."],
        ["Calculation ownership", "src/engine/financeMath.ts is deterministic TypeScript imported by client and server.", "Document assumptions and verify calculations with tests."],
        ["Database", "Firebase Cloud Firestore via Firebase JavaScript SDK; users/{uid}/expenses and /simulations.", "Test rules with emulator; define retention/export/delete behavior."],
        ["AI provider", "@google/genai SDK; model ID gemini-4-hydrogen in source; key via GEMINI_API_KEY.", "Verify current model availability, cost, terms and privacy."],
        ["Hosting", "Development Vite middleware; production serves dist if present; provider not specified.", "Select host, HTTPS and managed secret deployment."],
    ],
    [
        ["Risk", "Impact", "Mitigation"],
        ["Gemini key/model/quota unavailable", "AI explanation/chat may fail even when deterministic simulation works.", "Verify current model and quotas; surface error clearly and keep core calculation independent."],
        ["AI explanation is inaccurate", "User may misunderstand a financial outcome or alternative.", "Validate output, show assumptions/disclaimer and evaluate representative scenarios."],
        ["Input or calculation edge cases", "Projection could be misleading for unusual/inconsistent values.", "Add complete validation and unit tests against independently computed examples."],
        ["Access-control gaps", "Internal routes lack visible auth/rate limits; Firestore misconfiguration could block or mis-scope user records.", "Add API auth and rate limits; test Firestore rules/configuration with the emulator."],
        ["Financial data sent to AI", "Profile and expense context may expose sensitive information to a provider.", "Minimize fields, disclose transfer, use synthetic data and review retention/consent."],
        ["Project brief and source differ", "Assessment may expect Python while current code implements TypeScript.", "Resolve with instructor/team; update implementation or align project requirement and documentation."],
    ],
]


DIAGRAM_TABLES = {15, 17, 19, 21, 25}


def all_paragraphs(document: DocumentType) -> Iterable[Paragraph]:
    yield from document.paragraphs

    def visit(table: Table) -> Iterable[Paragraph]:
        seen_cells: set[object] = set()
        for row in table.rows:
            for cell in row.cells:
                cell_element = cell._tc
                if cell_element in seen_cells:
                    continue
                seen_cells.add(cell_element)
                yield from cell.paragraphs
                for nested in cell.tables:
                    yield from visit(nested)

    for table in document.tables:
        yield from visit(table)

    for section in document.sections:
        yield from section.header.paragraphs
        yield from section.footer.paragraphs


def replace_paragraph_text(paragraph: Paragraph, new_text: str) -> None:
    runs = list(paragraph.runs)
    if not runs:
        if new_text:
            raise RuntimeError("Cannot replace non-empty text in a paragraph with no runs.")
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
    return [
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
        for section in document.sections
    ]


def paragraph_style_signature(document: DocumentType) -> list[tuple[str, str]]:
    return [
        (
            paragraph.style.style_id,
            paragraph._p.pPr.xml if paragraph._p.pPr is not None else "",
        )
        for paragraph in all_paragraphs(document)
    ]


def run_format_signature(document: DocumentType) -> list[tuple[str, ...]]:
    return [
        tuple(run._r.rPr.xml if run._r.rPr is not None else "" for run in paragraph.runs)
        for paragraph in all_paragraphs(document)
    ]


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


def replace_remaining_branding(document: DocumentType) -> None:
    for paragraph in all_paragraphs(document):
        updated = re.sub(r"fitmate(?:\s+ai)?", "FinWise AI", paragraph.text, flags=re.I)
        if updated != paragraph.text:
            replace_paragraph_text(paragraph, updated)


def apply_replacements(document: DocumentType) -> dict[int, int]:
    if len(document.paragraphs) != 115:
        raise RuntimeError(f"Unexpected template paragraph count: {len(document.paragraphs)}")
    if len(document.tables) != len(TABLES):
        raise RuntimeError(f"Expected {len(TABLES)} tables, got {len(document.tables)}.")

    for index, text in PARAGRAPHS.items():
        replace_paragraph_text(document.paragraphs[index], text)

    original_diagram_lines: dict[int, int] = {}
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
                paragraph = table.cell(row_index, column_index).paragraphs[0]
                if table_index in DIAGRAM_TABLES:
                    original_lines = paragraph.text.split("\n")
                    updated_lines = text.split("\n")
                    original_diagram_lines[table_index] = len(original_lines)
                    if len(updated_lines) != len(original_lines):
                        raise RuntimeError(
                            f"Diagram table {table_index} line count changed: "
                            f"{len(original_lines)} -> {len(updated_lines)}."
                        )
                    fitted_lines = []
                    for line_number, (old_line, new_line) in enumerate(
                        zip(original_lines, updated_lines), start=1
                    ):
                        if len(new_line) > len(old_line):
                            raise RuntimeError(
                                f"Diagram table {table_index}, line {line_number} "
                                f"overflows template width ({len(new_line)} > {len(old_line)}): "
                                f"{new_line!r}"
                            )
                        fitted_lines.append(new_line.ljust(len(old_line)))
                    text = "\n".join(fitted_lines)
                replace_paragraph_text(paragraph, text)

    replace_remaining_branding(document)
    return original_diagram_lines


def visible_text(document: DocumentType) -> str:
    return "\n".join(paragraph.text for paragraph in all_paragraphs(document))


def preserve_untouched_package_parts() -> None:
    modified_parts = {
        "word/document.xml",
        "word/header1.xml",
        "word/footer1.xml",
    }
    staged = OUTPUT.with_name(f"{OUTPUT.stem}.staged.docx")
    with ZipFile(TEMPLATE, "r") as original, ZipFile(OUTPUT, "r") as generated:
        original_info = {item.filename: item for item in original.infolist()}
        generated_names = set(generated.namelist())
        if generated_names != set(original_info):
            raise RuntimeError("The generated package parts differ from the template.")

        with ZipFile(staged, "w") as merged:
            for item in generated.infolist():
                if item.filename in modified_parts:
                    contents = generated.read(item.filename)
                else:
                    contents = original.read(item.filename)
                merged.writestr(item, contents)
    os.replace(staged, OUTPUT)


def main() -> None:
    if not TEMPLATE.is_file():
        raise FileNotFoundError(f"Template not found: {TEMPLATE}")

    document = Document(TEMPLATE)
    original_shape = table_shape(document)
    original_layout = section_layout(document)
    original_paragraph_count = len(document.paragraphs)
    original_styles = paragraph_style_signature(document)
    original_run_format = run_format_signature(document)
    original_table_format = table_format_signature(document)
    diagram_lines = apply_replacements(document)
    document.save(OUTPUT)
    preserve_untouched_package_parts()

    generated = Document(OUTPUT)
    if len(generated.paragraphs) != original_paragraph_count:
        raise RuntimeError("Top-level paragraph count changed.")
    if table_shape(generated) != original_shape:
        raise RuntimeError("Table dimensions changed.")
    if section_layout(generated) != original_layout:
        raise RuntimeError("Page layout or margins changed.")
    if paragraph_style_signature(generated) != original_styles:
        raise RuntimeError("Paragraph style or paragraph formatting changed.")
    if run_format_signature(generated) != original_run_format:
        raise RuntimeError("Run-level formatting changed.")
    if table_format_signature(generated) != original_table_format:
        raise RuntimeError("Table, border, shading, or cell formatting changed.")

    text = visible_text(generated).casefold()
    obsolete_terms = ("fitmate", "fitness", "workout", "exercise", "equipment")
    remaining = [term for term in obsolete_terms if term in text]
    if remaining:
        raise RuntimeError(f"Sample domain terms remain: {remaining}")

    if "python-based" not in text or "typescript" not in text:
        raise RuntimeError("The project brief/source implementation discrepancy is not documented.")
    if "not provide certified financial" not in text:
        raise RuntimeError("Responsible-use boundary is missing.")
    if "[enter team name]" not in text or "[enter names and roll numbers]" not in text:
        raise RuntimeError("Required team placeholders are missing.")

    print(f"Created: {OUTPUT}")
    print(f"Paragraphs: {len(generated.paragraphs)}; tables: {len(generated.tables)}")
    print(f"Diagram line counts preserved: {diagram_lines}")
    print("Formatting checks passed: paragraph/run styles, tables, page layout.")
    print("Content checks passed: no fitness sample copy; scope and safety boundary included.")


if __name__ == "__main__":
    main()
