import {
  DEFAULT_EXPENSES,
  DEFAULT_INCOME_SOURCES,
  DEFAULT_LOANS,
  DEFAULT_PROFILE,
  DEFAULT_SAVED_SIMULATIONS,
} from '../data/defaultState';
import type { PersonalFinancialSnapshot } from '../types/finance';

const STORAGE_PREFIX = 'finwise_user_data_v1_';

export function buildDefaultSnapshot(displayName?: string): PersonalFinancialSnapshot {
  return {
    profile: {
      ...DEFAULT_PROFILE,
      name: displayName?.trim() || DEFAULT_PROFILE.name,
    },
    incomeSources: DEFAULT_INCOME_SOURCES.map((s) => ({ ...s })),
    expenses: DEFAULT_EXPENSES.map((e) => ({ ...e })),
    loans: DEFAULT_LOANS.map((l) => ({ ...l })),
    savedSimulations: DEFAULT_SAVED_SIMULATIONS.map((s) => ({
      ...s,
      scenario: { ...s.scenario },
    })),
  };
}

export function loadLocalFinancialSnapshot(
  uid: string,
  displayName?: string
): PersonalFinancialSnapshot {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) {
      const seeded = buildDefaultSnapshot(displayName);
      saveLocalFinancialSnapshot(uid, seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<PersonalFinancialSnapshot>;
    const fallback = buildDefaultSnapshot(displayName);
    return {
      profile: { ...fallback.profile, ...(parsed.profile ?? {}) },
      incomeSources: Array.isArray(parsed.incomeSources)
        ? parsed.incomeSources
        : fallback.incomeSources,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : fallback.expenses,
      loans: Array.isArray(parsed.loans) ? parsed.loans : fallback.loans,
      savedSimulations: Array.isArray(parsed.savedSimulations)
        ? parsed.savedSimulations
        : fallback.savedSimulations,
    };
  } catch {
    return buildDefaultSnapshot(displayName);
  }
}

export function saveLocalFinancialSnapshot(
  uid: string,
  snapshot: PersonalFinancialSnapshot
): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${uid}`, JSON.stringify(snapshot));
  } catch (err) {
    console.warn('Unable to persist financial snapshot to localStorage:', err);
  }
}

export function resetLocalFinancialSnapshot(
  uid: string,
  displayName?: string
): PersonalFinancialSnapshot {
  const fresh = buildDefaultSnapshot(displayName);
  saveLocalFinancialSnapshot(uid, fresh);
  return fresh;
}
