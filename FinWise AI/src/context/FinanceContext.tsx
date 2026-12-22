import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useAuth } from '../auth/AuthContext';
import {
  BASELINE_NO_PURCHASE_SCENARIO,
  DEFAULT_EXPENSES,
  DEFAULT_INCOME_SOURCES,
  DEFAULT_LOANS,
  DEFAULT_PROFILE,
  DEFAULT_SAVED_SIMULATIONS,
  SCENARIO_PRESETS,
} from '../data/defaultState';
import {
  deriveSimulationInputs,
  runFinancialSimulation,
} from '../engine/financeMath';
import {
  addExpenseDoc,
  deleteExpenseDoc,
  deleteIncomeSourceDoc,
  deleteLoanDoc,
  deleteSimulationDoc,
  loadUserFinancialSnapshot,
  resetUserAccountData,
  saveIncomeSourceDoc,
  saveLoanDoc,
  saveSimulationDoc,
  syncFullSnapshotToFirestore,
  toggleExpenseDoc,
  updateExpenseDoc,
  updateUserProfileDoc,
} from '../services/firestoreService';
import {
  buildDefaultSnapshot,
  loadLocalFinancialSnapshot,
  resetLocalFinancialSnapshot,
  saveLocalFinancialSnapshot,
} from '../services/localStorageService';
import type {
  AiDecisionAnalysis,
  ChatMessage,
  CurrencyCode,
  ExpenseItem,
  IncomeSource,
  LoanItem,
  PersonalFinancialSnapshot,
  SavedSimulation,
  SaveStatus,
  ScenarioInput,
  SimulationResult,
  UserProfile,
} from '../types/finance';

interface FinanceContextValue {
  dataLoading: boolean;
  storageMode: 'cloud' | 'local';
  storageNotice: string | null;
  saveStatus: SaveStatus;
  lastSavedAt: string | null;

  profile: UserProfile;
  incomeSources: IncomeSource[];
  expenses: ExpenseItem[];
  loans: LoanItem[];
  savedSimulations: SavedSimulation[];
  scenario: ScenarioInput;
  activePresets: ScenarioInput[];

  effectiveProfile: UserProfile;
  effectiveExpenses: ExpenseItem[];
  totalIncomeFromSources: number;
  totalLoanEmi: number;
  baselineSimulation: SimulationResult;
  simulation: SimulationResult;

  justSavedSnapshot: boolean;
  analysis: AiDecisionAnalysis | null;
  isAnalyzing: boolean;
  analysisError: string | null;
  chatMessages: ChatMessage[];
  isChatting: boolean;
  chatError: string | null;

  updateProfile: (patch: Partial<UserProfile>) => void;
  switchCurrency: (currency: CurrencyCode) => void;

  addIncomeSource: (source: Omit<IncomeSource, 'id'>) => void;
  updateIncomeSource: (id: string, patch: Partial<Omit<IncomeSource, 'id'>>) => void;
  deleteIncomeSource: (id: string) => void;

  addExpense: (item: Omit<ExpenseItem, 'id'>) => void;
  updateExpense: (id: string, patch: Partial<Omit<ExpenseItem, 'id'>>) => void;
  toggleExpense: (id: string) => void;
  deleteExpense: (id: string) => void;

  addLoan: (loan: Omit<LoanItem, 'id'>) => void;
  updateLoan: (id: string, patch: Partial<Omit<LoanItem, 'id'>>) => void;
  toggleLoan: (id: string) => void;
  deleteLoan: (id: string) => void;

  updateScenario: (patch: Partial<ScenarioInput>) => void;
  setScenario: (next: ScenarioInput) => void;
  selectPreset: (preset: ScenarioInput) => void;
  saveSnapshot: () => void;
  deleteSimulation: (id: string) => void;

  runAiAnalysis: () => Promise<void>;
  sendChat: (text: string) => Promise<void>;
  clearAnalysis: () => void;

  saveNow: () => Promise<void>;
  resetDefaults: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function formatClockTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function FinanceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const [dataLoading, setDataLoading] = useState(false);
  const [storageMode, setStorageMode] = useState<'cloud' | 'local'>('local');
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [incomeSources, setIncomeSources] = useState<IncomeSource[]>(DEFAULT_INCOME_SOURCES);
  const [expenses, setExpenses] = useState<ExpenseItem[]>(DEFAULT_EXPENSES);
  const [loans, setLoans] = useState<LoanItem[]>(DEFAULT_LOANS);
  const [savedSimulations, setSavedSimulations] = useState<SavedSimulation[]>(
    DEFAULT_SAVED_SIMULATIONS
  );
  const [scenario, setScenarioState] = useState<ScenarioInput>(SCENARIO_PRESETS[0]);
  const [justSavedSnapshot, setJustSavedSnapshot] = useState(false);

  const [analysis, setAnalysis] = useState<AiDecisionAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatting, setIsChatting] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const profileDebounceRef = useRef<number | null>(null);
  const cloudModeRef = useRef(false);
  const latestStateRef = useRef<PersonalFinancialSnapshot>({
    profile: DEFAULT_PROFILE,
    incomeSources: DEFAULT_INCOME_SOURCES,
    expenses: DEFAULT_EXPENSES,
    loans: DEFAULT_LOANS,
    savedSimulations: DEFAULT_SAVED_SIMULATIONS,
  });

  useEffect(() => {
    latestStateRef.current = { profile, incomeSources, expenses, loans, savedSimulations };
  }, [profile, incomeSources, expenses, loans, savedSimulations]);

  useEffect(() => {
    cloudModeRef.current = storageMode === 'cloud';
  }, [storageMode]);

  const clearTimers = () => {
    if (profileDebounceRef.current !== null) {
      window.clearTimeout(profileDebounceRef.current);
      profileDebounceRef.current = null;
    }
  };

  // Load user-specific financial data on login / logout
  useEffect(() => {
    let active = true;
    clearTimers();

    if (!user) {
      setDataLoading(false);
      setStorageMode('local');
      setStorageNotice(null);
      setSaveStatus('idle');
      setLastSavedAt(null);
      setProfile(DEFAULT_PROFILE);
      setIncomeSources(DEFAULT_INCOME_SOURCES);
      setExpenses(DEFAULT_EXPENSES);
      setLoans(DEFAULT_LOANS);
      setSavedSimulations(DEFAULT_SAVED_SIMULATIONS);
      setScenarioState(SCENARIO_PRESETS[0]);
      setAnalysis(null);
      setAnalysisError(null);
      setChatMessages([]);
      setChatError(null);
      return;
    }

    const hydrate = async () => {
      setDataLoading(true);
      setAnalysis(null);
      setAnalysisError(null);
      setChatMessages([]);
      setChatError(null);

      if (user.provider === 'local') {
        const snap = loadLocalFinancialSnapshot(user.uid, user.displayName);
        if (!active) return;
        setProfile(snap.profile);
        setIncomeSources(snap.incomeSources);
        setExpenses(snap.expenses);
        setLoans(snap.loans);
        setSavedSimulations(snap.savedSimulations);
        setStorageMode('local');
        cloudModeRef.current = false;
        setStorageNotice(
          'Financial data is saved locally per account in this browser. Enable Email/Password auth & deploy Firestore rules for cloud sync.'
        );
        setSaveStatus('local');
        setLastSavedAt(formatClockTime());
        setDataLoading(false);
        return;
      }

      try {
        const snap = await loadUserFinancialSnapshot({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
        });
        if (!active) return;
        setProfile(snap.profile);
        setIncomeSources(snap.incomeSources);
        setExpenses(snap.expenses);
        setLoans(snap.loans);
        setSavedSimulations(snap.savedSimulations);
        saveLocalFinancialSnapshot(user.uid, snap);
        setStorageMode('cloud');
        cloudModeRef.current = true;
        setStorageNotice(null);
        setSaveStatus('saved');
        setLastSavedAt(formatClockTime());
      } catch (err) {
        console.warn('Firestore unavailable, using localStorage fallback:', err);
        if (!active) return;
        const localSnap = loadLocalFinancialSnapshot(user.uid, user.displayName);
        setProfile(localSnap.profile);
        setIncomeSources(localSnap.incomeSources);
        setExpenses(localSnap.expenses);
        setLoans(localSnap.loans);
        setSavedSimulations(localSnap.savedSimulations);
        setStorageMode('local');
        cloudModeRef.current = false;
        setStorageNotice(
          'Cloud sync unavailable right now (deploy updated firestore.rules to enable). Changes are safely auto-saved locally for your account.'
        );
        setSaveStatus('local');
        setLastSavedAt(formatClockTime());
      } finally {
        if (active) setDataLoading(false);
      }
    };

    void hydrate();

    return () => {
      active = false;
      clearTimers();
    };
  }, [user]);

  const fallbackToLocal = useCallback((err: unknown) => {
    console.warn('Falling back to local persistence:', err);
    setStorageMode('local');
    cloudModeRef.current = false;
    setSaveStatus('local');
    setLastSavedAt(formatClockTime());
    setStorageNotice(
      'Cloud write could not complete (check deployed firestore.rules). Changes are safely auto-saved locally.'
    );
  }, []);

  const persistLocalBackup = useCallback(
    (next: Partial<PersonalFinancialSnapshot>) => {
      if (!user) return;
      const merged: PersonalFinancialSnapshot = {
        ...latestStateRef.current,
        ...next,
      };
      latestStateRef.current = merged;
      saveLocalFinancialSnapshot(user.uid, merged);
    },
    [user]
  );

  const runCloudTask = useCallback(
    (task: () => Promise<void>) => {
      if (!user || user.provider !== 'firebase' || !cloudModeRef.current) {
        setSaveStatus('local');
        setLastSavedAt(formatClockTime());
        return;
      }
      setSaveStatus('saving');
      void task()
        .then(() => {
          setSaveStatus('saved');
          setLastSavedAt(formatClockTime());
        })
        .catch((err) => {
          fallbackToLocal(err);
        });
    },
    [user, fallbackToLocal]
  );

  const derived = useMemo(
    () => deriveSimulationInputs(profile, incomeSources, expenses, loans),
    [profile, incomeSources, expenses, loans]
  );

  const baselineSimulation = useMemo(
    () =>
      runFinancialSimulation(
        derived.effectiveProfile,
        derived.effectiveExpenses,
        BASELINE_NO_PURCHASE_SCENARIO
      ),
    [derived.effectiveProfile, derived.effectiveExpenses]
  );

  const simulation = useMemo(
    () =>
      runFinancialSimulation(
        derived.effectiveProfile,
        derived.effectiveExpenses,
        scenario
      ),
    [derived.effectiveProfile, derived.effectiveExpenses, scenario]
  );

  const activePresets = useMemo(() => {
    if (profile.currency === 'INR') return SCENARIO_PRESETS;
    return SCENARIO_PRESETS.map((p) => ({
      ...p,
      totalCost: Math.max(10, Math.round(p.totalCost / 80)),
      downPayment: Math.round(p.downPayment / 80),
    }));
  }, [profile.currency]);

  const scheduleProfileCloudSync = useCallback(
    (nextProfile: UserProfile) => {
      if (!user || user.provider !== 'firebase' || !cloudModeRef.current) {
        setSaveStatus('local');
        setLastSavedAt(formatClockTime());
        return;
      }
      setSaveStatus('saving');
      if (profileDebounceRef.current !== null) {
        window.clearTimeout(profileDebounceRef.current);
      }
      profileDebounceRef.current = window.setTimeout(() => {
        profileDebounceRef.current = null;
        void updateUserProfileDoc(user.uid, nextProfile, user.email || 'user@finwise.app')
          .then(() => {
            setSaveStatus('saved');
            setLastSavedAt(formatClockTime());
          })
          .catch((err) => {
            fallbackToLocal(err);
          });
      }, 450);
    },
    [user, fallbackToLocal]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      if (!user) return;
      setProfile((prev) => {
        const next = { ...prev, ...patch };
        persistLocalBackup({ profile: next });
        scheduleProfileCloudSync(next);
        return next;
      });
    },
    [user, persistLocalBackup, scheduleProfileCloudSync]
  );

  const switchCurrency = useCallback(
    (nextCurrency: CurrencyCode) => {
      if (!user || profile.currency === nextCurrency) return;
      clearTimers();

      const factor = nextCurrency === 'USD' ? 1 / 80 : 80;
      const roundVal = (n: number) => Math.max(0, Math.round(n * factor));

      const nextIncomes = incomeSources.map((s) => ({
        ...s,
        amount: roundVal(s.amount),
      }));
      const nextSumIncome = nextIncomes.reduce((acc, s) => acc + s.amount, 0);

      const nextProfile: UserProfile = {
        ...profile,
        currency: nextCurrency,
        monthlyIncome: nextSumIncome,
        irregularAllowance: roundVal(profile.irregularAllowance),
        currentSavings: roundVal(profile.currentSavings),
        emergencyFundAmount: roundVal(profile.emergencyFundAmount ?? 0),
        monthlySavingsTarget: roundVal(profile.monthlySavingsTarget),
      };

      const nextExpenses = expenses.map((e) => ({
        ...e,
        amount: Math.max(1, roundVal(e.amount)),
      }));

      const nextLoans = loans.map((l) => ({
        ...l,
        principal: Math.max(1, roundVal(l.principal)),
      }));

      const nextScenario: ScenarioInput = {
        ...scenario,
        totalCost: Math.max(5, roundVal(scenario.totalCost)),
        downPayment: roundVal(scenario.downPayment),
      };

      setProfile(nextProfile);
      setIncomeSources(nextIncomes);
      setExpenses(nextExpenses);
      setLoans(nextLoans);
      setScenarioState(nextScenario);
      setAnalysis(null);

      const snapshot: PersonalFinancialSnapshot = {
        profile: nextProfile,
        incomeSources: nextIncomes,
        expenses: nextExpenses,
        loans: nextLoans,
        savedSimulations,
      };
      persistLocalBackup(snapshot);

      runCloudTask(() =>
        syncFullSnapshotToFirestore(user.uid, snapshot, user.email || 'user@finwise.app')
      );
    },
    [
      user,
      profile,
      incomeSources,
      expenses,
      loans,
      savedSimulations,
      scenario,
      persistLocalBackup,
      runCloudTask,
    ]
  );

  // Income Source CRUD
  const addIncomeSource = useCallback(
    (source: Omit<IncomeSource, 'id'>) => {
      if (!user) return;
      const created: IncomeSource = {
        id: `inc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: source.name.trim(),
        amount: Math.max(0, Number(source.amount) || 0),
      };
      const nextIncomes = [...latestStateRef.current.incomeSources, created];
      const totalIncome = nextIncomes.reduce((s, i) => s + i.amount, 0);
      const nextProfile = { ...latestStateRef.current.profile, monthlyIncome: Math.round(totalIncome) };

      setIncomeSources(nextIncomes);
      setProfile(nextProfile);
      persistLocalBackup({ incomeSources: nextIncomes, profile: nextProfile });

      runCloudTask(async () => {
        await saveIncomeSourceDoc(user.uid, created, true);
        await updateUserProfileDoc(user.uid, nextProfile, user.email || 'user@finwise.app');
      });
    },
    [user, persistLocalBackup, runCloudTask]
  );

  const updateIncomeSource = useCallback(
    (id: string, patch: Partial<Omit<IncomeSource, 'id'>>) => {
      if (!user) return;
      let updated: IncomeSource | null = null;
      const nextIncomes = latestStateRef.current.incomeSources.map((src) => {
        if (src.id !== id) return src;
        updated = {
          ...src,
          ...patch,
          amount:
            patch.amount !== undefined ? Math.max(0, Number(patch.amount) || 0) : src.amount,
        };
        return updated;
      });
      if (!updated) return;
      const totalIncome = nextIncomes.reduce((s, i) => s + i.amount, 0);
      const nextProfile = { ...latestStateRef.current.profile, monthlyIncome: Math.round(totalIncome) };

      setIncomeSources(nextIncomes);
      setProfile(nextProfile);
      persistLocalBackup({ incomeSources: nextIncomes, profile: nextProfile });

      const target = updated;
      runCloudTask(async () => {
        await saveIncomeSourceDoc(user.uid, target, false);
        await updateUserProfileDoc(user.uid, nextProfile, user.email || 'user@finwise.app');
      });
    },
    [user, persistLocalBackup, runCloudTask]
  );

  const deleteIncomeSource = useCallback(
    (id: string) => {
      if (!user) return;
      const nextIncomes = latestStateRef.current.incomeSources.filter((src) => src.id !== id);
      const totalIncome = nextIncomes.reduce((s, i) => s + i.amount, 0);
      const nextProfile = { ...latestStateRef.current.profile, monthlyIncome: Math.round(totalIncome) };

      setIncomeSources(nextIncomes);
      setProfile(nextProfile);
      persistLocalBackup({ incomeSources: nextIncomes, profile: nextProfile });

      runCloudTask(async () => {
        await deleteIncomeSourceDoc(user.uid, id);
        await updateUserProfileDoc(user.uid, nextProfile, user.email || 'user@finwise.app');
      });
    },
    [user, persistLocalBackup, runCloudTask]
  );

  // Expense CRUD (Fixed, Variable, Subscriptions)
  const addExpense = useCallback(
    (item: Omit<ExpenseItem, 'id'>) => {
      if (!user) return;
      const created: ExpenseItem = {
        ...item,
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: item.title.trim(),
        amount: Math.max(1, Number(item.amount) || 1),
      };
      const nextExpenses = [created, ...latestStateRef.current.expenses];
      setExpenses(nextExpenses);
      persistLocalBackup({ expenses: nextExpenses });
      runCloudTask(() => addExpenseDoc(user.uid, created));
    },
    [user, persistLocalBackup, runCloudTask]
  );

  const updateExpense = useCallback(
    (id: string, patch: Partial<Omit<ExpenseItem, 'id'>>) => {
      if (!user) return;
      let updated: ExpenseItem | null = null;
      const nextExpenses = latestStateRef.current.expenses.map((exp) => {
        if (exp.id !== id) return exp;
        updated = {
          ...exp,
          ...patch,
          amount:
            patch.amount !== undefined ? Math.max(1, Number(patch.amount) || 1) : exp.amount,
        };
        return updated;
      });
      if (!updated) return;
      setExpenses(nextExpenses);
      persistLocalBackup({ expenses: nextExpenses });
      const target = updated;
      runCloudTask(() => updateExpenseDoc(user.uid, target));
    },
    [user, persistLocalBackup, runCloudTask]
  );

  const toggleExpense = useCallback(
    (id: string) => {
      if (!user) return;
      const target = latestStateRef.current.expenses.find((e) => e.id === id);
      if (!target) return;
      soundEngine.playUiClick();
      const nextActive = !target.active;
      const nextExpenses = latestStateRef.current.expenses.map((e) =>
        e.id === id ? { ...e, active: nextActive } : e
      );
      setExpenses(nextExpenses);
      persistLocalBackup({ expenses: nextExpenses });
      runCloudTask(() => toggleExpenseDoc(user.uid, id, nextActive));
    },
    [user, persistLocalBackup, runCloudTask]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      if (!user) return;
      const nextExpenses = latestStateRef.current.expenses.filter((e) => e.id !== id);
      setExpenses(nextExpenses);
      persistLocalBackup({ expenses: nextExpenses });
      runCloudTask(() => deleteExpenseDoc(user.uid, id));
    },
    [user, persistLocalBackup, runCloudTask]
  );

  // Loans / EMIs CRUD
  const addLoan = useCallback(
    (loan: Omit<LoanItem, 'id'>) => {
      if (!user) return;
      const created: LoanItem = {
        id: `loan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: loan.name.trim(),
        principal: Math.max(1, Number(loan.principal) || 1),
        annualInterestRate: Math.max(0, Math.min(60, Number(loan.annualInterestRate) || 0)),
        tenureMonths: Math.max(1, Math.min(480, Math.round(Number(loan.tenureMonths) || 12))),
        active: loan.active,
      };
      const nextLoans = [...latestStateRef.current.loans, created];
      setLoans(nextLoans);
      persistLocalBackup({ loans: nextLoans });
      runCloudTask(() => saveLoanDoc(user.uid, created, true));
    },
    [user, persistLocalBackup, runCloudTask]
  );

  const updateLoan = useCallback(
    (id: string, patch: Partial<Omit<LoanItem, 'id'>>) => {
      if (!user) return;
      let updated: LoanItem | null = null;
      const nextLoans = latestStateRef.current.loans.map((l) => {
        if (l.id !== id) return l;
        updated = {
          ...l,
          ...patch,
          principal:
            patch.principal !== undefined ? Math.max(1, Number(patch.principal) || 1) : l.principal,
          annualInterestRate:
            patch.annualInterestRate !== undefined
              ? Math.max(0, Math.min(60, Number(patch.annualInterestRate) || 0))
              : l.annualInterestRate,
          tenureMonths:
            patch.tenureMonths !== undefined
              ? Math.max(1, Math.min(480, Math.round(Number(patch.tenureMonths) || 1)))
              : l.tenureMonths,
        };
        return updated;
      });
      if (!updated) return;
      setLoans(nextLoans);
      persistLocalBackup({ loans: nextLoans });
      const target = updated;
      runCloudTask(() => saveLoanDoc(user.uid, target, false));
    },
    [user, persistLocalBackup, runCloudTask]
  );

  const toggleLoan = useCallback(
    (id: string) => {
      const target = latestStateRef.current.loans.find((l) => l.id === id);
      if (!target) return;
      soundEngine.playUiClick();
      updateLoan(id, { active: !target.active });
    },
    [updateLoan]
  );

  const deleteLoan = useCallback(
    (id: string) => {
      if (!user) return;
      const nextLoans = latestStateRef.current.loans.filter((l) => l.id !== id);
      setLoans(nextLoans);
      persistLocalBackup({ loans: nextLoans });
      runCloudTask(() => deleteLoanDoc(user.uid, id));
    },
    [user, persistLocalBackup, runCloudTask]
  );

  // Scenario & Snapshots
  const updateScenario = useCallback((patch: Partial<ScenarioInput>) => {
    setScenarioState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setScenario = useCallback((next: ScenarioInput) => {
    setScenarioState(next);
    setAnalysis(null);
  }, []);

  const selectPreset = useCallback((preset: ScenarioInput) => {
    setScenarioState(preset);
    setAnalysis(null);
  }, []);

  const saveSnapshot = useCallback(() => {
    if (!user) return;
    const entry: SavedSimulation = {
      id: `sim-${Date.now()}`,
      savedAt: formatClockTime(),
      scenario: { ...scenario },
      healthScore: simulation.metrics.score,
      minBalance: simulation.metrics.minProjectedBalance,
      monthlyOutflow: simulation.metrics.monthlyScenarioOutflow,
      aiVerdict: analysis?.verdict,
    };
    const nextSims = [entry, ...latestStateRef.current.savedSimulations];
    setSavedSimulations(nextSims);
    persistLocalBackup({ savedSimulations: nextSims });
    setJustSavedSnapshot(true);
    window.setTimeout(() => setJustSavedSnapshot(false), 1600);
    runCloudTask(() => saveSimulationDoc(user.uid, entry));
  }, [user, scenario, simulation.metrics, analysis, persistLocalBackup, runCloudTask]);

  const deleteSimulation = useCallback(
    (id: string) => {
      if (!user) return;
      const nextSims = latestStateRef.current.savedSimulations.filter((s) => s.id !== id);
      setSavedSimulations(nextSims);
      persistLocalBackup({ savedSimulations: nextSims });
      runCloudTask(() => deleteSimulationDoc(user.uid, id));
    },
    [user, persistLocalBackup, runCloudTask]
  );

  // Gemini AI integration (uses user's Home data via derived.effectiveProfile & effectiveExpenses)
  const runAiAnalysis = useCallback(async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: derived.effectiveProfile,
          expenses: derived.effectiveExpenses,
          scenario,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to generate AI decision analysis.');
      }
      setAnalysis(data as AiDecisionAnalysis);
      soundEngine.playSaveChime();
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'AI analysis request failed.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  }, [derived.effectiveProfile, derived.effectiveExpenses, scenario]);

  const sendChat = useCallback(
    async (text: string) => {
      const userMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: formatClockTime(),
      };
      const nextHistory = [...chatMessages, userMsg];
      setChatMessages(nextHistory);
      setIsChatting(true);
      setChatError(null);
      try {
        const response = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profile: derived.effectiveProfile,
            expenses: derived.effectiveExpenses,
            scenario,
            history: nextHistory,
            message: text,
          }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Failed to get AI response.');
        }
        const aiMsg: ChatMessage = {
          id: `msg-${Date.now() + 1}`,
          role: 'assistant',
          content: data.reply,
          timestamp: formatClockTime(),
        };
        setChatMessages((prev) => [...prev, aiMsg]);
      } catch (err) {
        setChatError(err instanceof Error ? err.message : 'Chat failed.');
      } finally {
        setIsChatting(false);
      }
    },
    [chatMessages, derived.effectiveProfile, derived.effectiveExpenses, scenario]
  );

  const clearAnalysis = useCallback(() => setAnalysis(null), []);

  const saveNow = useCallback(async () => {
    if (!user) return;
    clearTimers();
    const snapshot = latestStateRef.current;
    saveLocalFinancialSnapshot(user.uid, snapshot);

    if (user.provider === 'firebase' && cloudModeRef.current) {
      setSaveStatus('saving');
      try {
        await syncFullSnapshotToFirestore(
          user.uid,
          snapshot,
          user.email || 'user@finwise.app'
        );
        setSaveStatus('saved');
        setLastSavedAt(formatClockTime());
        soundEngine.playSaveChime();
      } catch (err) {
        fallbackToLocal(err);
      }
    } else {
      setSaveStatus('local');
      setLastSavedAt(formatClockTime());
      soundEngine.playSaveChime();
    }
  }, [user, fallbackToLocal]);

  const resetDefaults = useCallback(() => {
    if (!user) return;
    clearTimers();
    const fresh =
      user.provider === 'local'
        ? resetLocalFinancialSnapshot(user.uid, user.displayName)
        : buildDefaultSnapshot(user.displayName);

    setProfile(fresh.profile);
    setIncomeSources(fresh.incomeSources);
    setExpenses(fresh.expenses);
    setLoans(fresh.loans);
    setSavedSimulations(fresh.savedSimulations);
    setScenarioState(SCENARIO_PRESETS[0]);
    setAnalysis(null);
    setChatMessages([]);
    saveLocalFinancialSnapshot(user.uid, fresh);

    runCloudTask(() =>
      resetUserAccountData(user.uid, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
      })
    );
  }, [user, runCloudTask]);

  const value = useMemo<FinanceContextValue>(
    () => ({
      dataLoading,
      storageMode,
      storageNotice,
      saveStatus,
      lastSavedAt,
      profile,
      incomeSources,
      expenses,
      loans,
      savedSimulations,
      scenario,
      activePresets,
      effectiveProfile: derived.effectiveProfile,
      effectiveExpenses: derived.effectiveExpenses,
      totalIncomeFromSources: derived.totalIncomeFromSources,
      totalLoanEmi: derived.totalLoanEmi,
      baselineSimulation,
      simulation,
      justSavedSnapshot,
      analysis,
      isAnalyzing,
      analysisError,
      chatMessages,
      isChatting,
      chatError,
      updateProfile,
      switchCurrency,
      addIncomeSource,
      updateIncomeSource,
      deleteIncomeSource,
      addExpense,
      updateExpense,
      toggleExpense,
      deleteExpense,
      addLoan,
      updateLoan,
      toggleLoan,
      deleteLoan,
      updateScenario,
      setScenario,
      selectPreset,
      saveSnapshot,
      deleteSimulation,
      runAiAnalysis,
      sendChat,
      clearAnalysis,
      saveNow,
      resetDefaults,
    }),
    [
      dataLoading,
      storageMode,
      storageNotice,
      saveStatus,
      lastSavedAt,
      profile,
      incomeSources,
      expenses,
      loans,
      savedSimulations,
      scenario,
      activePresets,
      derived.effectiveProfile,
      derived.effectiveExpenses,
      derived.totalIncomeFromSources,
      derived.totalLoanEmi,
      baselineSimulation,
      simulation,
      justSavedSnapshot,
      analysis,
      isAnalyzing,
      analysisError,
      chatMessages,
      isChatting,
      chatError,
      updateProfile,
      switchCurrency,
      addIncomeSource,
      updateIncomeSource,
      deleteIncomeSource,
      addExpense,
      updateExpense,
      toggleExpense,
      deleteExpense,
      addLoan,
      updateLoan,
      toggleLoan,
      deleteLoan,
      updateScenario,
      setScenario,
      selectPreset,
      saveSnapshot,
      deleteSimulation,
      runAiAnalysis,
      sendChat,
      clearAnalysis,
      saveNow,
      resetDefaults,
    ]
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside a FinanceProvider.');
  }
  return ctx;
}
