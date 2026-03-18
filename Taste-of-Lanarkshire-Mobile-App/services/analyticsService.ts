import {
  collection,
  getDocs,
  query,
  where,
  doc,
  updateDoc,
  increment,
  serverTimestamp,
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

export async function fetchBusinessTotals(ownerId: string): Promise<BusinessTotals> {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));
  const snapshot = await getDocs(q);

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

export async function fetchViewsLast7Days(ownerId: string): Promise<DailyViewsPoint[]> {
  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));
  const snapshot = await getDocs(q);

  const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  if (snapshot.empty) {
    const emptyResult: DailyViewsPoint[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateKey = d.toISOString().split('T')[0];
      emptyResult.push({
        label: weekdayLabels[d.getDay()],
        views: 0,
        dateKey,
      });
    }
    return emptyResult;
  }

  const businessData = snapshot.docs[0].data();
  const analyticsDaily = businessData.analyticsDaily ?? {};

  const result: DailyViewsPoint[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().split('T')[0];

    result.push({
      label: weekdayLabels[d.getDay()],
      views: analyticsDaily[dateKey] ?? 0,
      dateKey,
    });
  }

  return result;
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