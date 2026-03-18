import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import FinancesScreen from '@/app/(business)/finances';
import Purchases from 'react-native-purchases';

jest.mock('react-native-purchases');

describe('BusinessFinances', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders active subscription with future renewal date', async () => {
    (Purchases.getCustomerInfo as jest.Mock).mockResolvedValue({
      entitlements: {
        active: {
          'Taste of Lanarkshire Pro': {
            isActive: true,
            expirationDate: '2469-09-20T00:00:00Z',
          },
        },
      },
    });

    const { getByText } = render(<FinancesScreen />);

    await waitFor(() => {
      expect(getByText('Subscription Summary')).toBeTruthy();
    });

    expect(getByText('Active')).toBeTruthy();
    expect(getByText(/2469/)).toBeTruthy();
    expect(getByText('Manage or Cancel Subscription')).toBeTruthy();
  });

  it('renders inactive subscription correctly', async () => {
    (Purchases.getCustomerInfo as jest.Mock).mockResolvedValue({
      entitlements: {
        active: {},
      },
    });

    const { getByText } = render(<FinancesScreen />);

    await waitFor(() => {
      expect(getByText('Subscription Summary')).toBeTruthy();
    });

    expect(getByText('Inactive')).toBeTruthy();
  });

  it('handles missing entitlement safely', async () => {
    (Purchases.getCustomerInfo as jest.Mock).mockResolvedValue({
      entitlements: {},
    });

    const { getByText } = render(<FinancesScreen />);

    await waitFor(() => {
      expect(getByText('Subscription Summary')).toBeTruthy();
    });

    expect(getByText('Inactive')).toBeTruthy();
  });

  it('shows loading state initially', () => {
    (Purchases.getCustomerInfo as jest.Mock).mockReturnValue(
      new Promise(() => {})
    );

    const { getByText } = render(<FinancesScreen />);
    expect(getByText('Loading subscription…')).toBeTruthy();
  });
});