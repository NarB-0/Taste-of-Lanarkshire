/**
 * Authentication Context
 * 
 * This context provides authentication state and methods throughout the app.
 * It manages user login, signup, and logout functionality.
 * 
 * For Week 1, we're using local state only (as per requirements).
 * Later, this will be connected to Firebase Auth.
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '@/config/firebase';
import { configureRevenueCat } from '@/lib/revenuecat';

// Define the shape of our auth context
type UserRole = 'business' | 'customer';

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  isSetupComplete: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, role: UserRole) => Promise<void>;
  logOut: () => Promise<void>;
}

// Create the context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth Provider Component
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSetupComplete, setIsSetupComplete] = useState<boolean>(false);

  // Listen to auth state changes
  useEffect(() => {
    let unsubscribeUserDoc: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        setUser(null);
        setRole(null);
        setIsSetupComplete(true);
        setLoading(false);
        if (unsubscribeUserDoc) unsubscribeUserDoc();
        return;
      }

      setUser(currentUser);
      setLoading(true);

      unsubscribeUserDoc = onSnapshot(
        doc(db, 'users', currentUser.uid),
        (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data();
            const currentRole = (data?.role as UserRole) ?? null;

            setRole(currentRole);
            setIsSetupComplete(data?.isSetupComplete ?? false);

            if (currentRole === 'business') {
              configureRevenueCat(currentUser.uid);
            } else {
              configureRevenueCat(undefined);
            }
          } else {
            setRole(null);
            setIsSetupComplete(false);
            configureRevenueCat(undefined);
          }

          setLoading(false);
        },
        (error) => {
          console.error('User snapshot error:', error);
          setLoading(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeUserDoc) unsubscribeUserDoc();
    };
  }, []);

  // Sign in with email and password
  const signIn = async (email: string, password: string): Promise<void> => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // User state will be updated automatically via onAuthStateChanged
    } catch (error: any) {
      console.error('Sign in error:', error);
      throw error; // Re-throw so UI can handle it
    }
  };

  // Sign up with email and password
  const signUp = async (email: string, password: string, role: UserRole): Promise<void> => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      await setDoc(doc(db, 'users', firebaseUser.uid), {
        email: firebaseUser.email,
        displayName: email.split('@')[0],
        role,
        isSetupComplete: false,
        profileImage: null,
        preferences: {
        dietaryRestrictions: [],
        cuisinePreferences: [],
        pricePreference: '££'
      },
      favourites: [],
        createdAt: serverTimestamp(),
      });
      setRole(role);
      if (role === 'business') {
        configureRevenueCat(firebaseUser.uid);
      }
      // User state will be updated automatically via onAuthStateChanged
    } catch (error: any) {
      console.error('Sign up error:', error);
      throw error; // Re-throw so UI can handle it
    }
  };

  // Sign out
  const logOut = async (): Promise<void> => {
    try {
      await signOut(auth);
      // User state will be updated automatically via onAuthStateChanged
      setRole(null);
      configureRevenueCat(undefined);
    } catch (error: any) {
      console.error('Sign out error:', error);
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    role,
    isSetupComplete,
    loading,
    signIn,
    signUp,
    logOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Custom hook to use auth context
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

