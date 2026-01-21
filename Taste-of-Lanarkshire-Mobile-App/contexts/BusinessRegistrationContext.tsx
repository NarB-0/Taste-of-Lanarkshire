import React, { createContext, useContext, useState } from 'react';
import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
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

    const businessData = {
    name: businessInfo.businessName || '',
    type: businessInfo.category || '',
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
      saves: 0,
      clickThroughs: 0,
      lastUpdated: serverTimestamp(),
    },

    verified: false,
    featured: false,
    avgRating: 0,
    reviewCount: 0,

    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

    const docRef = await addDoc(collection(db, 'businesses'), businessData);
    await updateDoc(doc(db, 'users', auth.currentUser.uid), {isSetupComplete: true,});
    clearData();
    return docRef.id;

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