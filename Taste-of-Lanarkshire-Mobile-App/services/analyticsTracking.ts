import { doc, updateDoc, increment, serverTimestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';

export type AnalyticsEventSource = 'home' | 'list' | 'map';
export type AnalyticsEventType = 'view' | 'click' | 'favourite' | 'unfavourite';

export async function trackBusinessEvent(params: {
  businessId: string;
  type: AnalyticsEventType;
  source?: AnalyticsEventSource;
}) {
  const { businessId, type } = params;

  const businessRef = doc(db, 'businesses', businessId);

  // (Later we can add analytics.bySource.home.views, etc.)
  const updates: Record<string, any> = {
    'analytics.lastUpdated': serverTimestamp(),
  };

  if (type === 'view') updates['analytics.views'] = increment(1);
  if (type === 'click') updates['analytics.clickThroughs'] = increment(1);
  if (type === 'favourite') updates['analytics.saves'] = increment(1);
  if (type === 'unfavourite') updates['analytics.saves'] = increment(-1);

  await updateDoc(businessRef, updates);
}
