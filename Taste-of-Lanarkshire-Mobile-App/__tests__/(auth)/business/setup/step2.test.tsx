import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import SetupStep2 from '@/app/(auth)/business/setup/step2';

import { useBusinessRegistration } from '@/contexts/BusinessRegistrationContext';
import { router } from 'expo-router';

jest.mock('@/contexts/BusinessRegistrationContext');

describe('SetupStep2', () => {
  const updateDataMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useBusinessRegistration as jest.Mock).mockReturnValue({
      data: {
        address: '',
        postcode: '',
        phone: '',
        website: '',
        lat: 0,
        lng: 0,
      },
      updateData: updateDataMock,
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

  it('shows validation errors when submitting empty form', async () => {
    const { getByText, findByText } = render(<SetupStep2 />);
    fireEvent.press(getByText('Next'));
    expect(await findByText('Address is required')).toBeTruthy();
    expect(await findByText('Postcode is required')).toBeTruthy();
    expect(await findByText('Enter a valid phone number')).toBeTruthy();
  });

  it('shows error when Find on Map clicked without address/postcode', async () => {
    const { getByText, findByText } = render(<SetupStep2 />);
    fireEvent.press(getByText('Find on Map'));
    expect(await findByText('Please enter both address and postcode before finding on map.')).toBeTruthy();
  });

  it('calls updateData and navigates to step3 when form is valid', async () => {
    const { getByPlaceholderText, getByText } = render(<SetupStep2 />);

    fireEvent.changeText(getByPlaceholderText('Street, city'), '123 Main St');
    fireEvent.changeText(getByPlaceholderText('Postcode'), 'AB12 3CD');
    fireEvent.changeText(getByPlaceholderText('Phone number'), '01234567890');
    fireEvent.changeText(getByPlaceholderText('yourwebsite.com'), 'mywebsite.com');

    fireEvent.press(getByText('Next'));

    await waitFor(() => {
      expect(updateDataMock).toHaveBeenCalledWith({
        address: '123 Main St',
        postcode: 'AB12 3CD',
        phone: '01234567890',
        website: 'mywebsite.com',
        lat: 0,
        lng: 0
      });
    });
  });

  it('calls updateData and navigates to step3 when form is valid', async () => {
    const { getByPlaceholderText, getByText } = render(<SetupStep2 />);

    fireEvent.changeText(getByPlaceholderText('Street, city'), '123 Main St');
    fireEvent.changeText(getByPlaceholderText('Postcode'), 'AB12 3CD');
    fireEvent.changeText(getByPlaceholderText('Phone number'), '01234567890');
    fireEvent.changeText(getByPlaceholderText('yourwebsite.com'), 'mywebsite.com');

    fireEvent.press(getByText('Next'));

    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith('/business/setup/step3');
    });
  });
});
