import { doc, updateDoc, increment, serverTimestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { bumpHistory } from '@/services/analyticsHistoryService';

export type AnalyticsEventSource = 'home' | 'list' | 'map';
export type AnalyticsEventType = 'view' | 'click' | 'favourite' | 'unfavourite';

export async function trackBusinessEvent(params: {
  businessId: string;
  type: AnalyticsEventType;
  source?: AnalyticsEventSource;
}) {
  const { businessId, type } = params;

  const businessRef = doc(db, 'businesses', businessId);

  const updates: Record<string, any> = {
    'analytics.lastUpdated': serverTimestamp(),
  };

  // Totals
  if (type === 'view') updates['analytics.views'] = increment(1);
  if (type === 'click') updates['analytics.clickThroughs'] = increment(1);
  if (type === 'favourite') updates['analytics.saves'] = increment(1);
  if (type === 'unfavourite') updates['analytics.saves'] = increment(-1);

  await updateDoc(businessRef, updates);

  // History
  if (type === 'view') await bumpHistory({ businessId, views: 1 });
  if (type === 'click') await bumpHistory({ businessId, clicks: 1 });
  if (type === 'favourite') await bumpHistory({ businessId, saves: 1 });
  if (type === 'unfavourite') await bumpHistory({ businessId, saves: -1 });
}
