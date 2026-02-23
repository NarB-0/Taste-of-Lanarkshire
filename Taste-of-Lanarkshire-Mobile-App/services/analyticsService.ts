import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db, auth } from '@/config/firebase';

export type BusinessTotals = {
  businessId: string;
  views: number;
  clicks: number;
  favourites: number;
  avgRating: number;
};

/**
 * Fetch totals for the first business owned by user.
 * - For app usage: call with no args (uses auth.currentUser).
 * - For integration tests / server-side: pass userId explicitly.
 */
export async function fetchBusinessTotals(userId?: string): Promise<BusinessTotals> {
  const resolvedUserId = userId ?? auth.currentUser?.uid;
  if (!resolvedUserId) throw new Error('Not authenticated');

  const businessesQuery = query(
    collection(db, 'businesses'),
    where('ownerId', '==', resolvedUserId)
  );

  const businessesSnapshot = await getDocs(businessesQuery);

  if (!businessesSnapshot || businessesSnapshot.empty) {
    throw new Error('No business found for this account. Please register a business first.');
  }

  const businessDoc = businessesSnapshot.docs[0];
  const data = businessDoc.data() as any;

  return {
    businessId: businessDoc.id,
    views: data.analytics?.views ?? 0,
    clicks: data.analytics?.clickThroughs ?? 0,
    favourites: data.analytics?.saves ?? 0,
    avgRating: data.avgRating ?? 0,
  };
}

export async function fetchViewsHistory(params: {
  businessId: string;
  timeFrame: 'last7days' | 'custom';
}): Promise<number[]> {
  const { businessId, timeFrame } = params;

  if (timeFrame === 'last7days') {
    const q = query(
      collection(db, 'businesses', businessId, 'analytics_daily'),
      orderBy('updatedAt', 'desc'),
      limit(7)
    );
    const snap = await getDocs(q);

    const arr = snap.docs.map((d) => (d.data() as any).views ?? 0).reverse();
    return arr.length ? arr : Array(7).fill(0);
  }

  const q = query(
    collection(db, 'businesses', businessId, 'analytics_weekly'),
    orderBy('updatedAt', 'desc'),
    limit(30)
  );
  const snap = await getDocs(q);
  const arr = snap.docs.map((d) => (d.data() as any).views ?? 0).reverse();
  return arr.length ? arr : Array(7).fill(0);
}