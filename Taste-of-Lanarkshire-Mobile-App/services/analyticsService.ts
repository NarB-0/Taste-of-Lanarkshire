import {
  collection,
  query,
  where,
  doc,
  updateDoc,
  increment,
  serverTimestamp,
  onSnapshot,
} from 'firebase/firestore';
import { db } from '@/config/firebase';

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

// one view per app session per business
const viewedBusinessIds = new Set<string>();

export function subscribeToBusinessTotals(
  ownerId: string,
  callback: (data: BusinessTotals) => void
) {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));

  const unsubscribe = onSnapshot(q, (snapshot) => {
    if (snapshot.empty) {
      callback({
        businessId: '',
        views: 0,
        favourites: 0,
      });
      return;
    }

    let totalViews = 0;
    let totalFavourites = 0;
    let businessId = snapshot.docs[0].id;

    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      totalViews += data.analytics?.views ?? 0;
      totalFavourites += data.analytics?.favourites ?? 0;
    });

    callback({
      businessId,
      views: totalViews,
      favourites: totalFavourites,
    });
  });

  return unsubscribe;
}

export function subscribeToViewsLast7Days(
  ownerId: string,
  callback: (data: DailyViewsPoint[]) => void
) {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));

  const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const result: DailyViewsPoint[] = [];

    if (snapshot.empty) {
      callback([]);
      return;
    }

    const combinedDaily: Record<string, number> = {};

    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      const analyticsDaily = data.analyticsDaily ?? {};

      Object.entries(analyticsDaily).forEach(([date, value]) => {
        combinedDaily[date] =
          (combinedDaily[date] || 0) + (value as number);
      });
    });

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);

      const dateKey = getLocalDateKeyFromDate(d);

      result.push({
        label: weekdayLabels[d.getDay()],
        views: combinedDaily[dateKey] ?? 0,
        dateKey,
      });
    }

    callback(result);
  });

  return unsubscribe;
}

function getLocalDateKeyFromDate(d: Date) {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

export async function trackBusinessView(businessId: string) {
  if (!businessId) return;

  if (viewedBusinessIds.has(businessId)) {
    return;
  }

  viewedBusinessIds.add(businessId);

  const todayKey = new Date().toISOString().split('T')[0];

  try {
    await updateDoc(doc(db, 'businesses', businessId), {
      'analytics.views': increment(1),
      [`analyticsDaily.${todayKey}`]: increment(1),
      'analytics.lastUpdated': serverTimestamp(),
    });
  } catch (error) {
    viewedBusinessIds.delete(businessId);
    throw error;
  }
}

export async function incrementBusinessFavourite(businessId: string) {
  await updateDoc(doc(db, 'businesses', businessId), {
    'analytics.favourites': increment(1),
    'analytics.lastUpdated': serverTimestamp(),
  });
}

export async function decrementBusinessFavourite(businessId: string) {
  await updateDoc(doc(db, 'businesses', businessId), {
    'analytics.favourites': increment(-1),
    'analytics.lastUpdated': serverTimestamp(),
  });
}