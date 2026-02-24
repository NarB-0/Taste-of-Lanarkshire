import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { clearFirestoreEmulator } from './emulatorHelpers';
import { fetchBusinessTotals } from '@/services/analyticsService';

describe('Analytics (integration, emulator)', () => {
  beforeEach(async () => {
    await clearFirestoreEmulator();
  });

  it('reads totals from Firestore businesses doc', async () => {
    const businessId = 'business-1';

    await setDoc(doc(db, 'businesses', businessId), {
      ownerId: 'test-user-id',
      analytics: {
        views: 12,
        clickThroughs: 3,
        saves: 5,
        lastUpdated: serverTimestamp(),
      },
      avgRating: 4.4,
    });

    const totals = await fetchBusinessTotals('test-user-id');

    expect(totals).toEqual({
      businessId,
      views: 12,
      clicks: 3,
      favourites: 5,
      avgRating: 4.4,
    });
  });
});
