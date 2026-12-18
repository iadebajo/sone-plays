import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { firebaseApp, auth } from './googleDriveService';
import firebaseConfig from '../../firebase-applet-config.json';
import { GamerProfile, UserAccount, UserWallet } from '../types';

// Pass named firestoreDatabaseId when configured in firebase-applet-config.json
const configWithDb = firebaseConfig as typeof firebaseConfig & { firestoreDatabaseId?: string };
export const db = configWithDb.firestoreDatabaseId
  ? getFirestore(firebaseApp, configWithDb.firestoreDatabaseId)
  : getFirestore(firebaseApp);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup Firestore connectivity validation
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied confirms Firestore responded live over the network
    return true;
  }
}

void testConnection();

// Schema-synchronized sanitization matching firebase-blueprint.json verbatim
function sanitizeId(raw: string, fallback = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

function clampString(val: string | undefined, maxLen: number, fallback: string): string {
  const trimmed = (val ?? '').trim();
  const base = trimmed.length > 0 ? trimmed : fallback;
  return base.slice(0, maxLen);
}

function safeNonNegInt(val: number | undefined, minVal = 0): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : minVal;
  return Math.max(minVal, n);
}

function safeNonNegNum(val: number | undefined, minVal = 0): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : minVal;
  return Math.max(minVal, n);
}

export interface CloudUserProfileDoc {
  ownerId: string;
  gamerTag: string;
  avatar: string;
  title: string;
  level: number;
  xp: number;
  cashBalance: number;
  coinsBalance: number;
  dailyStreak: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CloudSavedAccountDoc {
  ownerId: string;
  accountId: string;
  gamerTag: string;
  avatar: string;
  provider: 'local' | 'google' | 'guest';
  level: number;
  xp: number;
  cashBalance: number;
  coinsBalance: number;
  gamesPlayed: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CloudSaveDoc {
  id: string;
  ownerId: string;
  label: string;
  note: string;
  gamerTag: string;
  avatar: string;
  level: number;
  xp: number;
  cashBalance: number;
  coinsBalance: number;
  dailyStreak: number;
  gamesPlayed: number;
  unlockedAchievements: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

/**
 * Ensures /users/{uid} exists and is up to date, then writes isolated email to /users/{uid}/private/info.
 */
export async function syncUserProfileToCloud(
  profile: GamerProfile,
  wallet: UserWallet
): Promise<CloudUserProfileDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google to sync with Firebase.');
  const uid = user.uid;
  const userPath = `users/${uid}`;

  const profilePayload = {
    gamerTag: clampString(profile.gamerTag, 64, 'Player'),
    avatar: clampString(profile.avatar, 48, 'controller'),
    title: clampString(profile.title, 80, 'Novice Gamer'),
    level: Math.min(10000, safeNonNegInt(profile.level, 1)),
    xp: safeNonNegNum(profile.xp, 0),
    cashBalance: safeNonNegNum(wallet.cashBalance, 0),
    coinsBalance: safeNonNegInt(wallet.coinsBalance, 0),
    dailyStreak: safeNonNegInt(wallet.dailyStreak, 0),
  };

  try {
    const userRef = doc(db, 'users', uid);
    const existingSnap = await getDoc(userRef);

    if (existingSnap.exists()) {
      await updateDoc(userRef, {
        ...profilePayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        ownerId: uid,
        ...profilePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  // Write PII email to isolated private doc only after parent /users/{uid} exists
  if (user.email && user.email.trim().length >= 3) {
    const privatePath = `users/${uid}/private/info`;
    try {
      const privateRef = doc(db, 'users', uid, 'private', 'info');
      const privateSnap = await getDoc(privateRef);
      const email = clampString(user.email, 200, 'user@example.com');
      if (privateSnap.exists()) {
        await updateDoc(privateRef, {
          email,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(privateRef, {
          ownerId: uid,
          email,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
  }

  return {
    ownerId: uid,
    ...profilePayload,
  };
}

/**
 * Syncs saved account slots (without passwords or tokens) into /users/{uid}/savedAccounts.
 */
export async function syncSavedAccountsToCloud(
  accounts: UserAccount[],
  activeAccountId: string | undefined,
  activeProfile: GamerProfile,
  activeWallet: UserWallet,
  activeGamesPlayed: number
): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google to save accounts to Firebase.');
  const uid = user.uid;

  // Ensure parent user document exists first for Master Gate rules
  await syncUserProfileToCloud(activeProfile, activeWallet);

  const bounded = accounts.slice(0, 20);
  let synced = 0;

  for (const acc of bounded) {
    const accountId = sanitizeId(acc.id, `acc_${synced}`);
    const docPath = `users/${uid}/savedAccounts/${accountId}`;
    const isCurrent = acc.id === activeAccountId;
    const provider: 'local' | 'google' | 'guest' =
      acc.provider === 'google' || acc.provider === 'guest' ? acc.provider : 'local';

    const payload = {
      gamerTag: clampString(isCurrent ? activeProfile.gamerTag : acc.gamerTag, 64, 'Player'),
      avatar: clampString(isCurrent ? activeProfile.avatar : acc.avatar, 48, 'controller'),
      provider,
      level: Math.min(10000, safeNonNegInt(isCurrent ? activeProfile.level : acc.dataSnapshot?.profile?.level, 1)),
      xp: safeNonNegNum(isCurrent ? activeProfile.xp : acc.dataSnapshot?.profile?.xp, 0),
      cashBalance: safeNonNegNum(isCurrent ? activeWallet.cashBalance : acc.dataSnapshot?.wallet?.cashBalance, 0),
      coinsBalance: safeNonNegInt(isCurrent ? activeWallet.coinsBalance : acc.dataSnapshot?.wallet?.coinsBalance, 0),
      gamesPlayed: safeNonNegInt(isCurrent ? activeGamesPlayed : acc.dataSnapshot?.profile?.gamesPlayedCount, 0),
    };

    try {
      const ref = doc(db, 'users', uid, 'savedAccounts', accountId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: uid,
          accountId,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      synced += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    }
  }

  return synced;
}

export async function listCloudSavedAccounts(): Promise<CloudSavedAccountDoc[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const uid = user.uid;
  const colPath = `users/${uid}/savedAccounts`;

  try {
    const q = query(
      collection(db, 'users', uid, 'savedAccounts'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as CloudSavedAccountDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteCloudSavedAccount(accountId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google first.');
  const uid = user.uid;
  const safeId = sanitizeId(accountId);
  const docPath = `users/${uid}/savedAccounts/${safeId}`;

  try {
    await deleteDoc(doc(db, 'users', uid, 'savedAccounts', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

/**
 * Creates a named checkpoint document under /users/{uid}/cloudSaves/{saveId}.
 */
export async function createCloudSaveCheckpoint(params: {
  label: string;
  note?: string;
  profile: GamerProfile;
  wallet: UserWallet;
  gamesPlayed: number;
  unlockedAchievements: number;
}): Promise<CloudSaveDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google to save a cloud checkpoint.');
  const uid = user.uid;

  await syncUserProfileToCloud(params.profile, params.wallet);

  const saveId = sanitizeId(`save_${Date.now()}`);
  const docPath = `users/${uid}/cloudSaves/${saveId}`;
  const cleanPayload = {
    ownerId: uid,
    label: clampString(params.label, 100, 'Cloud Checkpoint'),
    note: (params.note || '').trim().slice(0, 240),
    gamerTag: clampString(params.profile.gamerTag, 64, 'Player'),
    avatar: clampString(params.profile.avatar, 48, 'controller'),
    level: Math.min(10000, safeNonNegInt(params.profile.level, 1)),
    xp: safeNonNegNum(params.profile.xp, 0),
    cashBalance: safeNonNegNum(params.wallet.cashBalance, 0),
    coinsBalance: safeNonNegInt(params.wallet.coinsBalance, 0),
    dailyStreak: safeNonNegInt(params.wallet.dailyStreak, 0),
    gamesPlayed: safeNonNegInt(params.gamesPlayed, 0),
    unlockedAchievements: safeNonNegInt(params.unlockedAchievements, 0),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'cloudSaves', saveId), {
      ...cleanPayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: saveId,
      ...cleanPayload,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function listCloudSaveCheckpoints(): Promise<CloudSaveDoc[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const uid = user.uid;
  const colPath = `users/${uid}/cloudSaves`;

  try {
    const q = query(
      collection(db, 'users', uid, 'cloudSaves'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({
      id: d.id,
      ...(d.data() as Omit<CloudSaveDoc, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteCloudSaveCheckpoint(saveId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google first.');
  const uid = user.uid;
  const safeId = sanitizeId(saveId);
  const docPath = `users/${uid}/cloudSaves/${safeId}`;

  try {
    await deleteDoc(doc(db, 'users', uid, 'cloudSaves', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
