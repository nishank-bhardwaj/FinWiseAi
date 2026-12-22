import {
  CurrencyCode,
  ExpenseBucket,
  ExpenseItem,
  FinancialHealthMetrics,
  IncomeSource,
  LoanItem,
  MonthlyProjection,
  OptionComparison,
  ProjectionStatus,
  ScenarioInput,
  SimulationResult,
  UserProfile,
} from '../types/finance';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatCurrency(amount: number, currency: CurrencyCode, compact = false): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  const symbol = currency === 'INR' ? '₹' : '$';

  if (compact) {
    if (currency === 'INR') {
      if (abs >= 100000) return `${sign}${symbol}${(abs / 100000).toFixed(2)}L`;
      if (abs >= 1000) return `${sign}${symbol}${(abs / 1000).toFixed(1)}k`;
    } else {
      if (abs >= 1000000) return `${sign}${symbol}${(abs / 1000000).toFixed(2)}M`;
      if (abs >= 1000) return `${sign}${symbol}${(abs / 1000).toFixed(1)}k`;
    }
  }

  return `${sign}${symbol}${Math.round(abs).toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US')}`;
}

export function calculateMonthlyEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  if (annualRatePercent <= 0) return principal / tenureMonths;
  const r = annualRatePercent / 12 / 100;
  const pow = Math.pow(1 + r, tenureMonths);
  return (principal * r * pow) / (pow - 1);
}

export function inferExpenseBucket(item: ExpenseItem): ExpenseBucket {
  if (item.expenseType) return item.expenseType;
  if (item.category === 'Subscriptions') return 'subscription';
  if (item.category === 'EMI') return 'emi';
  if (item.isRecurring && (item.category === 'Essentials' || item.category === 'Academics')) {
    return 'fixed';
  }
  return 'variable';
}

export function deriveSimulationInputs(
  profile: UserProfile,
  incomeSources: IncomeSource[],
  expenses: ExpenseItem[],
  loans: LoanItem[]
): { effectiveProfile: UserProfile; effectiveExpenses: ExpenseItem[]; totalLoanEmi: number; totalIncomeFromSources: number } {
  const totalIncomeFromSources = incomeSources.reduce(
    (sum, src) => sum + (Number.isFinite(src.amount) ? Math.max(0, src.amount) : 0),
    0
  );

  const today = new Date().toISOString().slice(0, 10);
  const loanExpenses: ExpenseItem[] = loans.map((loan) => {
    const monthlyEmi = calculateMonthlyEmi(
      loan.principal,
      loan.annualInterestRate,
      Math.max(1, loan.tenureMonths)
    );
    return {
      id: `loan-emi-${loan.id}`,
      title: `${loan.name} (EMI)`,
      amount: Math.max(0, Math.round(monthlyEmi)),
      category: 'EMI',
      isRecurring: true,
      date: today,
      active: loan.active,
      expenseType: 'emi',
    };
  });

  const totalLoanEmi = loanExpenses
    .filter((l) => l.active)
    .reduce((sum, l) => sum + l.amount, 0);

  const effectiveProfile: UserProfile = {
    ...profile,
    monthlyIncome: Math.round(totalIncomeFromSources),
  };

  return {
    effectiveProfile,
    effectiveExpenses: [...expenses, ...loanExpenses],
    totalLoanEmi,
    totalIncomeFromSources: Math.round(totalIncomeFromSources),
  };
}

function getMonthLabels(count = 12): string[] {
  const now = new Date();
  const startIdx = now.getMonth();
  return Array.from({ length: count }, (_, i) => {
    const m = (startIdx + i) % 12;
    return `M${i + 1} · ${MONTH_NAMES[m]}`;
  });
}

function computeHealthScore(params: {
  emergencyRunwayMonths: number;
  emergencyGoalMonths: number;
  savingsRate: number;
  emiLoadRatio: number;
  minProjectedBalance: number;
}): number {
  const runwayRatio = Math.min(1.2, Math.max(0, params.emergencyRunwayMonths / Math.max(1, params.emergencyGoalMonths)));
  const runwayPoints = Math.min(40, runwayRatio * 34);
  const savingsPoints = Math.min(35, Math.max(0, (params.savingsRate / 30) * 35));
  const emiPenalty = Math.max(0, params.emiLoadRatio - 10) * 0.65;
  const commitmentPoints = Math.max(0, 25 - emiPenalty);
  const deficitPenalty = params.minProjectedBalance < 0 ? 18 : 0;

  return Math.round(Math.max(5, Math.min(100, runwayPoints + savingsPoints + commitmentPoints - deficitPenalty)));
}

export function runFinancialSimulation(
  profile: UserProfile,
  expenses: ExpenseItem[],
  scenario: ScenarioInput
): SimulationResult {
  const activeExpenses = expenses.filter((e) => e.active);
  const recurringExpenses = activeExpenses
    .filter((e) => e.isRecurring)
    .reduce((sum, e) => sum + e.amount, 0);
  const oneTimeMonthlyAvg = activeExpenses
    .filter((e) => !e.isRecurring)
    .reduce((sum, e) => sum + e.amount, 0);

  const subscriptionsTotal = activeExpenses
    .filter((e) => e.isRecurring && e.category === 'Subscriptions')
    .reduce((sum, e) => sum + e.amount, 0);

  const existingEmiTotal = activeExpenses
    .filter((e) => e.isRecurring && e.category === 'EMI')
    .reduce((sum, e) => sum + e.amount, 0);

  const monthlyIncomeTotal = profile.monthlyIncome + profile.irregularAllowance * 0.5;
  const monthlyBaselineExpenses = recurringExpenses + oneTimeMonthlyAvg * 0.45;
  const baselineMonthlyNet = monthlyIncomeTotal - monthlyBaselineExpenses;

  const emergencyThreshold = Math.max(
    monthlyBaselineExpenses * profile.emergencyGoalMonths,
    profile.monthlyIncome * 1.5
  );

  const downPayment = Math.min(scenario.downPayment, scenario.totalCost);
  const financedPrincipal = Math.max(0, scenario.totalCost - downPayment);
  const monthlyEmi =
    scenario.scenarioType === 'emi'
      ? calculateMonthlyEmi(financedPrincipal, scenario.annualInterestRate, Math.max(1, scenario.tenureMonths))
      : scenario.scenarioType === 'subscription'
        ? scenario.totalCost
        : 0;

  const labels = getMonthLabels(12);
  const projections: MonthlyProjection[] = [];

  let runningBaseline = profile.currentSavings;
  let runningSimulated = profile.currentSavings;
  let totalInterestPaid = 0;

  if (scenario.scenarioType === 'emi') {
    totalInterestPaid = Math.max(0, monthlyEmi * scenario.tenureMonths - financedPrincipal);
  }

  for (let i = 0; i < 12; i++) {
    runningBaseline += baselineMonthlyNet;

    let scenarioOutflowThisMonth = 0;
    let upfrontThisMonth = 0;
    let emiThisMonth = 0;

    if (scenario.scenarioType === 'one_time') {
      if (i === scenario.startMonth) {
        upfrontThisMonth = scenario.totalCost;
        scenarioOutflowThisMonth = scenario.totalCost;
      }
    } else if (scenario.scenarioType === 'subscription') {
      if (i >= scenario.startMonth) {
        emiThisMonth = scenario.totalCost;
        scenarioOutflowThisMonth = scenario.totalCost;
      }
    } else {
      if (i === scenario.startMonth) {
        upfrontThisMonth = downPayment;
        scenarioOutflowThisMonth += downPayment;
      }
      if (i >= scenario.startMonth && i < scenario.startMonth + scenario.tenureMonths) {
        emiThisMonth = monthlyEmi;
        scenarioOutflowThisMonth += monthlyEmi;
      }
    }

    const simulatedNet = baselineMonthlyNet - scenarioOutflowThisMonth;
    runningSimulated += simulatedNet;

    let status: ProjectionStatus = 'healthy';
    if (runningSimulated < 0) {
      status = 'deficit';
    } else if (runningSimulated < emergencyThreshold) {
      status = 'caution';
    }

    projections.push({
      monthIndex: i,
      label: labels[i],
      baselineBalance: Math.round(runningBaseline),
      simulatedBalance: Math.round(runningSimulated),
      baselineNet: Math.round(baselineMonthlyNet),
      simulatedNet: Math.round(simulatedNet),
      emiPayment: Math.round(emiThisMonth),
      upfrontPayment: Math.round(upfrontThisMonth),
      emergencyThreshold: Math.round(emergencyThreshold),
      status,
    });
  }

  const minProjectedBalance = Math.min(...projections.map((p) => p.simulatedBalance));
  const minBaselineBalance = Math.min(...projections.map((p) => p.baselineBalance));

  const ongoingScenarioMonthly =
    scenario.scenarioType === 'emi'
      ? monthlyEmi
      : scenario.scenarioType === 'subscription'
        ? scenario.totalCost
        : 0;

  const effectiveMonthlyOutflow = monthlyBaselineExpenses + ongoingScenarioMonthly;
  const baselineSavingsRate =
    monthlyIncomeTotal > 0 ? ((monthlyIncomeTotal - monthlyBaselineExpenses) / monthlyIncomeTotal) * 100 : 0;
  const simulatedSavingsRate =
    monthlyIncomeTotal > 0 ? ((monthlyIncomeTotal - effectiveMonthlyOutflow) / monthlyIncomeTotal) * 100 : 0;

  const baselineEmiRatio = monthlyIncomeTotal > 0 ? (existingEmiTotal / monthlyIncomeTotal) * 100 : 0;
  const simulatedEmiRatio =
    monthlyIncomeTotal > 0 ? ((existingEmiTotal + ongoingScenarioMonthly) / monthlyIncomeTotal) * 100 : 0;

  const baselineRunwayMonths =
    monthlyBaselineExpenses > 0 ? profile.currentSavings / monthlyBaselineExpenses : 12;

  const postUpfrontSavings = Math.max(
    0,
    profile.currentSavings - (scenario.scenarioType === 'one_time' ? scenario.totalCost : downPayment)
  );
  const emergencyRunwayMonths =
    effectiveMonthlyOutflow > 0 ? postUpfrontSavings / effectiveMonthlyOutflow : 12;

  const baselineScore = computeHealthScore({
    emergencyRunwayMonths: baselineRunwayMonths,
    emergencyGoalMonths: profile.emergencyGoalMonths,
    savingsRate: baselineSavingsRate,
    emiLoadRatio: baselineEmiRatio,
    minProjectedBalance: minBaselineBalance,
  });

  const score = computeHealthScore({
    emergencyRunwayMonths,
    emergencyGoalMonths: profile.emergencyGoalMonths,
    savingsRate: simulatedSavingsRate,
    emiLoadRatio: simulatedEmiRatio,
    minProjectedBalance,
  });

  let statusLabel: FinancialHealthMetrics['statusLabel'] = 'Resilient';
  if (score < 42 || minProjectedBalance < 0) statusLabel = 'At Risk';
  else if (score < 62) statusLabel = 'Strained';
  else if (score < 78) statusLabel = 'Balanced';

  const metrics: FinancialHealthMetrics = {
    score,
    baselineScore,
    savingsRate: Math.round(simulatedSavingsRate * 10) / 10,
    baselineSavingsRate: Math.round(baselineSavingsRate * 10) / 10,
    emiLoadRatio: Math.round(simulatedEmiRatio * 10) / 10,
    emergencyRunwayMonths: Math.round(emergencyRunwayMonths * 10) / 10,
    baselineRunwayMonths: Math.round(baselineRunwayMonths * 10) / 10,
    monthlyIncomeTotal: Math.round(monthlyIncomeTotal),
    monthlyBaselineExpenses: Math.round(monthlyBaselineExpenses),
    monthlySubscriptionsTotal: Math.round(subscriptionsTotal),
    monthlyScenarioOutflow: Math.round(ongoingScenarioMonthly),
    monthlyDiscretionaryRemaining: Math.round(monthlyIncomeTotal - effectiveMonthlyOutflow),
    totalInterestPaid: Math.round(totalInterestPaid),
    totalScenarioCost: Math.round(scenario.totalCost + totalInterestPaid),
    minProjectedBalance: Math.round(minProjectedBalance),
    emergencyThresholdAmount: Math.round(emergencyThreshold),
    statusLabel,
  };

  const comparisons = buildOptionComparisons(profile, expenses, scenario, baselineScore);

  return { projections, metrics, comparisons };
}

function buildOptionComparisons(
  profile: UserProfile,
  expenses: ExpenseItem[],
  currentScenario: ScenarioInput,
  baselineScore: number
): OptionComparison[] {
  const candidates: Array<{ id: string; label: string; strategy: string; scenario: ScenarioInput }> = [
    {
      id: 'opt-cash',
      label: 'Full Upfront Cash',
      strategy: 'Zero interest, immediate liquidity impact in Month 1',
      scenario: {
        ...currentScenario,
        id: 'opt-cash',
        scenarioType: 'one_time',
        downPayment: currentScenario.totalCost,
        tenureMonths: 1,
        annualInterestRate: 0,
        startMonth: 0,
      },
    },
    {
      id: 'opt-short-emi',
      label: '3-Mo No-Cost EMI',
      strategy: '25% down payment, split balance over 3 months at 0% APR',
      scenario: {
        ...currentScenario,
        id: 'opt-short-emi',
        scenarioType: 'emi',
        downPayment: Math.round(currentScenario.totalCost * 0.25),
        tenureMonths: 3,
        annualInterestRate: 0,
        startMonth: 0,
      },
    },
    {
      id: 'opt-current',
      label: 'Current Plan',
      strategy:
        currentScenario.scenarioType === 'one_time'
          ? 'One-time purchase as configured'
          : currentScenario.scenarioType === 'subscription'
            ? 'Recurring monthly commitment'
            : `${currentScenario.tenureMonths}-Mo EMI at ${currentScenario.annualInterestRate}% APR`,
      scenario: { ...currentScenario },
    },
    {
      id: 'opt-delay',
      label: 'Delay 3 Months & Save',
      strategy: 'Accumulate buffer for 3 months, then buy with 50% down + 3-Mo EMI',
      scenario: {
        ...currentScenario,
        id: 'opt-delay',
        scenarioType: 'emi',
        downPayment: Math.round(currentScenario.totalCost * 0.5),
        tenureMonths: 3,
        annualInterestRate: 0,
        startMonth: 3,
      },
    },
  ];

  const evaluated = candidates.map((cand) => {
    const res = evaluateLite(profile, expenses, cand.scenario, baselineScore);
    return {
      ...cand,
      ...res,
      recommended: false,
    };
  });

  let bestIdx = 0;
  let bestComposite = -Infinity;
  evaluated.forEach((item, idx) => {
    const safetyBonus = item.minProjectedBalance >= 0 ? 30 : -40;
    const composite = item.healthScore + safetyBonus - item.totalInterest * 0.001;
    if (composite > bestComposite) {
      bestComposite = composite;
      bestIdx = idx;
    }
  });
  if (evaluated[bestIdx]) evaluated[bestIdx].recommended = true;

  return evaluated;
}

function evaluateLite(
  profile: UserProfile,
  expenses: ExpenseItem[],
  scenario: ScenarioInput,
  baselineScore: number
) {
  const activeExpenses = expenses.filter((e) => e.active);
  const recurringExpenses = activeExpenses.filter((e) => e.isRecurring).reduce((s, e) => s + e.amount, 0);
  const oneTimeMonthlyAvg = activeExpenses.filter((e) => !e.isRecurring).reduce((s, e) => s + e.amount, 0);
  const existingEmi = activeExpenses
    .filter((e) => e.isRecurring && e.category === 'EMI')
    .reduce((s, e) => s + e.amount, 0);

  const income = profile.monthlyIncome + profile.irregularAllowance * 0.5;
  const baselineExp = recurringExpenses + oneTimeMonthlyAvg * 0.45;
  const baselineNet = income - baselineExp;

  const down = Math.min(scenario.downPayment, scenario.totalCost);
  const principal = Math.max(0, scenario.totalCost - down);
  const monthlyOutflow =
    scenario.scenarioType === 'emi'
      ? calculateMonthlyEmi(principal, scenario.annualInterestRate, Math.max(1, scenario.tenureMonths))
      : scenario.scenarioType === 'subscription'
        ? scenario.totalCost
        : 0;

  let running = profile.currentSavings;
  let minBalance = running;
  for (let i = 0; i < 12; i++) {
    let out = 0;
    if (scenario.scenarioType === 'one_time' && i === scenario.startMonth) out = scenario.totalCost;
    else if (scenario.scenarioType === 'subscription' && i >= scenario.startMonth) out = scenario.totalCost;
    else if (scenario.scenarioType === 'emi') {
      if (i === scenario.startMonth) out += down;
      if (i >= scenario.startMonth && i < scenario.startMonth + scenario.tenureMonths) out += monthlyOutflow;
    }
    running += baselineNet - out;
    if (running < minBalance) minBalance = running;
  }

  const totalInterest =
    scenario.scenarioType === 'emi' ? Math.max(0, monthlyOutflow * scenario.tenureMonths - principal) : 0;
  const totalPaid = scenario.totalCost + totalInterest;

  const postUpfrontSavings = Math.max(
    0,
    profile.currentSavings - (scenario.scenarioType === 'one_time' ? scenario.totalCost : down)
  );
  const effectiveExp = baselineExp + monthlyOutflow;
  const runway = effectiveExp > 0 ? postUpfrontSavings / effectiveExp : 12;
  const savingsRate = income > 0 ? ((income - effectiveExp) / income) * 100 : 0;
  const emiRatio = income > 0 ? ((existingEmi + monthlyOutflow) / income) * 100 : 0;

  const healthScore = computeHealthScore({
    emergencyRunwayMonths: runway,
    emergencyGoalMonths: profile.emergencyGoalMonths,
    savingsRate,
    emiLoadRatio: emiRatio,
    minProjectedBalance: minBalance,
  });

  return {
    upfrontCost: Math.round(scenario.scenarioType === 'one_time' ? scenario.totalCost : down),
    monthlyOutflow: Math.round(monthlyOutflow),
    totalInterest: Math.round(totalInterest),
    totalPaid: Math.round(totalPaid),
    minProjectedBalance: Math.round(minBalance),
    healthScore,
    healthScoreDelta: healthScore - baselineScore,
  };
}
