import React from 'react';
import { render } from '@testing-library/react-native';
import SetupStep2 from '@/app/(auth)/business/setup/step2';

import { useBusinessRegistration } from '@/contexts/BusinessRegistrationContext';

jest.mock('@/contexts/BusinessRegistrationContext');

describe('SetupStep2', () => {
  beforeEach(() => {
    (useBusinessRegistration as jest.Mock).mockReturnValue({
      data: {
        address: '',
        postcode: '',
        phone: '',
        website: '',
        lat: 0,
        lng: 0,
      },
      updateData: jest.fn(),
      clearData: jest.fn(),
      submitBusiness: jest.fn(),
    });
  });

  it('renders all inputs and buttons', () => {
    const { getByText, getByPlaceholderText } = render(<SetupStep2 />);

    expect(getByText('Location & Contact Details')).toBeTruthy();

    expect(getByText('Address')).toBeTruthy();
    expect(getByPlaceholderText('Street, city')).toBeTruthy();

    expect(getByText('Postcode')).toBeTruthy();
    expect(getByPlaceholderText('Postcode')).toBeTruthy();

    expect(getByText('Find on Map')).toBeTruthy();

    expect(getByText('Pin your location')).toBeTruthy();

    expect(getByText('Phone')).toBeTruthy();
    expect(getByPlaceholderText('Phone number')).toBeTruthy();

    expect(getByText('Website')).toBeTruthy();
    expect(getByPlaceholderText('yourwebsite.com')).toBeTruthy();

    expect(getByText('Next')).toBeTruthy();
  });
});