import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_EXPENSES,
  DEFAULT_INCOME_SOURCES,
  DEFAULT_PROFILE,
} from '../data/defaultState';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CurrencyCode,
  ExpenseBucket,
  ExpenseCategory,
  ExpenseItem,
  IncomeSource,
  LoanItem,
  PersonalFinancialSnapshot,
  SavedSimulation,
  ScenarioInput,
  ScenarioType,
  UserProfile,
} from '../types/finance';

function sanitizeString(value: string, maxLen: number, fallback: string): string {
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function sanitizeId(id: string, fallbackPrefix: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

export interface InitUserLike {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export async function ensureUserInitialized(user: InitUserLike): Promise<void> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) return;

    const displayName = sanitizeString(
      user.displayName || user.email?.split('@')[0] || DEFAULT_PROFILE.name,
      80,
      DEFAULT_PROFILE.name
    );
    const email = sanitizeString(
      user.email || 'user@finwise.app',
      120,
      'user@finwise.app'
    );

    // Create parent profile first so security rules' exists(/users/{uid}) check passes for subcollections
    await setDoc(userRef, {
      uid: user.uid,
      name: displayName,
      email,
      currency: DEFAULT_PROFILE.currency,
      monthlyIncome: DEFAULT_PROFILE.monthlyIncome,
      irregularAllowance: DEFAULT_PROFILE.irregularAllowance,
      currentSavings: DEFAULT_PROFILE.currentSavings,
      emergencyFundAmount: DEFAULT_PROFILE.emergencyFundAmount ?? 0,
      emergencyGoalMonths: DEFAULT_PROFILE.emergencyGoalMonths,
      monthlySavingsTarget: DEFAULT_PROFILE.monthlySavingsTarget,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    DEFAULT_EXPENSES.forEach((exp) => {
      const expRef = doc(db, 'users', user.uid, 'expenses', exp.id);
      const payload: Record<string, unknown> = {
        ownerId: user.uid,
        title: sanitizeString(exp.title, 100, 'Expense'),
        amount: clampNumber(exp.amount, 1, 100000000),
        category: exp.category,
        isRecurring: exp.isRecurring,
        date: exp.date.slice(0, 20),
        active: exp.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (exp.expenseType) payload.expenseType = exp.expenseType;
      batch.set(expRef, payload);
    });

    DEFAULT_INCOME_SOURCES.forEach((src) => {
      const srcRef = doc(db, 'users', user.uid, 'incomeSources', src.id);
      batch.set(srcRef, {
        ownerId: user.uid,
        name: sanitizeString(src.name, 100, 'Income'),
        amount: clampNumber(src.amount, 0, 100000000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function loadUserFinancialSnapshot(
  user: InitUserLike
): Promise<PersonalFinancialSnapshot> {
  await ensureUserInitialized(user);
  const uid = user.uid;

  const [profileSnap, expSnap, incSnap, loanSnap, simSnap] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    getDocs(query(collection(db, 'users', uid, 'expenses'), where('ownerId', '==', uid))),
    getDocs(
      query(collection(db, 'users', uid, 'incomeSources'), where('ownerId', '==', uid))
    ),
    getDocs(query(collection(db, 'users', uid, 'loans'), where('ownerId', '==', uid))),
    getDocs(
      query(collection(db, 'users', uid, 'simulations'), where('ownerId', '==', uid))
    ),
  ]);

  const d = profileSnap.data() ?? {};
  const profile: UserProfile = {
    name: String(d.name ?? user.displayName ?? DEFAULT_PROFILE.name),
    currency: (d.currency === 'USD' ? 'USD' : 'INR') as CurrencyCode,
    monthlyIncome: Number(d.monthlyIncome ?? DEFAULT_PROFILE.monthlyIncome),
    irregularAllowance: Number(d.irregularAllowance ?? 0),
    currentSavings: Number(d.currentSavings ?? DEFAULT_PROFILE.currentSavings),
    emergencyFundAmount: Number(
      d.emergencyFundAmount ?? DEFAULT_PROFILE.emergencyFundAmount ?? 0
    ),
    emergencyGoalMonths: Number(
      d.emergencyGoalMonths ?? DEFAULT_PROFILE.emergencyGoalMonths
    ),
    monthlySavingsTarget: Number(
      d.monthlySavingsTarget ?? DEFAULT_PROFILE.monthlySavingsTarget
    ),
  };

  const expenses: ExpenseItem[] = expSnap.docs
    .map((docSnap) => {
      const e = docSnap.data();
      return {
        id: docSnap.id,
        title: String(e.title ?? 'Expense'),
        amount: Number(e.amount ?? 0),
        category: (e.category ?? 'Lifestyle') as ExpenseCategory,
        isRecurring: Boolean(e.isRecurring),
        date: String(e.date ?? ''),
        active: Boolean(e.active),
        expenseType: e.expenseType ? (e.expenseType as ExpenseBucket) : undefined,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  let incomeSources: IncomeSource[] = incSnap.docs.map((docSnap) => {
    const s = docSnap.data();
    return {
      id: docSnap.id,
      name: String(s.name ?? 'Income'),
      amount: Number(s.amount ?? 0),
    };
  });

  // Backfill incomeSources from legacy profile.monthlyIncome if user predated the subcollection
  if (incomeSources.length === 0 && profile.monthlyIncome > 0) {
    const legacyIncome: IncomeSource[] = [
      { id: 'inc-1', name: 'Primary Income', amount: profile.monthlyIncome },
    ];
    if (profile.irregularAllowance > 0) {
      legacyIncome.push({
        id: 'inc-2',
        name: 'Irregular / Freelance (avg)',
        amount: Math.round(profile.irregularAllowance * 0.5),
      });
    }
    incomeSources = legacyIncome;
  }

  const loans: LoanItem[] = loanSnap.docs.map((docSnap) => {
    const l = docSnap.data();
    return {
      id: docSnap.id,
      name: String(l.name ?? 'Loan'),
      principal: Number(l.principal ?? 0),
      annualInterestRate: Number(l.annualInterestRate ?? 0),
      tenureMonths: Number(l.tenureMonths ?? 12),
      active: Boolean(l.active),
    };
  });

  const savedSimulations: SavedSimulation[] = simSnap.docs
    .map((docSnap) => {
      const s = docSnap.data();
      const scenario: ScenarioInput = {
        id: docSnap.id,
        title: String(s.scenarioTitle ?? 'Saved Scenario'),
        scenarioType: (s.scenarioType ?? 'emi') as ScenarioType,
        totalCost: Number(s.totalCost ?? 0),
        downPayment: Number(s.downPayment ?? 0),
        tenureMonths: Number(s.tenureMonths ?? 6),
        annualInterestRate: Number(s.annualInterestRate ?? 0),
        startMonth: Number(s.startMonth ?? 0),
      };
      return {
        id: docSnap.id,
        savedAt: String(s.savedAtLabel ?? ''),
        scenario,
        healthScore: Number(s.healthScore ?? 0),
        minBalance: Number(s.minBalance ?? 0),
        monthlyOutflow: Number(s.monthlyOutflow ?? 0),
        aiVerdict: s.aiVerdict ? (s.aiVerdict as SavedSimulation['aiVerdict']) : undefined,
      };
    })
    .sort((a, b) => b.id.localeCompare(a.id));

  return { profile, incomeSources, expenses, loans, savedSimulations };
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      onData({
        name: String(d.name ?? DEFAULT_PROFILE.name),
        currency: (d.currency === 'USD' ? 'USD' : 'INR') as CurrencyCode,
        monthlyIncome: Number(d.monthlyIncome ?? DEFAULT_PROFILE.monthlyIncome),
        irregularAllowance: Number(d.irregularAllowance ?? DEFAULT_PROFILE.irregularAllowance),
        currentSavings: Number(d.currentSavings ?? DEFAULT_PROFILE.currentSavings),
        emergencyFundAmount: Number(
          d.emergencyFundAmount ?? DEFAULT_PROFILE.emergencyFundAmount ?? 0
        ),
        emergencyGoalMonths: Number(d.emergencyGoalMonths ?? DEFAULT_PROFILE.emergencyGoalMonths),
        monthlySavingsTarget: Number(d.monthlySavingsTarget ?? DEFAULT_PROFILE.monthlySavingsTarget),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function updateUserProfileDoc(
  uid: string,
  profile: UserProfile,
  email: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: sanitizeString(profile.name, 80, DEFAULT_PROFILE.name),
      email: sanitizeString(email, 120, 'user@finwise.app'),
      currency: profile.currency,
      monthlyIncome: clampNumber(profile.monthlyIncome, 0, 100000000),
      irregularAllowance: clampNumber(profile.irregularAllowance, 0, 100000000),
      currentSavings: clampNumber(profile.currentSavings, 0, 1000000000),
      emergencyFundAmount: clampNumber(profile.emergencyFundAmount ?? 0, 0, 1000000000),
      emergencyGoalMonths: Math.round(clampNumber(profile.emergencyGoalMonths, 1, 12)),
      monthlySavingsTarget: clampNumber(profile.monthlySavingsTarget, 0, 100000000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveIncomeSourceDoc(
  uid: string,
  source: IncomeSource,
  isNew: boolean
): Promise<void> {
  const id = sanitizeId(source.id, 'inc');
  const path = `users/${uid}/incomeSources/${id}`;
  const ref = doc(db, 'users', uid, 'incomeSources', id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        name: sanitizeString(source.name, 100, 'Income'),
        amount: clampNumber(source.amount, 0, 100000000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: sanitizeString(source.name, 100, 'Income'),
        amount: clampNumber(source.amount, 0, 100000000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteIncomeSourceDoc(uid: string, sourceId: string): Promise<void> {
  const id = sanitizeId(sourceId, 'inc');
  const path = `users/${uid}/incomeSources/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'incomeSources', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveLoanDoc(
  uid: string,
  loan: LoanItem,
  isNew: boolean
): Promise<void> {
  const id = sanitizeId(loan.id, 'loan');
  const path = `users/${uid}/loans/${id}`;
  const ref = doc(db, 'users', uid, 'loans', id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        name: sanitizeString(loan.name, 100, 'Loan'),
        principal: clampNumber(loan.principal, 1, 1000000000),
        annualInterestRate: clampNumber(loan.annualInterestRate, 0, 60),
        tenureMonths: Math.round(clampNumber(loan.tenureMonths, 1, 480)),
        active: Boolean(loan.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: sanitizeString(loan.name, 100, 'Loan'),
        principal: clampNumber(loan.principal, 1, 1000000000),
        annualInterestRate: clampNumber(loan.annualInterestRate, 0, 60),
        tenureMonths: Math.round(clampNumber(loan.tenureMonths, 1, 480)),
        active: Boolean(loan.active),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteLoanDoc(uid: string, loanId: string): Promise<void> {
  const id = sanitizeId(loanId, 'loan');
  const path = `users/${uid}/loans/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'loans', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addExpenseDoc(
  uid: string,
  item: ExpenseItem
): Promise<void> {
  const id = sanitizeId(item.id, 'exp');
  const path = `users/${uid}/expenses/${id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      title: sanitizeString(item.title, 100, 'Expense'),
      amount: clampNumber(item.amount, 1, 100000000),
      category: item.category,
      isRecurring: Boolean(item.isRecurring),
      date: sanitizeString(item.date, 20, new Date().toISOString().slice(0, 10)),
      active: Boolean(item.active),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (item.expenseType) {
      payload.expenseType = item.expenseType;
    }
    await setDoc(doc(db, 'users', uid, 'expenses', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpenseDoc(
  uid: string,
  item: ExpenseItem
): Promise<void> {
  const id = sanitizeId(item.id, 'exp');
  const path = `users/${uid}/expenses/${id}`;
  try {
    const payload: Record<string, unknown> = {
      title: sanitizeString(item.title, 100, 'Expense'),
      amount: clampNumber(item.amount, 1, 100000000),
      category: item.category,
      isRecurring: Boolean(item.isRecurring),
      date: sanitizeString(item.date, 20, new Date().toISOString().slice(0, 10)),
      active: Boolean(item.active),
      updatedAt: serverTimestamp(),
    };
    if (item.expenseType) {
      payload.expenseType = item.expenseType;
    }
    await updateDoc(doc(db, 'users', uid, 'expenses', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleExpenseDoc(
  uid: string,
  expenseId: string,
  active: boolean
): Promise<void> {
  const id = sanitizeId(expenseId, 'exp');
  const path = `users/${uid}/expenses/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'expenses', id), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpenseDoc(uid: string, expenseId: string): Promise<void> {
  const id = sanitizeId(expenseId, 'exp');
  const path = `users/${uid}/expenses/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function switchCurrencyBatch(
  uid: string,
  profile: UserProfile,
  incomeSources: IncomeSource[],
  expenses: ExpenseItem[],
  loans: LoanItem[],
  email: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      name: sanitizeString(profile.name, 80, DEFAULT_PROFILE.name),
      email: sanitizeString(email, 120, 'user@finwise.app'),
      currency: profile.currency,
      monthlyIncome: clampNumber(profile.monthlyIncome, 0, 100000000),
      irregularAllowance: clampNumber(profile.irregularAllowance, 0, 100000000),
      currentSavings: clampNumber(profile.currentSavings, 0, 1000000000),
      emergencyFundAmount: clampNumber(profile.emergencyFundAmount ?? 0, 0, 1000000000),
      emergencyGoalMonths: Math.round(clampNumber(profile.emergencyGoalMonths, 1, 12)),
      monthlySavingsTarget: clampNumber(profile.monthlySavingsTarget, 0, 100000000),
      updatedAt: serverTimestamp(),
    });

    incomeSources.forEach((src) => {
      batch.set(
        doc(db, 'users', uid, 'incomeSources', sanitizeId(src.id, 'inc')),
        {
          ownerId: uid,
          name: sanitizeString(src.name, 100, 'Income'),
          amount: clampNumber(src.amount, 0, 100000000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    });

    expenses.forEach((exp) => {
      batch.update(doc(db, 'users', uid, 'expenses', sanitizeId(exp.id, 'exp')), {
        amount: clampNumber(exp.amount, 1, 100000000),
        updatedAt: serverTimestamp(),
      });
    });

    loans.forEach((loan) => {
      batch.update(doc(db, 'users', uid, 'loans', sanitizeId(loan.id, 'loan')), {
        principal: clampNumber(loan.principal, 1, 1000000000),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSimulationDoc(
  uid: string,
  snapshot: SavedSimulation
): Promise<void> {
  const id = sanitizeId(snapshot.id, 'sim');
  const path = `users/${uid}/simulations/${id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      savedAtLabel: sanitizeString(snapshot.savedAt, 40, 'Just now'),
      scenarioTitle: sanitizeString(snapshot.scenario.title, 100, 'Scenario'),
      scenarioType: snapshot.scenario.scenarioType,
      totalCost: clampNumber(snapshot.scenario.totalCost, 0, 100000000),
      downPayment: clampNumber(snapshot.scenario.downPayment, 0, 100000000),
      tenureMonths: Math.round(clampNumber(snapshot.scenario.tenureMonths, 1, 36)),
      annualInterestRate: clampNumber(snapshot.scenario.annualInterestRate, 0, 60),
      startMonth: Math.round(clampNumber(snapshot.scenario.startMonth, 0, 11)),
      healthScore: clampNumber(snapshot.healthScore, 0, 100),
      minBalance: Number.isFinite(snapshot.minBalance) ? snapshot.minBalance : 0,
      monthlyOutflow: clampNumber(snapshot.monthlyOutflow, 0, 100000000),
      createdAt: serverTimestamp(),
    };
    if (snapshot.aiVerdict) {
      payload.aiVerdict = snapshot.aiVerdict;
    }
    await setDoc(doc(db, 'users', uid, 'simulations', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSimulationDoc(uid: string, simulationId: string): Promise<void> {
  const id = sanitizeId(simulationId, 'sim');
  const path = `users/${uid}/simulations/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'simulations', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncFullSnapshotToFirestore(
  uid: string,
  snapshot: PersonalFinancialSnapshot,
  email: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const existingProfile = await getDoc(userRef);

    if (!existingProfile.exists()) {
      await setDoc(userRef, {
        uid,
        name: sanitizeString(snapshot.profile.name, 80, DEFAULT_PROFILE.name),
        email: sanitizeString(email, 120, 'user@finwise.app'),
        currency: snapshot.profile.currency,
        monthlyIncome: clampNumber(snapshot.profile.monthlyIncome, 0, 100000000),
        irregularAllowance: clampNumber(snapshot.profile.irregularAllowance, 0, 100000000),
        currentSavings: clampNumber(snapshot.profile.currentSavings, 0, 1000000000),
        emergencyFundAmount: clampNumber(snapshot.profile.emergencyFundAmount ?? 0, 0, 1000000000),
        emergencyGoalMonths: Math.round(clampNumber(snapshot.profile.emergencyGoalMonths, 1, 12)),
        monthlySavingsTarget: clampNumber(snapshot.profile.monthlySavingsTarget, 0, 100000000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateUserProfileDoc(uid, snapshot.profile, email);
    }

    const [existingExp, existingInc, existingLoans] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'expenses'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'users', uid, 'incomeSources'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'users', uid, 'loans'), where('ownerId', '==', uid))),
    ]);

    const batch = writeBatch(db);

    const existingExpIds = new Set(existingExp.docs.map((d) => d.id));
    const nextExpIds = new Set(snapshot.expenses.map((e) => sanitizeId(e.id, 'exp')));
    existingExp.docs.forEach((d) => {
      if (!nextExpIds.has(d.id)) batch.delete(d.ref);
    });
    snapshot.expenses.forEach((exp) => {
      const id = sanitizeId(exp.id, 'exp');
      const ref = doc(db, 'users', uid, 'expenses', id);
      if (existingExpIds.has(id)) {
        const updatePayload: Record<string, unknown> = {
          title: sanitizeString(exp.title, 100, 'Expense'),
          amount: clampNumber(exp.amount, 1, 100000000),
          category: exp.category,
          isRecurring: Boolean(exp.isRecurring),
          date: sanitizeString(exp.date, 20, new Date().toISOString().slice(0, 10)),
          active: Boolean(exp.active),
          updatedAt: serverTimestamp(),
        };
        if (exp.expenseType) updatePayload.expenseType = exp.expenseType;
        batch.update(ref, updatePayload);
      } else {
        const createPayload: Record<string, unknown> = {
          ownerId: uid,
          title: sanitizeString(exp.title, 100, 'Expense'),
          amount: clampNumber(exp.amount, 1, 100000000),
          category: exp.category,
          isRecurring: Boolean(exp.isRecurring),
          date: sanitizeString(exp.date, 20, new Date().toISOString().slice(0, 10)),
          active: Boolean(exp.active),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (exp.expenseType) createPayload.expenseType = exp.expenseType;
        batch.set(ref, createPayload);
      }
    });

    const existingIncIds = new Set(existingInc.docs.map((d) => d.id));
    const nextIncIds = new Set(snapshot.incomeSources.map((s) => sanitizeId(s.id, 'inc')));
    existingInc.docs.forEach((d) => {
      if (!nextIncIds.has(d.id)) batch.delete(d.ref);
    });
    snapshot.incomeSources.forEach((src) => {
      const id = sanitizeId(src.id, 'inc');
      const ref = doc(db, 'users', uid, 'incomeSources', id);
      if (existingIncIds.has(id)) {
        batch.update(ref, {
          name: sanitizeString(src.name, 100, 'Income'),
          amount: clampNumber(src.amount, 0, 100000000),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ownerId: uid,
          name: sanitizeString(src.name, 100, 'Income'),
          amount: clampNumber(src.amount, 0, 100000000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    const existingLoanIds = new Set(existingLoans.docs.map((d) => d.id));
    const nextLoanIds = new Set(snapshot.loans.map((l) => sanitizeId(l.id, 'loan')));
    existingLoans.docs.forEach((d) => {
      if (!nextLoanIds.has(d.id)) batch.delete(d.ref);
    });
    snapshot.loans.forEach((loan) => {
      const id = sanitizeId(loan.id, 'loan');
      const ref = doc(db, 'users', uid, 'loans', id);
      if (existingLoanIds.has(id)) {
        batch.update(ref, {
          name: sanitizeString(loan.name, 100, 'Loan'),
          principal: clampNumber(loan.principal, 1, 1000000000),
          annualInterestRate: clampNumber(loan.annualInterestRate, 0, 60),
          tenureMonths: Math.round(clampNumber(loan.tenureMonths, 1, 480)),
          active: Boolean(loan.active),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ownerId: uid,
          name: sanitizeString(loan.name, 100, 'Loan'),
          principal: clampNumber(loan.principal, 1, 1000000000),
          annualInterestRate: clampNumber(loan.annualInterestRate, 0, 60),
          tenureMonths: Math.round(clampNumber(loan.tenureMonths, 1, 480)),
          active: Boolean(loan.active),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetUserAccountData(
  uid: string,
  user: InitUserLike
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const [existingExps, existingIncs, existingLoans] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'expenses'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'users', uid, 'incomeSources'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'users', uid, 'loans'), where('ownerId', '==', uid))),
    ]);

    const batch = writeBatch(db);
    existingExps.forEach((d) => batch.delete(d.ref));
    existingIncs.forEach((d) => batch.delete(d.ref));
    existingLoans.forEach((d) => batch.delete(d.ref));

    DEFAULT_EXPENSES.forEach((exp) => {
      const ref = doc(db, 'users', uid, 'expenses', exp.id);
      const payload: Record<string, unknown> = {
        ownerId: uid,
        title: exp.title,
        amount: exp.amount,
        category: exp.category,
        isRecurring: exp.isRecurring,
        date: exp.date,
        active: exp.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (exp.expenseType) payload.expenseType = exp.expenseType;
      batch.set(ref, payload);
    });

    DEFAULT_INCOME_SOURCES.forEach((src) => {
      const ref = doc(db, 'users', uid, 'incomeSources', src.id);
      batch.set(ref, {
        ownerId: uid,
        name: src.name,
        amount: src.amount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    batch.update(doc(db, 'users', uid), {
      name: sanitizeString(user.displayName || DEFAULT_PROFILE.name, 80, DEFAULT_PROFILE.name),
      email: sanitizeString(user.email || 'user@finwise.app', 120, 'user@finwise.app'),
      currency: DEFAULT_PROFILE.currency,
      monthlyIncome: DEFAULT_PROFILE.monthlyIncome,
      irregularAllowance: DEFAULT_PROFILE.irregularAllowance,
      currentSavings: DEFAULT_PROFILE.currentSavings,
      emergencyFundAmount: DEFAULT_PROFILE.emergencyFundAmount ?? 0,
      emergencyGoalMonths: DEFAULT_PROFILE.emergencyGoalMonths,
      monthlySavingsTarget: DEFAULT_PROFILE.monthlySavingsTarget,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
