import {
    collection,
    doc,
    getDocs,
    query,
    where,
} from 'firebase/firestore';

import { db, auth } from '@/config/firebase.ts';

export default async function getCurrentBusiness() {
    const currentUser = auth.currentUser;
    if (!currentUser) return [];
    const q = query(collection(db, 'businesses'), where('ownerId', '==', currentUser.uid));
    const snapshot = await getDocs(q);
    let docs = snapshot.docs.map(d => {
        return d;
    });
    const businessDoc = docs[0];
    if (!businessDoc) return [];
    const data = businessDoc.data();
    return data;
}