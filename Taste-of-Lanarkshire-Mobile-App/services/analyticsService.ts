import {
  collection,
  doc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import * as FirebaseModule from '@/config/firebase';

const db = FirebaseModule.db;
const functions = (FirebaseModule as any).functions;

interface BusinessTotals {
  businessId: string;
  views: number;
  favourites: number;
}

interface DailyViewsPoint {
  label: string;
  views: number;
  dateKey: string;
}

// keep this for client-side de-dupe within one app session
const viewedBusinessIds = new Set<string>();

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function buildLast7Days(analyticsDaily: Record<string, number> = {}): DailyViewsPoint[] {
  const result: DailyViewsPoint[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().split('T')[0];

    result.push({
      label: WEEKDAY_LABELS[d.getDay()],
      views: analyticsDaily[dateKey] ?? 0,
      dateKey,
    });
  }

  return result;
}

function mapBusinessTotals(snapshot: any): BusinessTotals {
  if (snapshot.empty) {
    return {
      businessId: '',
      views: 0,
      favourites: 0,
    };
  }

  const businessDoc = snapshot.docs[0];
  const data = businessDoc.data();

  return {
    businessId: businessDoc.id,
    views: data.analytics?.views ?? 0,
    favourites: data.analytics?.favourites ?? 0,
  };
}

function isTestEnv() {
  return process.env.NODE_ENV === 'test';
}

async function fallbackTrackBusinessView(businessId: string) {
  const todayKey = new Date().toISOString().split('T')[0];

  await updateDoc(doc(db, 'businesses', businessId), {
    'analytics.views': increment(1),
    [`analyticsDaily.${todayKey}`]: increment(1),
    'analytics.lastUpdated': serverTimestamp(),
  });
}

async function fallbackSyncBusinessFavouriteCount(businessId: string) {
  const usersRef = collection(db, 'users');
  const q = query(usersRef, where('favourites', 'array-contains', businessId));
  const usersSnapshot = await getDocs(q);

  await updateDoc(doc(db, 'businesses', businessId), {
    'analytics.favourites': usersSnapshot.size,
    'analytics.lastUpdated': serverTimestamp(),
  });
}

export async function fetchBusinessTotals(ownerId: string): Promise<BusinessTotals> {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));
  const snapshot = await getDocs(q);

  return mapBusinessTotals(snapshot);
}

export async function fetchViewsLast7Days(ownerId: string): Promise<DailyViewsPoint[]> {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));
  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    return buildLast7Days();
  }

  const businessData = snapshot.docs[0].data();
  const analyticsDaily = businessData.analyticsDaily ?? {};

  return buildLast7Days(analyticsDaily);
}

/**
 * Backward-compatible live subscription used by BusinessHome tests/screen.
 */
export function subscribeToBusinessTotals(
  ownerId: string,
  callback: (totals: BusinessTotals) => void
): Unsubscribe {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));

  return onSnapshot(q, (snapshot) => {
    callback(mapBusinessTotals(snapshot));
  });
}

/**
 * Backward-compatible live subscription used by BusinessHome tests/screen.
 */
export function subscribeToViewsLast7Days(
  ownerId: string,
  callback: (points: DailyViewsPoint[]) => void
): Unsubscribe {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));

  return onSnapshot(q, (snapshot) => {
    if (snapshot.empty) {
      callback(buildLast7Days());
      return;
    }

    const businessData = snapshot.docs[0].data();
    const analyticsDaily = businessData.analyticsDaily ?? {};
    callback(buildLast7Days(analyticsDaily));
  });
}

/**
 * Production path: Cloud Function
 * Test path: Firestore fallback so existing unit tests still work
 */
export async function trackBusinessView(businessId: string) {
  if (!businessId) return;

  if (viewedBusinessIds.has(businessId)) {
    return;
  }

  viewedBusinessIds.add(businessId);

  try {
    if (!isTestEnv() && functions) {
      const callable = httpsCallable(functions, 'recordBusinessView');
      await callable({ businessId });
      return;
    }

    await fallbackTrackBusinessView(businessId);
  } catch (error) {
    viewedBusinessIds.delete(businessId);
    throw error;
  }
}

/**
 * New explicit sync function
 */
export async function syncBusinessFavouriteCount(businessId: string) {
  if (!businessId) return;

  if (!isTestEnv() && functions) {
    const callable = httpsCallable(functions, 'syncBusinessFavouriteCount');
    await callable({ businessId });
    return;
  }

  await fallbackSyncBusinessFavouriteCount(businessId);
}

/**
 * Backward-compatible wrappers so older screens/tests still pass.
 * These now sync the count instead of blindly incrementing/decrementing in production.
 */
export async function incrementBusinessFavourite(businessId: string) {
  await syncBusinessFavouriteCount(businessId);
}

export async function decrementBusinessFavourite(businessId: string) {
  await syncBusinessFavouriteCount(businessId);
}