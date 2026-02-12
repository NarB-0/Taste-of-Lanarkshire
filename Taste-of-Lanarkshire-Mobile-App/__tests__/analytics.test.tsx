import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import AnalyticsScreen from '../app/(business)/analytics';
import { getDocs } from 'firebase/firestore';

// Mock Firebase
jest.mock('@/config/firebase', () => ({
  db: {},
  auth: { currentUser: { uid: 'test-user-id' } },
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  updateDoc: jest.fn(),
}));

jest.mock('@/constants/styles', () => ({
  getStyle: jest.fn(() => ({
    container: { flex: 1 },
    text: { color: '#000' },
    alternate: { backgroundColor: '#f0f0f0' },
  })),
}));

describe('AnalyticsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows loading state initially', () => {
    const { getByText } = render(<AnalyticsScreen />);
    expect(getByText('Loading analytics...')).not.toBeNull();
  });

  it('shows error when user is not authenticated', async () => {
    const firebaseMock = require('../config/firebase');
    const originalAuth = firebaseMock.auth;
    firebaseMock.auth = { currentUser: null };

    const { getByText } = render(<AnalyticsScreen />);

    await waitFor(() => {
      expect(getByText('Not authenticated')).toBeTruthy();
    });

    firebaseMock.auth = originalAuth;
  });

  it('shows error when no business is found', async () => {
    (getDocs as jest.Mock).mockResolvedValue({
      empty: true,
      docs: [],
    });

    const { getByText } = render(<AnalyticsScreen />);

    await waitFor(() => {
      expect(getByText(/No business found/)).toBeTruthy();
    });
  });

  it('fetches and displays analytics data', async () => {
    const mockBusinessData = {
      analytics: {
        views: 1234,
        clickThroughs: 567,
        saves: 89,
      },
      avgRating: 4.5,
    };

    (getDocs as jest.Mock).mockResolvedValue({
      empty: false,
      docs: [
        {
          id: 'business-id',
          data: () => mockBusinessData,
        },
      ],
    });

    const { getByText } = render(<AnalyticsScreen />);

    await waitFor(() => {
      expect(getByText('Analytics Loaded')).toBeTruthy();
    });
  });

  it('handles fetch errors gracefully', async () => {
    (getDocs as jest.Mock).mockRejectedValue(new Error('Network error'));

    const { getByText } = render(<AnalyticsScreen />);

    await waitFor(() => {
      expect(getByText('Network error')).toBeTruthy();
    });
  });
});