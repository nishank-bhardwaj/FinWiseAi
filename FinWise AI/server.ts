import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { formatCurrency, runFinancialSimulation } from './src/engine/financeMath.ts';
import { generateContentWithFallback } from './src/services/geminiRetry.ts';
import type {
  AiDecisionAnalysis,
  ChatMessage,
  ExpenseItem,
  ScenarioInput,
  UserProfile,
} from './src/types/finance.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: [path.join(__dirname, '.env.local'), path.join(__dirname, '.env')],
});

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';
const FALLBACK_MODEL_NAME = 'gemini-3.8-flash';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || /^(MY_GEMINI_API_KEY|your_api_key_here)$/i.test(apiKey)) {
    throw new Error(
      'GEMINI_API_KEY is missing or still a placeholder. Set it in .env.local or .env, or configure it in the server environment.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, model: MODEL_NAME });
  });

  app.get('/api/download-zip', (_req, res) => {
    const zipPath = path.resolve(__dirname, 'public/finwise-ai.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Project archive not found.' });
      return;
    }
    res.download(zipPath, 'finwise-ai.zip');
  });

  app.post('/api/simulate', (req, res) => {
    try {
      const { profile, expenses, scenario } = req.body as {
        profile: UserProfile;
        expenses: ExpenseItem[];
        scenario: ScenarioInput;
      };
      if (!profile || !Array.isArray(expenses) || !scenario) {
        res.status(400).json({ error: 'Missing profile, expenses, or scenario payload.' });
        return;
      }
      const result = runFinancialSimulation(profile, expenses, scenario);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Simulation failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/analyze', async (req, res) => {
    try {
      const { profile, expenses, scenario } = req.body as {
        profile: UserProfile;
        expenses: ExpenseItem[];
        scenario: ScenarioInput;
      };

      if (!profile || !Array.isArray(expenses) || !scenario) {
        res.status(400).json({ error: 'Missing profile, expenses, or scenario payload.' });
        return;
      }

      const sim = runFinancialSimulation(profile, expenses, scenario);
      const ai = getGeminiClient();
      const cur = profile.currency;

      const subscriptionList = expenses
        .filter((e) => e.active && e.isRecurring && e.category === 'Subscriptions')
        .map((e) => `${e.title}: ${formatCurrency(e.amount, cur)}/mo`)
        .join(', ');

      const promptContext = `
User Profile:
- Name: ${profile.name}
- Currency: ${cur}
- Monthly Income: ${formatCurrency(profile.monthlyIncome, cur)} (+ avg irregular ${formatCurrency(profile.irregularAllowance * 0.5, cur)}/mo)
- Current Savings: ${formatCurrency(profile.currentSavings, cur)}
- Emergency Fund Goal: ${profile.emergencyGoalMonths} months (${formatCurrency(sim.metrics.emergencyThresholdAmount, cur)})
- Monthly Savings Target: ${formatCurrency(profile.monthlySavingsTarget, cur)}

Active Expenses & Subscriptions:
- Baseline Monthly Expenses: ${formatCurrency(sim.metrics.monthlyBaselineExpenses, cur)}
- Recurring Subscriptions (${formatCurrency(sim.metrics.monthlySubscriptionsTotal, cur)}/mo): ${subscriptionList || 'None'}

Proposed Financial Decision:
- Title: ${scenario.title}
- Type: ${scenario.scenarioType}
- Total Cost: ${formatCurrency(scenario.totalCost, cur)}
- Down Payment: ${formatCurrency(scenario.downPayment, cur)}
- Tenure: ${scenario.tenureMonths} months at ${scenario.annualInterestRate}% APR (starts Month ${scenario.startMonth + 1})

Deterministic Simulation Output:
- Monthly Scenario Outflow: ${formatCurrency(sim.metrics.monthlyScenarioOutflow, cur)}/mo
- Total Interest Paid: ${formatCurrency(sim.metrics.totalInterestPaid, cur)}
- Financial Health Index: ${sim.metrics.score}/100 (Baseline was ${sim.metrics.baselineScore}/100, Status: ${sim.metrics.statusLabel})
- Emergency Runway: ${sim.metrics.emergencyRunwayMonths} months (Baseline was ${sim.metrics.baselineRunwayMonths} months)
- Savings Rate: ${sim.metrics.savingsRate}% (Baseline was ${sim.metrics.baselineSavingsRate}%)
- EMI / Commitment Load Ratio: ${sim.metrics.emiLoadRatio}% of income
- Minimum 12-Month Projected Balance: ${formatCurrency(sim.metrics.minProjectedBalance, cur)}

Option Comparisons Computed:
${sim.comparisons
  .map(
    (c) =>
      `- ${c.label}: Upfront ${formatCurrency(c.upfrontCost, cur)}, Monthly ${formatCurrency(c.monthlyOutflow, cur)}, Total Paid ${formatCurrency(c.totalPaid, cur)}, Min Balance ${formatCurrency(c.minProjectedBalance, cur)}, Health Score ${c.healthScore}/100`
  )
  .join('\n')}
`;

      const response = await generateContentWithFallback(
        MODEL_NAME,
        FALLBACK_MODEL_NAME,
        (model) =>
          ai.models.generateContent({
            model,
            contents: `Analyze this student/young-adult financial decision scenario and provide clear, practical, empathetic, numbers-backed guidance.\n\n${promptContext}`,
            config: {
              systemInstruction:
                'You are FinWise AI, a clear-headed, student-friendly financial decision companion. Be concise, specific to the exact numbers provided, highlight hidden subscription or emergency buffer risks, and offer actionable alternatives with concrete numeric parameters.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  verdict: {
                    type: Type.STRING,
                    enum: ['Recommended', 'Proceed with Caution', 'Delay Purchase'],
                    description: 'Overall decision verdict based on cash-flow safety and emergency runway.',
                  },
                  headline: {
                    type: Type.STRING,
                    description: 'A crisp 6-12 word headline summarizing the core trade-off.',
                  },
                  summary: {
                    type: Type.STRING,
                    description: 'Two to three clear sentences explaining how this decision impacts monthly cash flow and emergency buffer.',
                  },
                  cashFlowImpactNotes: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: '3 concise bullet points referencing specific months, interest costs, or buffer thresholds.',
                  },
                  alternatives: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        monthlyImpact: { type: Type.STRING },
                        rationale: { type: Type.STRING },
                        downPayment: { type: Type.NUMBER, description: 'Suggested down payment in user currency, optional' },
                        tenureMonths: { type: Type.INTEGER, description: 'Suggested tenure in months, optional' },
                        annualInterestRate: { type: Type.NUMBER, description: 'Suggested APR %, optional' },
                        startMonth: { type: Type.INTEGER, description: 'Suggested 0-indexed start month (0-6), optional' },
                      },
                      required: ['title', 'monthlyImpact', 'rationale'],
                    },
                    description: '2 to 3 concrete smarter alternatives.',
                  },
                  actionPlan: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: '3 immediate practical steps the student can take this month (including subscription trim ideas if relevant).',
                  },
                },
                required: ['verdict', 'headline', 'summary', 'cashFlowImpactNotes', 'alternatives', 'actionPlan'],
              },
            },
          })
      );

      const raw = JSON.parse((response.text ?? '{}').trim()) as {
        verdict: AiDecisionAnalysis['verdict'];
        headline: string;
        summary: string;
        cashFlowImpactNotes: string[];
        alternatives: Array<{
          title: string;
          monthlyImpact: string;
          rationale: string;
          downPayment?: number;
          tenureMonths?: number;
          annualInterestRate?: number;
          startMonth?: number;
        }>;
        actionPlan: string[];
      };

      const analysis: AiDecisionAnalysis = {
        verdict: raw.verdict,
        headline: raw.headline,
        summary: raw.summary,
        cashFlowImpactNotes: raw.cashFlowImpactNotes ?? [],
        alternatives: (raw.alternatives ?? []).map((alt) => ({
          title: alt.title,
          monthlyImpact: alt.monthlyImpact,
          rationale: alt.rationale,
          suggestedScenario:
            alt.tenureMonths !== undefined || alt.downPayment !== undefined || alt.startMonth !== undefined
              ? {
                  scenarioType: alt.tenureMonths === 1 && (alt.downPayment ?? 0) >= scenario.totalCost ? 'one_time' : 'emi',
                  downPayment: alt.downPayment ?? scenario.downPayment,
                  tenureMonths: alt.tenureMonths ?? scenario.tenureMonths,
                  annualInterestRate: alt.annualInterestRate ?? scenario.annualInterestRate,
                  startMonth: alt.startMonth ?? scenario.startMonth,
                }
              : undefined,
        })),
        actionPlan: raw.actionPlan ?? [],
        generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      res.json(analysis);
    } catch (err) {
      console.error('Gemini analyze error:', err);
      const message = err instanceof Error ? err.message : 'Failed to generate AI analysis.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { profile, expenses, scenario, history, message } = req.body as {
        profile: UserProfile;
        expenses: ExpenseItem[];
        scenario: ScenarioInput;
        history: ChatMessage[];
        message: string;
      };

      if (!message?.trim()) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }

      const sim = runFinancialSimulation(profile, expenses, scenario);
      const ai = getGeminiClient();
      const cur = profile.currency;

      const contextSummary = `
Active Financial Snapshot (${cur}):
- Monthly Income: ${formatCurrency(sim.metrics.monthlyIncomeTotal, cur)}
- Baseline Expenses: ${formatCurrency(sim.metrics.monthlyBaselineExpenses, cur)} (Subscriptions: ${formatCurrency(sim.metrics.monthlySubscriptionsTotal, cur)})
- Current Savings: ${formatCurrency(profile.currentSavings, cur)} | Emergency Threshold: ${formatCurrency(sim.metrics.emergencyThresholdAmount, cur)}
- Active Simulation: "${scenario.title}" (${scenario.scenarioType}, Total ${formatCurrency(scenario.totalCost, cur)}, Down ${formatCurrency(scenario.downPayment, cur)}, Tenure ${scenario.tenureMonths}m @ ${scenario.annualInterestRate}%)
- Simulated Monthly Outflow: ${formatCurrency(sim.metrics.monthlyScenarioOutflow, cur)}/mo | Health Score: ${sim.metrics.score}/100 | Runway: ${sim.metrics.emergencyRunwayMonths} mo | Min 12m Balance: ${formatCurrency(sim.metrics.minProjectedBalance, cur)}
`;

      const recentHistory = (history ?? [])
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Student' : 'FinWise AI'}: ${m.content}`)
        .join('\n');

      const response = await generateContentWithFallback(
        MODEL_NAME,
        FALLBACK_MODEL_NAME,
        (model) =>
          ai.models.generateContent({
            model,
            contents: `${contextSummary}\n\nConversation so far:\n${recentHistory}\n\nStudent Question: ${message}`,
            config: {
              systemInstruction:
                'You are FinWise AI, a practical financial decision companion for college students and young adults. Answer concisely (under 110 words), cite the exact numbers from the active simulation when relevant, and give direct, helpful guidance without jargon.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          })
      );

      res.json({ reply: (response.text ?? 'Unable to generate a reply right now.').trim() });
    } catch (err) {
      console.error('Gemini chat error:', err);
      const message = err instanceof Error ? err.message : 'Failed to generate AI chat reply.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FinWise AI server listening on http://localhost:${PORT}`);
  });
}

createApp();
