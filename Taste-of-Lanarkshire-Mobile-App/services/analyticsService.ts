import {
  collection,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import {
  httpsCallable,
} from 'firebase/functions';

import { db, functions } from '@/config/firebase';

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

  const recordBusinessView = httpsCallable(functions, 'recordBusinessView');
  await recordBusinessView({ businessId });
}

export async function syncBusinessFavouriteCount(businessId: string) {
  if (!businessId) return;

  const syncFavouriteCount = httpsCallable(functions, 'syncBusinessFavouriteCount');
  await syncFavouriteCount({ businessId });
}