import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import SetupStep1 from '@/app/(auth)/business/setup/step1';
import { useBusinessRegistration } from '@/contexts/BusinessRegistrationContext';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';

jest.mock('@/contexts/AuthContext');
jest.spyOn(Alert, 'alert');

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
  const updateDataMock = jest.fn();
  const logOutMock = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
        user: null,
        role: null,
        loading: false,
        logOut: logOutMock,
    });

    (useBusinessRegistration as jest.Mock).mockReturnValue({
      data: {
        businessName: '',
        category: '',
        cuisine: [],
        description: '',
      },
      updateData: updateDataMock,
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

  it('shows error when trying to submit empty form ', async () => {
    const { getByText, findByText } = render(<SetupStep1 />);

    fireEvent.press(getByText('Next'));

    expect(await findByText('Business name is required')).toBeTruthy();
    expect(await findByText('Please select a category')).toBeTruthy();
    expect(await findByText('Select at least one cuisine type')).toBeTruthy();
    expect(await findByText('Please enter a short description')).toBeTruthy();

  });

  it('sets category when dropdown value changes', async () => {
    const { getByTestId, getByText } = render(<SetupStep1 />);

    fireEvent(getByTestId('category-dropdown'), 'onChange', {value: 'restaurant', label: 'Restaurant'});

    await waitFor(() => {
      expect(getByText("Restaurant")).toBeTruthy();
    });
  });


  it('allows adding a custom cuisine', async () => {
    const { getByPlaceholderText, getByText } = render(<SetupStep1 />);

    fireEvent.changeText(getByPlaceholderText('Add new cuisine type'), 'Scottish');

    fireEvent.press(getByText('Add'));

    await waitFor(() => {
      expect(getByText('Scottish')).toBeTruthy();
      expect(getByPlaceholderText('Add new cuisine type')).toBeTruthy();
    });
  });

  it('proceeds to step 2 when form is valid', async () => {
    const { getByPlaceholderText, getByText, getByTestId } = render(<SetupStep1 />);

    fireEvent.changeText(getByPlaceholderText('Enter Business Name'), 'My Business');

    fireEvent(getByTestId('category-dropdown'), 'onChange', { label: 'Restaurant', value: 'restaurant' });

    fireEvent.press(getByText('Italian'));

    fireEvent.changeText(getByPlaceholderText('Enter Short Description'), 'A short description');

    fireEvent.press(getByText('Next'));

    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith('/business/setup/step2');
    });
  });

  it('shows cancel setup confirmation alert when cancel clicked', async () => {
    const { getByText } = render(<SetupStep1 />);

    fireEvent.press(getByText('Cancel'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenNthCalledWith(
        1,
        'Cancel setup?',
        'Your setup progress will be lost and you will be signed out.',
        expect.any(Array)
      );
    });
  });

  it('logs out when Exit Setup is clicked', async () => {
    const { getByText } = render(<SetupStep1 />);
    fireEvent.press(getByText('Cancel'));

    const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
    const buttons = alertCall[2];

    buttons[1].onPress();

    expect(logOutMock).toHaveBeenCalled();
  });

  it('redirects when exit setup is clicked', async () => {
    const { getByText } = render(<SetupStep1 />);

    fireEvent.press(getByText('Cancel'));

    const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
    const buttons = alertCall[2];

    await buttons[1].onPress();

    expect(router.replace).toHaveBeenCalledWith('/');
  });

});