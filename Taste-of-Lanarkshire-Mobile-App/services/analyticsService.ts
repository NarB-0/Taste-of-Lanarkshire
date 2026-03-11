import { collection, getDocs, query, where, doc, updateDoc, increment, serverTimestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';

interface BusinessTotals {
  businessId: string;
  views: number;
  actionClicks: number;
  favourites: number;
}

export async function fetchBusinessTotals(ownerId?: string): Promise<BusinessTotals> {
  if (!ownerId) {
    throw new Error('Not authenticated');
  }

  const businessesRef = collection(db, 'businesses');
  const q = query(businessesRef, where('ownerId', '==', ownerId));
  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    throw new Error('No business found for this account. Please register a business first.');
  }

  const businessDoc = snapshot.docs[0];
  const data = businessDoc.data();

  return {
    businessId: businessDoc.id,
    views: data.analytics?.views ?? 0,
    actionClicks: data.analytics?.actionClicks ?? 0,
    favourites: data.analytics?.favourites ?? 0,
  };
}

export async function trackBusinessView(businessId: string) {
  await updateDoc(doc(db, 'businesses', businessId), {
    'analytics.views': increment(1),
    'analytics.lastUpdated': serverTimestamp(),
  });
}

export async function trackBusinessActionClick(businessId: string) {
  await updateDoc(doc(db, 'businesses', businessId), {
    'analytics.actionClicks': increment(1),
    'analytics.lastUpdated': serverTimestamp(),
  });
}

export async function trackBusinessFavourite(businessId: string) {
  await updateDoc(doc(db, 'businesses', businessId), {
    'analytics.favourites': increment(1),
    'analytics.lastUpdated': serverTimestamp(),
  });
}