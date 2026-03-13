import { doc, updateDoc, increment, serverTimestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';

export type AnalyticsEventType = 'view' | 'favourite' | 'unfavourite';

// one view per session per business
const viewedBusinessIds = new Set<string>();

export async function trackBusinessEvent(params: {
  businessId: string;
  type: AnalyticsEventType;
}) {
  const { businessId, type } = params;

  const businessRef = doc(db, 'businesses', businessId);
  const updates: Record<string, any> = {
    'analytics.lastUpdated': serverTimestamp(),
  };

  if (type === 'view') {
    if (viewedBusinessIds.has(businessId)) return;

    viewedBusinessIds.add(businessId);

    const todayKey = new Date().toISOString().split('T')[0];
    updates['analytics.views'] = increment(1);
    updates[`analyticsDaily.${todayKey}`] = increment(1);

    try {
      await updateDoc(businessRef, updates);
    } catch (error) {
      viewedBusinessIds.delete(businessId);
      throw error;
    }

    return;
  }

  if (type === 'favourite') {
    updates['analytics.favourites'] = increment(1);
  }

  if (type === 'unfavourite') {
    updates['analytics.favourites'] = increment(-1);
  }

  await updateDoc(businessRef, updates);
}