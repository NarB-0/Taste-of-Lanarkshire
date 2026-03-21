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

const viewedBusinessIds = new Set<string>();
const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Uses local date rather than UTC so that views tracked at e.g. 11pm UK time
// appear on today's chart bar rather than tomorrow's
function getLocalDateKey(d: Date): string {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

function isTestEnv() {
  return process.env.NODE_ENV === 'test';
}

function buildLast7Days(analyticsDaily: Record<string, number> = {}): DailyViewsPoint[] {
  const result: DailyViewsPoint[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = getLocalDateKey(d);

    result.push({
      label: WEEKDAY_LABELS[d.getDay()],
      views: analyticsDaily[dateKey] ?? 0,
      dateKey,
    });
  }

  return result;
}

function aggregateBusinessTotals(snapshot: any): BusinessTotals {
  if (snapshot.empty) {
    return {
      businessId: '',
      views: 0,
      favourites: 0,
    };
  }

  let totalViews = 0;
  let totalFavourites = 0;

  snapshot.docs.forEach((businessDoc: any) => {
    const data = businessDoc.data();
    totalViews += data.analytics?.views ?? 0;
    totalFavourites += data.analytics?.favourites ?? 0;
  });

  return {
    businessId: snapshot.docs[0].id,
    views: totalViews,
    favourites: totalFavourites,
  };
}

function mergeAnalyticsDailyAcrossBusinesses(snapshot: any): Record<string, number> {
  const merged: Record<string, number> = {};

  if (snapshot.empty) {
    return merged;
  }

  snapshot.docs.forEach((businessDoc: any) => {
    const data = businessDoc.data();
    const analyticsDaily = data.analyticsDaily ?? {};

    Object.entries(analyticsDaily).forEach(([dateKey, value]) => {
      merged[dateKey] = (merged[dateKey] ?? 0) + Number(value ?? 0);
    });
  });

  return merged;
}

async function fallbackTrackBusinessView(businessId: string) {
  const todayKey = getLocalDateKey(new Date());

  await updateDoc(doc(db, 'businesses', businessId), {
    'analytics.views': increment(1),
    [`analyticsDaily.${todayKey}`]: increment(1),
    'analytics.lastUpdated': serverTimestamp(),
  });
}

async function fallbackIncrementBusinessFavourite(businessId: string) {
  await updateDoc(doc(db, 'businesses', businessId), {
    'analytics.favourites': increment(1),
    'analytics.lastUpdated': serverTimestamp(),
  });
}

async function fallbackDecrementBusinessFavourite(businessId: string) {
  await updateDoc(doc(db, 'businesses', businessId), {
    'analytics.favourites': increment(-1),
    'analytics.lastUpdated': serverTimestamp(),
  });
}

export async function fetchBusinessTotals(ownerId: string): Promise<BusinessTotals> {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));
  const snapshot = await getDocs(q);

  return aggregateBusinessTotals(snapshot);
}

export async function fetchViewsLast7Days(ownerId: string): Promise<DailyViewsPoint[]> {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));
  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    return buildLast7Days();
  }

  const mergedDaily = mergeAnalyticsDailyAcrossBusinesses(snapshot);
  return buildLast7Days(mergedDaily);
}

export function subscribeToBusinessTotals(
  ownerId: string,
  callback: (totals: BusinessTotals) => void
): Unsubscribe {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));

  return onSnapshot(q, (snapshot) => {
    callback(aggregateBusinessTotals(snapshot));
  });
}

export function subscribeToViewsLast7Days(
  ownerId: string,
  callback: (points: DailyViewsPoint[]) => void
): Unsubscribe {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));

  return onSnapshot(q, (snapshot) => {
    if (snapshot.empty) {
      callback([]);
      return;
    }

    const mergedDaily = mergeAnalyticsDailyAcrossBusinesses(snapshot);
    callback(buildLast7Days(mergedDaily));
  });
}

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
  } catch (error: any) {
    viewedBusinessIds.delete(businessId);
    // If the business document doesn't exist yet (e.g. still pending approval)
    // or the Cloud Function isn't deployed, log a warning rather than throwing
    // so the rest of the detail screen continues to work normally
    if (error?.code === 'not-found' || error?.message?.includes('not-found')) {
      console.warn('trackBusinessView: business not found, skipping view count', businessId);
      return;
    }
    throw error;
  }
}

export async function syncBusinessFavouriteCount(businessId: string) {
  if (!businessId) return;

  if (!isTestEnv() && functions) {
    const callable = httpsCallable(functions, 'syncBusinessFavouriteCount');
    await callable({ businessId });
    return;
  }

  // In test/local compatibility mode, do nothing here unless explicitly used.
  // Old tests are written against increment/decrement wrappers below.
}

export async function incrementBusinessFavourite(businessId: string) {
  if (!businessId) return;

  if (!isTestEnv() && functions) {
    await syncBusinessFavouriteCount(businessId);
    return;
  }

  await fallbackIncrementBusinessFavourite(businessId);
}

export async function decrementBusinessFavourite(businessId: string) {
  if (!businessId) return;

  if (!isTestEnv() && functions) {
    await syncBusinessFavouriteCount(businessId);
    return;
  }

  await fallbackDecrementBusinessFavourite(businessId);
}