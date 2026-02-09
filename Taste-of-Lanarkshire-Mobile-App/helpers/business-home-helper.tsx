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
    let docs = snapshot.docs.map(doc => {
        return doc;
    });
    const doc = docs[0] || [];
    const data = doc.data();
    return data;
}
