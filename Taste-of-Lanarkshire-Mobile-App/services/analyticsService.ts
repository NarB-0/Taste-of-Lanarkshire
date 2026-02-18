import { collection, query, where, getDocs } from 'firebase/firestore';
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
