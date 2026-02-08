import React from 'react';
import { render } from '@testing-library/react-native';
import SetupStep4 from '@/app/(auth)/business/setup/subscription';

jest.mock('@/contexts/BusinessRegistrationContext');

describe('SetupStep4', () => {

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

    expect(getByText('Secure payment powered by Stripe. Cancel anytime before renewal.')).toBeTruthy();

  });
});