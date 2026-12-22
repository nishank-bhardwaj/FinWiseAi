export type CurrencyCode = 'INR' | 'USD';

export type ExpenseCategory =
  | 'Essentials'
  | 'Subscriptions'
  | 'Academics'
  | 'Lifestyle'
  | 'EMI';

export type ScenarioType = 'emi' | 'one_time' | 'subscription';

export type CameraPreset = 'overview' | 'horizon' | 'core' | 'tactical';

export type WorkspaceTab = 'expenses' | 'compare' | 'advisor' | 'profile';

export type HomeTab = 'details' | 'expenses' | 'compare' | 'advisor' | 'profile';

export type ExpenseBucket = 'fixed' | 'variable' | 'subscription' | 'emi';

export type AuthProviderMode = 'firebase' | 'local';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'local' | 'error';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  provider: AuthProviderMode;
}

export interface IncomeSource {
  id: string;
  name: string;
  amount: number;
}

export interface LoanItem {
  id: string;
  name: string;
  principal: number;
  annualInterestRate: number;
  tenureMonths: number;
  active: boolean;
}

export interface UserProfile {
  name: string;
  currency: CurrencyCode;
  monthlyIncome: number;
  irregularAllowance: number;
  currentSavings: number;
  emergencyFundAmount?: number;
  emergencyGoalMonths: number;
  monthlySavingsTarget: number;
}

export interface ExpenseItem {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  isRecurring: boolean;
  date: string;
  active: boolean;
  expenseType?: ExpenseBucket;
}

export interface PersonalFinancialSnapshot {
  profile: UserProfile;
  incomeSources: IncomeSource[];
  expenses: ExpenseItem[];
  loans: LoanItem[];
  savedSimulations: SavedSimulation[];
}

export interface ScenarioInput {
  id: string;
  title: string;
  scenarioType: ScenarioType;
  totalCost: number;
  downPayment: number;
  tenureMonths: number;
  annualInterestRate: number;
  startMonth: number;
}

export type ProjectionStatus = 'healthy' | 'caution' | 'deficit';

export interface MonthlyProjection {
  monthIndex: number;
  label: string;
  baselineBalance: number;
  simulatedBalance: number;
  baselineNet: number;
  simulatedNet: number;
  emiPayment: number;
  upfrontPayment: number;
  emergencyThreshold: number;
  status: ProjectionStatus;
}

export interface FinancialHealthMetrics {
  score: number;
  baselineScore: number;
  savingsRate: number;
  baselineSavingsRate: number;
  emiLoadRatio: number;
  emergencyRunwayMonths: number;
  baselineRunwayMonths: number;
  monthlyIncomeTotal: number;
  monthlyBaselineExpenses: number;
  monthlySubscriptionsTotal: number;
  monthlyScenarioOutflow: number;
  monthlyDiscretionaryRemaining: number;
  totalInterestPaid: number;
  totalScenarioCost: number;
  minProjectedBalance: number;
  emergencyThresholdAmount: number;
  statusLabel: 'Resilient' | 'Balanced' | 'Strained' | 'At Risk';
}

export interface OptionComparison {
  id: string;
  label: string;
  strategy: string;
  scenario: ScenarioInput;
  upfrontCost: number;
  monthlyOutflow: number;
  totalInterest: number;
  totalPaid: number;
  minProjectedBalance: number;
  healthScore: number;
  healthScoreDelta: number;
  recommended: boolean;
}

export interface SimulationResult {
  projections: MonthlyProjection[];
  metrics: FinancialHealthMetrics;
  comparisons: OptionComparison[];
}

export interface AiAlternative {
  title: string;
  monthlyImpact: string;
  rationale: string;
  suggestedScenario?: Partial<ScenarioInput>;
}

export interface AiDecisionAnalysis {
  verdict: 'Recommended' | 'Proceed with Caution' | 'Delay Purchase';
  headline: string;
  summary: string;
  cashFlowImpactNotes: string[];
  alternatives: AiAlternative[];
  actionPlan: string[];
  generatedAt: string;
}

export interface SavedSimulation {
  id: string;
  savedAt: string;
  scenario: ScenarioInput;
  healthScore: number;
  minBalance: number;
  monthlyOutflow: number;
  aiVerdict?: AiDecisionAnalysis['verdict'];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface Hovered3DTarget {
  kind: 'month' | 'core' | 'purchase' | 'subscriptions' | 'goal';
  title: string;
  subtitle: string;
  primaryValue: string;
  secondaryValue: string;
  status: ProjectionStatus | 'neutral';
  monthIndex?: number;
}
