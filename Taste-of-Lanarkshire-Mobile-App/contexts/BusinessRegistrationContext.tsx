import React, { createContext, useContext, useState } from 'react';
import { addDoc, collection, doc, getDocs, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { auth, db } from "@/config/firebase";

interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

interface BusinessRegistrationData {
  // Step 1
  businessName?: string;
  category?: string;
  cuisine?: string[];
  description?: string;

  // Step 2
  address?: string;
  postcode?: string;
  phone?: string;
  website?: string;
  lat?: number;
  lng?: number;
  
  // Step 3
  openingHours?: Record<string, DayHours>;
  priceRange?: string;
  logo?: string | null;
  coverImage?: string | null;
}

interface BusinessRegistrationContextProps {
  data: BusinessRegistrationData;
  updateData: (values: Partial<BusinessRegistrationData>) => void;
  clearData: () => void;
  submitBusiness: (formData?: Partial<BusinessRegistrationData>) => Promise<string>;
}

const BusinessRegistrationContext = createContext<BusinessRegistrationContextProps | undefined>(undefined);

export const BusinessRegistrationProvider = ({ children }: { children: React.ReactNode }) => {
  const [data, setData] = useState<BusinessRegistrationData>({});

  const updateData = (values: Partial<BusinessRegistrationData>) => {
    setData(prev => ({ ...prev, ...values }));
  };

  const clearData = () => setData({});

const submitBusiness = async (formData?: Partial<BusinessRegistrationData>): Promise<string> => {
    const businessInfo = formData || data

    if (!auth.currentUser) throw new Error('User must be logged in');

    console.log('CURRENT USER UID:', auth.currentUser.uid);
  // Check if business doc already exists
  const businessQuery = await getDocs(
    query(collection(db, 'businesses'), where('ownerId', '==', auth.currentUser.uid))
  );
  console.log('EXISTING BUSINESS COUNT:', businessQuery.size);

  let businessDocRef;
  let businessId;

  if (businessQuery.empty) {
    // No existing business - create new
    const businessData = {
    name: businessInfo.businessName || '',
    type: businessInfo.category || '',
    schemaVersion: 2,
    status: 'pending',

    location: {
      address: businessInfo.address || '',
      town: 'Lanarkshire',
      postcode: businessInfo.postcode || '',
      coordinates: {
        lat: businessInfo.lat || 0,
        lng: businessInfo.lng || 0,
      },
    },

    businessInfo: {
      cuisine: businessInfo.cuisine || [],
      priceRange: businessInfo.priceRange || '',
      description: businessInfo.description || '',
      phoneNumber: businessInfo.phone || '',
      website: businessInfo.website || null,
      openingHours: businessInfo.openingHours || {},
    },

    media: {
      logo: businessInfo.logo || null,
      photos: businessInfo.coverImage ? [businessInfo.coverImage,] : [],
    },

    ownerId: auth.currentUser.uid,
    subscriptionExpiry: null,

      analytics: {
        views: 0,
        favourites: 0,
        lastUpdated: serverTimestamp(),
      },
      analyticsDaily: {},

    verified: false,
    featured: false,
    avgRating: 0,
    reviewCount: 0,

    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const docRef = await addDoc(collection(db, 'businesses'), businessData);
  console.log('CREATED BUSINESS DOC ID:', docRef.id);
  businessDocRef = docRef;
  businessId = docRef.id;

  }else{    // (Will always use this) Existing business - merge new setup info
    const businessDoc = businessQuery.docs[0];
    console.log('UPDATING EXISTING BUSINESS DOC ID:', businessDoc.id);
    businessDocRef = businessDoc.ref;
    businessId = businessDoc.id;

    await updateDoc(businessDocRef, {
      name: businessInfo.businessName || businessDoc.data().name,
      type: businessInfo.category || businessDoc.data().type,
      status: 'pending',
      location: {
        ...businessDoc.data().location,
        address: businessInfo.address || businessDoc.data().location.address,
        postcode: businessInfo.postcode || businessDoc.data().location.postcode,
        coordinates: {
          lat: businessInfo.lat || businessDoc.data().location.coordinates.lat,
          lng: businessInfo.lng || businessDoc.data().location.coordinates.lng,
        },
      },
      businessInfo: {
        cuisine: businessInfo.cuisine || businessDoc.data().businessInfo?.cuisine || [],
        priceRange: businessInfo.priceRange || businessDoc.data().businessInfo?.priceRange || '',
        description: businessInfo.description || businessDoc.data().businessInfo?.description || '',
        phoneNumber: businessInfo.phone || businessDoc.data().businessInfo?.phoneNumber || '',
        website: businessInfo.website || businessDoc.data().businessInfo?.website || '', // default to empty string if not provided
        openingHours: businessInfo.openingHours || businessDoc.data().businessInfo?.openingHours || {},
      }

      , media: {
        logo: businessInfo.logo || businessDoc.data().media?.logo || null,
        photos: businessInfo.coverImage ? [...(businessDoc.data().media?.photos ?? []), businessInfo.coverImage] : businessDoc.data().media?.photos ?? [],
      },

      analytics: {
        views: businessDoc.data().analytics?.views ?? 0,
        favourites: businessDoc.data().analytics?.favourites ?? 0,
        lastUpdated: serverTimestamp(),
      },
      analyticsDaily: businessDoc.data().analyticsDaily ?? {},
      
      verified: businessDoc.data().verified ?? false,
      featured: businessDoc.data().featured ?? false,
      avgRating: businessDoc.data().avgRating ?? 0,
      reviewCount: businessDoc.data().reviewCount ?? 0,

      updatedAt: serverTimestamp(),
    });
    businessId = businessDoc.id;
 
  }

  await updateDoc(doc(db, 'users', auth.currentUser.uid), { isSetupComplete: true, });
  clearData();
  return businessId;

  };

  return (
    <BusinessRegistrationContext.Provider 
      value={{ 
        data, 
        updateData, 
        clearData,
        submitBusiness, 
      }}
    >
      {children}
    </BusinessRegistrationContext.Provider>
  );
};

export const useBusinessRegistration = () => {
  const context = useContext(BusinessRegistrationContext);
  if (!context) {
    throw new Error('useBusinessRegistration must be used within BusinessRegistrationProvider');
  }
  return context;
};