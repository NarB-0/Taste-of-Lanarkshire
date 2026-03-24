import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';

initializeApp();

const db = getFirestore();

function getUtcDateKey(date = new Date()): string {
  return date.toISOString().split('T')[0];
}

function requireAuth(request: any): string {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  return uid;
}

/**
 * Count at most one view per signed-in user per business per UTC day.
 */
export const recordBusinessView = onCall(async (request) => {
  const uid = requireAuth(request);
  const businessId = request.data?.businessId;

  if (!businessId || typeof businessId !== 'string') {
    throw new HttpsError('invalid-argument', 'businessId is required.');
  }

  const dateKey = getUtcDateKey();
  const eventId = `${businessId}_${uid}_${dateKey}`;
  const eventRef = db.collection('business_view_events').doc(eventId);
  const businessRef = db.collection('businesses').doc(businessId);

  const businessSnap = await businessRef.get();
  if (!businessSnap.exists) {
    throw new HttpsError('not-found', 'Business not found.');
  }

  const eventSnap = await eventRef.get();
  if (eventSnap.exists) {
    return {
      counted: false,
      reason: 'already-counted-today',
      dateKey,
    };
  }

  await db.runTransaction(async (tx) => {
    const freshEventSnap = await tx.get(eventRef);
    if (freshEventSnap.exists) {
      return;
    }

    tx.set(eventRef, {
      businessId,
      userId: uid,
      dateKey,
      createdAt: Timestamp.now(),
    });

    tx.update(businessRef, {
      'analytics.views': FieldValue.increment(1),
      [`analyticsDaily.${dateKey}`]: FieldValue.increment(1),
      'analytics.lastUpdated': Timestamp.now(),
    });
  });

  return {
    counted: true,
    dateKey,
  };
});

/**
 * Recalculate favourites count from users/{uid}.favourites array
 * and write the result to businesses/{businessId}.analytics.favourites.
 */
export const syncBusinessFavouriteCount = onCall(async (request) => {
  requireAuth(request);
  const businessId = request.data?.businessId;

  if (!businessId || typeof businessId !== 'string') {
    throw new HttpsError('invalid-argument', 'businessId is required.');
  }

  const businessRef = db.collection('businesses').doc(businessId);
  const businessSnap = await businessRef.get();
  if (!businessSnap.exists) {
    throw new HttpsError('not-found', 'Business not found.');
  }

  const usersSnap = await db
    .collection('users')
    .where('favourites', 'array-contains', businessId)
    .get();

  const favouriteCount = usersSnap.size;

  await businessRef.update({
    'analytics.favourites': favouriteCount,
    'analytics.lastUpdated': Timestamp.now(),
  });

  return {
    businessId,
    favourites: favouriteCount,
  };
});