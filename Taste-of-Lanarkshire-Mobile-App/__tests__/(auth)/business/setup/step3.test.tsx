import React from 'react';
import { render } from '@testing-library/react-native';
import SetupStep3 from '@/app/(auth)/business/setup/step3';

import { useBusinessRegistration } from '@/contexts/BusinessRegistrationContext';

jest.mock('@/contexts/BusinessRegistrationContext');

describe('SetupStep3', () => {
  beforeEach(() => {
    (useBusinessRegistration as jest.Mock).mockReturnValue({
      data: {
        openingHours: {},
        priceRange: '',
        logo: '',
        coverImage: '',
      },
      submitBusiness: jest.fn(),
    });
  });

  it('renders all inputs and buttons', () => {
    const { getByText } = render(<SetupStep3 />);

    expect(getByText('Opening Hours & Media')).toBeTruthy();

    // Days of week titles
    expect(getByText('Monday')).toBeTruthy();
    expect(getByText('Tuesday')).toBeTruthy();
    expect(getByText('Wednesday')).toBeTruthy();
    expect(getByText('Thursday')).toBeTruthy();
    expect(getByText('Friday')).toBeTruthy();
    expect(getByText('Saturday')).toBeTruthy();
    expect(getByText('Sunday')).toBeTruthy();

    // Price range
    expect(getByText('Price Range')).toBeTruthy();
    expect(getByText('£')).toBeTruthy();
    expect(getByText('££')).toBeTruthy();
    expect(getByText('£££')).toBeTruthy();

    // Image upload
    expect(getByText('Logo')).toBeTruthy();
    expect(getByText('Upload Logo')).toBeTruthy();

    expect(getByText('Cover Image')).toBeTruthy();
    expect(getByText('Upload Cover Image')).toBeTruthy();

    // Next button
    expect(getByText('Submit')).toBeTruthy();
  });
});