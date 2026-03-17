jest.mock('@/config/firebase', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  doc: jest.fn(),
  updateDoc: jest.fn(),
  increment: jest.fn((n) => n),
  serverTimestamp: jest.fn(() => 'timestamp'),
}));

import {
  fetchBusinessTotals,
  fetchViewsLast7Days,
  trackBusinessView,
} from '@/services/analyticsService';

import { getDocs, updateDoc, doc } from 'firebase/firestore';

const mockedGetDocs = getDocs as jest.Mock;
const mockedUpdateDoc = updateDoc as jest.Mock;
const mockedDoc = doc as jest.Mock;

describe('analyticsService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset the module between tests so the in-memory session Set that
    // trackBusinessView uses for deduplication is cleared. Without this,
    // a business ID viewed in one test is permanently skipped in later
    // tests inside the same Jest worker, making order-dependent failures.
    jest.resetModules();
  });

  test('fetchBusinessTotals returns analytics values', async () => {
    mockedGetDocs.mockResolvedValue({
      empty: false,
      docs: [
        {
          id: 'biz1',
          data: () => ({
            analytics: {
              views: 120,
              favourites: 30,
            },
          }),
        },
      ],
    });

    const result = await fetchBusinessTotals('owner1');

    expect(result).toEqual({
      businessId: 'biz1',
      views: 120,
      favourites: 30,
    });
  });

  test('fetchBusinessTotals returns zero when no business exists', async () => {
    mockedGetDocs.mockResolvedValue({
      empty: true,
      docs: [],
    });

    const result = await fetchBusinessTotals('owner1');

    expect(result).toEqual({
      businessId: '',
      views: 0,
      favourites: 0,
    });
  });

  test('fetchViewsLast7Days returns 7 points with mapped daily values', async () => {
    const today = new Date();
    const d1 = new Date(today);
    d1.setDate(today.getDate() - 1);
    const d2 = new Date(today);
    d2.setDate(today.getDate() - 2);

    const key1 = d1.toISOString().split('T')[0];
    const key2 = d2.toISOString().split('T')[0];

    mockedGetDocs.mockResolvedValue({
      empty: false,
      docs: [
        {
          data: () => ({
            analyticsDaily: {
              [key1]: 5,
              [key2]: 10,
            },
          }),
        },
      ],
    });

    const result = await fetchViewsLast7Days('owner1');

    expect(result).toHaveLength(7);
    expect(result.some((d) => d.views === 5)).toBe(true);
    expect(result.some((d) => d.views === 10)).toBe(true);
  });

  test('fetchViewsLast7Days returns 7 zero points when no business exists', async () => {
    mockedGetDocs.mockResolvedValue({
      empty: true,
      docs: [],
    });

    const result = await fetchViewsLast7Days('owner1');

    expect(result).toHaveLength(7);
    expect(result.every((d) => d.views === 0)).toBe(true);
  });

  test('trackBusinessView increments firestore counters', async () => {
    mockedDoc.mockReturnValue('doc-ref');
    mockedUpdateDoc.mockResolvedValue(undefined);

    await trackBusinessView('business123');

    expect(mockedDoc).toHaveBeenCalledWith({}, 'businesses', 'business123');
    expect(mockedUpdateDoc).toHaveBeenCalledTimes(1);
  });

  test('trackBusinessView does not double count same session', async () => {
    mockedDoc.mockReturnValue('doc-ref');
    mockedUpdateDoc.mockResolvedValue(undefined);

    // Both calls use the same ID within one test — the second should be skipped
    await trackBusinessView('business456');
    await trackBusinessView('business456');

    expect(mockedUpdateDoc).toHaveBeenCalledTimes(1);
  });
});