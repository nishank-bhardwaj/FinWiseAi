import {
  ExpenseItem,
  IncomeSource,
  LoanItem,
  SavedSimulation,
  ScenarioInput,
  UserProfile,
} from '../types/finance';

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Aarav Sharma',
  currency: 'INR',
  monthlyIncome: 32000,
  irregularAllowance: 0,
  currentSavings: 58000,
  emergencyFundAmount: 30000,
  emergencyGoalMonths: 3,
  monthlySavingsTarget: 7500,
};

export const DEFAULT_INCOME_SOURCES: IncomeSource[] = [
  {
    id: 'inc-1',
    name: 'Monthly Stipend / Salary',
    amount: 32000,
  },
  {
    id: 'inc-2',
    name: 'Freelance / Part-Time (avg)',
    amount: 2000,
  },
];

export const DEFAULT_LOANS: LoanItem[] = [];

export const BASELINE_NO_PURCHASE_SCENARIO: ScenarioInput = {
  id: 'baseline-only',
  title: 'Baseline Finances',
  scenarioType: 'one_time',
  totalCost: 0,
  downPayment: 0,
  tenureMonths: 1,
  annualInterestRate: 0,
  startMonth: 0,
};

export const DEFAULT_EXPENSES: ExpenseItem[] = [
  {
    id: 'exp-1',
    title: 'Hostel & Mess / Rent Share',
    amount: 11500,
    category: 'Essentials',
    isRecurring: true,
    date: '2026-11-01',
    active: true,
    expenseType: 'fixed',
  },
  {
    id: 'exp-2',
    title: 'Campus Commute & Metro Pass',
    amount: 1800,
    category: 'Essentials',
    isRecurring: true,
    date: '2026-11-02',
    active: true,
    expenseType: 'fixed',
  },
  {
    id: 'exp-3',
    title: 'Groceries & Coffee Runs',
    amount: 4200,
    category: 'Lifestyle',
    isRecurring: false,
    date: '2026-11-10',
    active: true,
    expenseType: 'variable',
  },
  {
    id: 'exp-4',
    title: 'Cloud Storage & Dev Tools',
    amount: 899,
    category: 'Subscriptions',
    isRecurring: true,
    date: '2026-11-04',
    active: true,
    expenseType: 'subscription',
  },
  {
    id: 'exp-5',
    title: 'Streaming & Music Bundle',
    amount: 649,
    category: 'Subscriptions',
    isRecurring: true,
    date: '2026-11-06',
    active: true,
    expenseType: 'subscription',
  },
  {
    id: 'exp-6',
    title: 'AI Research & Coding Pro',
    amount: 1650,
    category: 'Subscriptions',
    isRecurring: true,
    date: '2026-11-08',
    active: true,
    expenseType: 'subscription',
  },
  {
    id: 'exp-7',
    title: 'Course Books & Lab Supplies',
    amount: 1900,
    category: 'Academics',
    isRecurring: false,
    date: '2026-11-12',
    active: true,
    expenseType: 'variable',
  },
  {
    id: 'exp-8',
    title: 'Gym & Campus Fitness',
    amount: 1100,
    category: 'Subscriptions',
    isRecurring: true,
    date: '2026-11-05',
    active: true,
    expenseType: 'subscription',
  },
];

export const SCENARIO_PRESETS: ScenarioInput[] = [
  {
    id: 'preset-laptop',
    title: 'Developer Laptop on EMI',
    scenarioType: 'emi',
    totalCost: 68000,
    downPayment: 14000,
    tenureMonths: 6,
    annualInterestRate: 13.5,
    startMonth: 0,
  },
  {
    id: 'preset-phone',
    title: 'Smartphone Upgrade',
    scenarioType: 'emi',
    totalCost: 42000,
    downPayment: 8000,
    tenureMonths: 9,
    annualInterestRate: 14,
    startMonth: 0,
  },
  {
    id: 'preset-cert',
    title: 'Cloud Bootcamp (Upfront)',
    scenarioType: 'one_time',
    totalCost: 24000,
    downPayment: 24000,
    tenureMonths: 1,
    annualInterestRate: 0,
    startMonth: 0,
  },
  {
    id: 'preset-subs',
    title: 'Productivity Sub Bundle',
    scenarioType: 'subscription',
    totalCost: 2400,
    downPayment: 0,
    tenureMonths: 12,
    annualInterestRate: 0,
    startMonth: 0,
  },
];

export const DEFAULT_SAVED_SIMULATIONS: SavedSimulation[] = [
  {
    id: 'sim-initial-1',
    savedAt: 'Nov 14 · 19:20',
    scenario: {
      id: 'preset-cert-saved',
      title: 'Cloud Bootcamp (Upfront)',
      scenarioType: 'one_time',
      totalCost: 24000,
      downPayment: 24000,
      tenureMonths: 1,
      annualInterestRate: 0,
      startMonth: 0,
    },
    healthScore: 81,
    minBalance: 34000,
    monthlyOutflow: 0,
    aiVerdict: 'Recommended',
  },
];
