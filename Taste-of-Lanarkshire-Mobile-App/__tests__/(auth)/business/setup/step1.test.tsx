import React from 'react';
import { render } from '@testing-library/react-native';
import SetupStep1 from '@/app/(auth)/business/setup/step1';
import { useBusinessRegistration } from '@/contexts/BusinessRegistrationContext';

jest.mock('@/contexts/BusinessRegistrationContext');

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { uid: 'test-user' },
    loading: false,
    // add any functions the component calls:
    signIn: jest.fn(),
    signOut: jest.fn(),
  }),
}));

describe('SetupStep1', () => {
  beforeEach(() => {

    (useBusinessRegistration as jest.Mock).mockReturnValue({
      data: {
        businessName: '',
        category: '',
        cuisine: [],
        description: '',
      },
      updateData: jest.fn(),
      clearData: jest.fn(),
      submitBusiness: jest.fn(),
    });
  });

  it('renders all inputs and buttons', () => {
    const { getByText, getByPlaceholderText } = render(<SetupStep1 />);

    expect(getByText('Basic Info')).toBeTruthy();

    expect(getByText('Business Name')).toBeTruthy();
    expect(getByPlaceholderText('Enter Business Name')).toBeTruthy();

    expect(getByText('Category')).toBeTruthy();
    expect(getByText('Cuisine Types')).toBeTruthy();

    expect(getByText('Short Description')).toBeTruthy();
    expect(getByPlaceholderText('Enter Short Description')).toBeTruthy();

    expect(getByText('Cancel')).toBeTruthy();
    expect(getByText('Next')).toBeTruthy();
  });
});