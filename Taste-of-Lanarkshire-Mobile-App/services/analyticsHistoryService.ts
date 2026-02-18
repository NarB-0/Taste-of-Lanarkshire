// This writes daily counts whenever an event happens (view/click/favourite) and also updates weekly.
import { doc, setDoc, updateDoc, getDoc, increment, serverTimestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function toDayId(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function toWeekId(d = new Date()) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-${pad2(weekNo)}`;
}

export async function bumpHistory(params: {
  businessId: string;
  views?: number;
  clicks?: number;
  saves?: number;
}) {
  const { businessId, views = 0, clicks = 0, saves = 0 } = params;

  const dayId = toDayId();
  const weekId = toWeekId();

  const dailyRef = doc(db, 'businesses', businessId, 'analytics_daily', dayId);
  const weeklyRef = doc(db, 'businesses', businessId, 'analytics_weekly', weekId);

  await setDoc(
    dailyRef,
    {
      views: 0,
      clicks: 0,
      saves: 0,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  await setDoc(
    weeklyRef,
    {
      views: 0,
      clicks: 0,
      saves: 0,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  await updateDoc(dailyRef, {
    ...(views ? { views: increment(views) } : {}),
    ...(clicks ? { clicks: increment(clicks) } : {}),
    ...(saves ? { saves: increment(saves) } : {}),
    updatedAt: serverTimestamp(),
  });

  await updateDoc(weeklyRef, {
    ...(views ? { views: increment(views) } : {}),
    ...(clicks ? { clicks: increment(clicks) } : {}),
    ...(saves ? { saves: increment(saves) } : {}),
    updatedAt: serverTimestamp(),
  });
}
