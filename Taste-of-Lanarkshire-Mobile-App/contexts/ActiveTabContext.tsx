import React, { createContext, useContext, useState, ReactNode } from 'react';

type ActiveTabContextType = {
  activeTabOverride: string | null;
  setActiveTabOverride: (tab: string | null) => void;
};

const ActiveTabContext = createContext<ActiveTabContextType>({
  activeTabOverride: null,
  setActiveTabOverride: () => {},
});

export function ActiveTabProvider({ children }: { children: ReactNode }) {
  const [activeTabOverride, setActiveTabOverride] = useState<string | null>(null);
  
  return (
    <ActiveTabContext.Provider value={{ activeTabOverride, setActiveTabOverride }}>
      {children}
    </ActiveTabContext.Provider>
  );
}

export function useActiveTab() {
  return useContext(ActiveTabContext);
}

/**
 * Maps returnTo paths to tab names
 */
export function getTabFromReturnTo(returnTo: string | undefined): string | null {
  if (!returnTo) return null;
  
  if (returnTo.includes('/list')) return 'list';
  if (returnTo.includes('/profile') || returnTo.includes('/favourites')) return 'profile';
  if (returnTo.includes('/map')) return 'map';
  if (returnTo.includes('/home')) return 'home';
  
  return null;
}
