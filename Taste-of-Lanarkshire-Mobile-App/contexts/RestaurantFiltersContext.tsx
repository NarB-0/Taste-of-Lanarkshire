import React, { createContext, useContext, useMemo, useState } from 'react';

type PriceRange = '£' | '££' | '£££';

export type RestaurantFilters = {
  priceRange: PriceRange[];
  maxDistanceMiles: number;
  minRating: number;
  openToday: boolean;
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
      ].filter(Boolean).length,
    [filters.maxDistanceMiles, filters.minRating, filters.openToday, filters.priceRange.length, tags.length],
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

