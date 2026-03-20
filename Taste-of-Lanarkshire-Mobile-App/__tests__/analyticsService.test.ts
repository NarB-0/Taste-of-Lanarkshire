jest.mock('@/config/firebase', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => {
  const listeners: any[] = [];

  return {
    collection: jest.fn(),
    query: jest.fn(),
    where: jest.fn(),
    doc: jest.fn(),
    updateDoc: jest.fn(),
    increment: jest.fn((n) => n),
    serverTimestamp: jest.fn(() => 'timestamp'),
    getDocs: jest.fn(),

    onSnapshot: jest.fn((_, callback) => {
      listeners.push(callback);
      return jest.fn();
    }),

    __triggerSnapshot: (data: any) => {
      const snapshot = {
        empty: data?.empty ?? false,
        docs: data?.docs ?? [],
      };

      listeners.forEach((cb) => cb(snapshot));
    },

    __resetListeners: () => {
      listeners.length = 0;
    },
  };
});

import {
  subscribeToBusinessTotals,
  subscribeToViewsLast7Days,
  trackBusinessView,
  incrementBusinessFavourite,
  decrementBusinessFavourite,
} from '@/services/analyticsService';

import {
  getDocs,
  updateDoc,
  doc,
} from 'firebase/firestore';

const mockedUpdateDoc = updateDoc as jest.Mock;
const mockedDoc = doc as jest.Mock;
const firestore = require('firebase/firestore');

describe('analyticsService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    firestore.__resetListeners?.();
  });

  test('subscribeToBusinessTotals aggregates correctly', () => {
    const callback = jest.fn();

    subscribeToBusinessTotals('owner1', callback);

    firestore.__triggerSnapshot({
      empty: false,
      docs: [
        {
          id: 'biz1',
          data: () => ({
            analytics: { views: 100, favourites: 20 },
          }),
        },
        {
          id: 'biz2',
          data: () => ({
            analytics: { views: 50, favourites: 10 },
          }),
        },
      ],
    });

    expect(callback).toHaveBeenCalledWith({
      businessId: 'biz1',
      views: 150,
      favourites: 30,
    });
  });

  test('subscribeToBusinessTotals returns zero when empty', () => {
    const callback = jest.fn();

    subscribeToBusinessTotals('owner1', callback);

    firestore.__triggerSnapshot({
      empty: true,
      docs: [],
    });

    expect(callback).toHaveBeenCalledWith({
      businessId: '',
      views: 0,
      favourites: 0,
    });
  });

  test('subscribeToViewsLast7Days returns 7-day data', () => {
    const callback = jest.fn();

    subscribeToViewsLast7Days('owner1', callback);

    firestore.__triggerSnapshot({
      empty: false,
      docs: [
        {
          data: () => ({
            analyticsDaily: {
              '2026-03-18': 5,
              '2026-03-17': 10,
            },
          }),
        },
      ],
    });

    const result = callback.mock.calls.at(-1)[0];

    expect(result).toHaveLength(7);
  });

  test('subscribeToViewsLast7Days returns empty when no data', () => {
    const callback = jest.fn();

    subscribeToViewsLast7Days('owner1', callback);

    firestore.__triggerSnapshot({
      empty: true,
      docs: [],
    });

    expect(callback).toHaveBeenCalledWith([]);
  });

  test('trackBusinessView only increments once per session', async () => {
    mockedDoc.mockReturnValue('doc-ref');
    mockedUpdateDoc.mockResolvedValue(undefined);

    await trackBusinessView('biz1');
    await trackBusinessView('biz1');

    expect(mockedUpdateDoc).toHaveBeenCalledTimes(1);
  });

  test('trackBusinessView writes to firestore', async () => {
    mockedDoc.mockReturnValue('doc-ref');
    mockedUpdateDoc.mockResolvedValue(undefined);

    await trackBusinessView('biz123');

    expect(mockedDoc).toHaveBeenCalledWith({}, 'businesses', 'biz123');
    expect(mockedUpdateDoc).toHaveBeenCalledTimes(1);
  });

  test('incrementBusinessFavourite updates firestore', async () => {
    mockedDoc.mockReturnValue('doc-ref');
    mockedUpdateDoc.mockResolvedValue(undefined);

    await incrementBusinessFavourite('biz1');

    expect(mockedUpdateDoc).toHaveBeenCalledTimes(1);
  });

  test('decrementBusinessFavourite updates firestore', async () => {
    mockedDoc.mockReturnValue('doc-ref');
    mockedUpdateDoc.mockResolvedValue(undefined);

    await decrementBusinessFavourite('biz1');

    expect(mockedUpdateDoc).toHaveBeenCalledTimes(1);
  });
});