import type { AppUser } from '../types/finance';

interface StoredLocalUser {
  uid: string;
  email: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

const USERS_KEY = 'finwise_local_auth_users_v1';
const SESSION_KEY = 'finwise_local_auth_session_v1';

function readUsers(): StoredLocalUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredLocalUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  if (crypto?.subtle?.digest) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Minimal deterministic fallback if SubtleCrypto is unavailable (e.g. non-HTTPS context)
  let h = 2166136261;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i];
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function createUid(): string {
  if (crypto?.randomUUID) {
    return `local_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
  }
  return `local_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getLocalSession(): AppUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppUser;
    if (!parsed?.uid || !parsed?.email) return null;
    return { ...parsed, provider: 'local' };
  } catch {
    return null;
  }
}

export function clearLocalSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

function saveLocalSession(user: AppUser): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export async function localSignUp(
  displayName: string,
  email: string,
  password: string
): Promise<AppUser> {
  const normalizedEmail = email.trim().toLowerCase();
  const cleanName = displayName.trim();
  const users = readUsers();

  if (users.some((u) => u.email === normalizedEmail)) {
    throw new Error('An account with this email already exists. Please log in instead.');
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const newUser: StoredLocalUser = {
    uid: createUid(),
    email: normalizedEmail,
    displayName: cleanName,
    passwordSalt: salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  writeUsers(users);

  const appUser: AppUser = {
    uid: newUser.uid,
    email: newUser.email,
    displayName: newUser.displayName,
    provider: 'local',
  };
  saveLocalSession(appUser);
  return appUser;
}

export async function localLogin(email: string, password: string): Promise<AppUser> {
  const normalizedEmail = email.trim().toLowerCase();
  const users = readUsers();
  const existing = users.find((u) => u.email === normalizedEmail);

  if (!existing) {
    throw new Error('No account found for this email. Please sign up first.');
  }

  const hash = await hashPassword(password, existing.passwordSalt);
  if (hash !== existing.passwordHash) {
    throw new Error('Incorrect password. Please try again.');
  }

  const appUser: AppUser = {
    uid: existing.uid,
    email: existing.email,
    displayName: existing.displayName,
    provider: 'local',
  };
  saveLocalSession(appUser);
  return appUser;
}
