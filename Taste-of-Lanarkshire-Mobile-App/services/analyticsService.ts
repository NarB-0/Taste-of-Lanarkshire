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

// Keeps track of which business IDs have already been viewed
// during the current app session.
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

export async function trackBusinessView(businessId: string) {
  if (!businessId) return;

  if (viewedBusinessIds.has(businessId)) {
    return;
  }

  viewedBusinessIds.add(businessId);

  try {
    await updateDoc(doc(db, 'businesses', businessId), {
      'analytics.views': increment(1),
      'analytics.lastUpdated': serverTimestamp(),
    });
  } catch (error) {
    // Remove from session cache if update failed,
    // so it can be retried later.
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