import React, { createContext, useContext, useMemo, useState } from 'react';

type PriceRange = '£' | '££' | '£££';

/** Business type values stored in Firestore (businesses.type) */
export const BUSINESS_TYPE_OPTIONS = [
  { label: 'Restaurant', value: 'restaurant' },
  { label: 'Cafe', value: 'cafe' },
  { label: 'Coffee shop', value: 'coffee_shop' },
  { label: 'Pub', value: 'pub' },
  { label: 'Bar', value: 'bar' },
  { label: 'Takeaway', value: 'takeaway' },
] as const;

export type RestaurantFilters = {
  priceRange: PriceRange[];
  maxDistanceMiles: number;
  minRating: number;
  openToday: boolean;
  /** Area filter: text matched against location.town (and address). Label "Area" in UI. */
  area: string;
  /** Filter by business type (restaurant, cafe, coffee_shop, pub, bar, takeaway). */
  businessTypes: string[];
  /** When true, show only businesses with an active promo. Currently maps to featured flag; replace with real promo field when added. */
  hasPromo: boolean;
};

type RestaurantFiltersContextValue = {
  queryText: string;
  setQueryText: (value: string) => void;
  tags: string[];
  setTags: (updater: (prev: string[]) => string[] | string[]) => void;
  filters: RestaurantFilters;
  setFilters: (updater: (prev: RestaurantFilters) => RestaurantFilters | RestaurantFilters) => void;
  filtersCount: number;
  resetAll: () => void;
};

const defaultFilters: RestaurantFilters = {
  priceRange: [],
  maxDistanceMiles: 0,
  minRating: 0,
  openToday: false,
  area: '',
  businessTypes: [],
  hasPromo: false,
};

const RestaurantFiltersContext = createContext<RestaurantFiltersContextValue | undefined>(
  undefined,
);

export const RestaurantFiltersProvider = ({ children }: { children: React.ReactNode }) => {
  const [queryText, setQueryText] = useState('');
  const [tags, setTagsState] = useState<string[]>([]);
  const [filters, setFiltersState] = useState<RestaurantFilters>(defaultFilters);

  const filtersCount = useMemo(
    () =>
      [
        tags.length > 0,
        filters.priceRange.length > 0,
        filters.maxDistanceMiles > 0,
        filters.minRating > 0,
        filters.openToday,
        filters.area.trim().length > 0,
        filters.businessTypes.length > 0,
        filters.hasPromo,
      ].filter(Boolean).length,
    [
      filters.area,
      filters.businessTypes.length,
      filters.hasPromo,
      filters.maxDistanceMiles,
      filters.minRating,
      filters.openToday,
      filters.priceRange.length,
      tags.length,
    ],
  );

  const resetAll = () => {
    setQueryText('');
    setTagsState([]);
    setFiltersState(defaultFilters);
  };

  const setTags = (updater: (prev: string[]) => string[] | string[]) => {
    setTagsState((prev) => {
      const next = typeof updater === 'function' ? (updater as (p: string[]) => string[])(prev) : updater;
      return next;
    });
  };

  const setFilters = (
    updater: (prev: RestaurantFilters) => RestaurantFilters | RestaurantFilters,
  ) => {
    setFiltersState((prev) => {
      const next =
        typeof updater === 'function'
          ? (updater as (p: RestaurantFilters) => RestaurantFilters)(prev)
          : updater;
      return next;
    });
  };

  return (
    <RestaurantFiltersContext.Provider
      value={{
        queryText,
        setQueryText,
        tags,
        setTags,
        filters,
        setFilters,
        filtersCount,
        resetAll,
      }}
    >
      {children}
    </RestaurantFiltersContext.Provider>
  );
};

export const useRestaurantFilters = (): RestaurantFiltersContextValue => {
  const ctx = useContext(RestaurantFiltersContext);
  if (!ctx) {
    throw new Error('useRestaurantFilters must be used within a RestaurantFiltersProvider');
  }
  return ctx;
};

