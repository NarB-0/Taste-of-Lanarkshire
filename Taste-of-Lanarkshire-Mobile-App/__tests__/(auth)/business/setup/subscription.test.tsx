import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import SetupStep4 from '@/app/(auth)/business/setup/subscription';
import { router } from 'expo-router';
import { Alert, Linking } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import Purchases from 'react-native-purchases';
import { addDoc, getDocs, setDoc } from 'firebase/firestore';

jest.mock('@/contexts/AuthContext');

jest.spyOn(Alert, 'alert');

jest.mock('@/contexts/BusinessRegistrationContext');

jest.mock('@/config/firebase', () => ({
  auth: {
    currentUser: { uid: '123' },
  },
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  addDoc: jest.fn(),
  collection: jest.fn(),
  getDocs: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  setDoc: jest.fn(),
}));

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    restorePurchases: jest.fn(),
    getOfferings: jest.fn(),
    purchasePackage: jest.fn(),
  },
}));

jest.spyOn(Linking, 'openURL').mockImplementation(jest.fn());

describe('SetupStep4', () => {
  const logOutMock = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      role: null,
      loading: false,
      logOut: logOutMock,
    });
  });

  it('renders all information on page', () => {
    const { getByText } = render(<SetupStep4 />);

    expect(getByText('Subscription')).toBeTruthy();

    expect(getByText('A business subscription is required to access the platform.')).toBeTruthy();

    expect(getByText('£50 / year')).toBeTruthy();
    expect(getByText('Billed annually — less than £5 per month')).toBeTruthy();

    expect(getByText('What\'s included:')).toBeTruthy();
    expect(getByText('+ Featured on the app map')).toBeTruthy();
    expect(getByText('+ Appear in search results')).toBeTruthy();
    expect(getByText('+ Customer favourites')).toBeTruthy();
    expect(getByText('+ Analytics insights')).toBeTruthy();


    expect(getByText('Payment summary')).toBeTruthy();
    expect(getByText('Total')).toBeTruthy();
    expect(getByText('£50.00')).toBeTruthy();

    expect(getByText('Cancel')).toBeTruthy();
    expect(getByText('Continue')).toBeTruthy();

    expect(getByText('Restore Purchases')).toBeTruthy();
    expect(getByText('Terms of Service')).toBeTruthy();
    expect(getByText('Privacy Policy')).toBeTruthy();

    expect(getByText('Secure payment powered by RevenueCat. Cancel anytime before renewal.')).toBeTruthy();

  });

  it('shows cancel setup confirmation alert when cancel clicked', async () => {
    const { getByText } = render(<SetupStep4 />);

    fireEvent.press(getByText('Cancel'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenNthCalledWith(
        1,
        'Cancel setup?',
        'Your setup progress will be saved but you will be signed out.',
        expect.any(Array)
      );
    });
  });

  it('logs out when Exit Setup is clicked', async () => {
    const { getByText } = render(<SetupStep4 />);
    fireEvent.press(getByText('Cancel'));

    const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
    const buttons = alertCall[2];

    buttons[1].onPress();

    expect(logOutMock).toHaveBeenCalled();
  });

  it('redirects when exit setup is clicked', async () => {
    const { getByText } = render(<SetupStep4 />);

    fireEvent.press(getByText('Cancel'));

    const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
    const buttons = alertCall[2];

    await buttons[1].onPress();

    expect(router.replace).toHaveBeenCalledWith('/');
  });

  it('restores subscription when restore clicked + entitlement exists', async () => {
    (Purchases.restorePurchases as jest.Mock).mockResolvedValue({ entitlements: { active: { 'Taste of Lanarkshire Pro': {},},},});

    // isSetupComplete: false so the restore flow redirects to setup step 1
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      role: null,
      loading: false,
      logOut: logOutMock,
      isSetupComplete: false,
    });

    const { getByText } = render(<SetupStep4 />);

    fireEvent.press(getByText('Restore Purchases'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Restored',
        'Your subscription has been restored.'
      );
    });

    expect(router.replace).toHaveBeenCalledWith('/(auth)/business/setup/step1');
  });

  it('shows alert when no active subscription found on restore', async () => {
    (Purchases.restorePurchases as jest.Mock).mockResolvedValue({ entitlements: { active: {} }, });

    const { getByText } = render(<SetupStep4 />);

    fireEvent.press(getByText('Restore Purchases'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'No active subscription',
        'No previous subscription was found.'
      );
    });
  });

  it('shows error alert when restore fails', async () => {
    (Purchases.restorePurchases as jest.Mock).mockRejectedValue({message: 'Restore failed',});

    const { getByText } = render(<SetupStep4 />);

    fireEvent.press(getByText('Restore Purchases'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Restore Error',
        'Restore failed'
      );
    });
  });

  it('shows alert when no offering available', async () => {
    (Purchases.getOfferings as jest.Mock).mockResolvedValue({ current: null,});

    const { getByText } = render(<SetupStep4 />);

    fireEvent.press(getByText('Continue'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Product unavailable',
        'Please try again later.'
      );
    });
  });

  it('shows error alert when purchase fails', async () => {
    (Purchases.getOfferings as jest.Mock).mockResolvedValue({ current: { availablePackages: [{ packageType: 'ANNUAL' }], }, });

    (Purchases.purchasePackage as jest.Mock).mockRejectedValue({ message: 'Purchase failed',});

    const { getByText } = render(<SetupStep4 />);

    fireEvent.press(getByText('Continue'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Purchase Error',
        'Purchase failed'
      );
    });
  });

  it('completes successful purchase and redirects', async () => {
    (Purchases.getOfferings as jest.Mock).mockResolvedValue({ current: { availablePackages: [{ packageType: 'ANNUAL' }],},});

    (Purchases.purchasePackage as jest.Mock).mockResolvedValue({
      customerInfo: {
        entitlements: {
          active: {
            'Taste of Lanarkshire Pro': {
              expirationDate: new Date().toISOString(),
            },
          },
        },
      },
    });

    (getDocs as jest.Mock).mockResolvedValue({ empty: true });
    (addDoc as jest.Mock).mockResolvedValue({ id: 'business123' });
    (setDoc as jest.Mock).mockResolvedValue(undefined);

    const { getByText } = render(<SetupStep4 />);

    fireEvent.press(getByText('Continue'));

    await waitFor(() => {
      expect(addDoc).toHaveBeenCalled();
      expect(setDoc).toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/');
    });
  });

  it('opens terms of service link', () => {
    const { getByText } = render(<SetupStep4 />);

    fireEvent.press(getByText('Terms of Service'));

    expect(Linking.openURL).toHaveBeenCalledWith(
      'https://tasteoflanarkshire.com/terms'
    );
  });
});