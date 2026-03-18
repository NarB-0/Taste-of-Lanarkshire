import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import BusinessLogin from '@/app/(auth)/business/business_login';
import { useAuth } from '@/contexts/AuthContext';
import { router } from 'expo-router';
import { Alert } from 'react-native';

jest.mock('@/contexts/AuthContext');
jest.spyOn(Alert, 'alert');

describe('BusinessLogin', () => {
    beforeEach(() => {
    jest.clearAllMocks();
    });

    it('renders the business login screen', () => {
        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signIn: jest.fn(),
        });

        const { getByText, getByPlaceholderText } = render(<BusinessLogin />);

        // Title, labels and input boxes should render
        expect(getByText('Welcome Back')).toBeTruthy();
        expect(getByText('Login to continue')).toBeTruthy();

        expect(getByText('Email')).toBeTruthy();
        expect(getByPlaceholderText('Enter your email')).toBeTruthy();

        expect(getByText('Password')).toBeTruthy();
        expect(getByPlaceholderText('Enter your password')).toBeTruthy();


        expect(getByText('Login')).toBeTruthy();
        expect(getByText('Sign Up')).toBeTruthy();

    });

    it('calls signIn with correct details when form is valid', async () => {
        const signInMock = jest.fn();

        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signIn: signInMock,
        });

        const { getByPlaceholderText, getByText } = render(<BusinessLogin />);

        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test@example.com');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'Qwerty123');

        fireEvent.press(getByText('Login'));

        await waitFor(() => {
            expect(signInMock).toHaveBeenCalledWith(
                'test@example.com',
                'Qwerty123',
            );
        });
    });

    it('shows error when trying to submit empty form ', async () => {
        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signIn: jest.fn(),
        });

        const { getByText, findByText } = render(<BusinessLogin />);

        fireEvent.press(getByText('Login'));

        expect(await findByText('Email is required')).toBeTruthy();
        expect(await findByText('Password is required')).toBeTruthy();

    });

    it('shows error when email entered is not an email ', async () => {
        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signIn: jest.fn(),
        });

        const { getByPlaceholderText, getByText, findByText } = render(<BusinessLogin />);

        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'Password123');
        expect(await findByText('Enter a valid email')).toBeTruthy();

    });

    it('shows error when password entered is not long enough ', async () => {
        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signIn: jest.fn(),
        });

        const { getByPlaceholderText, getByText, findByText } = render(<BusinessLogin />);

        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test@gmail.com');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'passwor');

        expect(await findByText('Password must be at least 8 characters')).toBeTruthy();

    });

    it('calls router dismiss all after clicking sign up', async () => {
        const signInMock = jest.fn().mockResolvedValue(undefined);

        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signIn: signInMock,
        });

        const { getByPlaceholderText, getByText } = render(<BusinessLogin />);

        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test@example.com');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'Qwerty123');

        fireEvent.press(getByText('Login'));

        await waitFor(() => {
            expect(router.dismissAll).toHaveBeenCalled();
        });

    });

    it('Error Alert shows up when signup fails', async () => {
        const signInMock = jest.fn().mockRejectedValue({ code: 'auth/invalid-credential', });

        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signIn: signInMock,
        });

        const { getByPlaceholderText, getByText } = render(<BusinessLogin />);

        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test@example.com');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'Qwerty123');

        fireEvent.press(getByText('Login'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenNthCalledWith(
                1,
                'Login Error',
                'Invalid email or password.',
            );
        });

    });

    it('Proceeds to home page after entering valid details', async () => {
        const signInMock = jest.fn().mockResolvedValue(undefined);

        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signIn: signInMock,
        });

        const { getByPlaceholderText, getByText } = render(<BusinessLogin />);

        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test@example.com');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'Qwerty123');

        fireEvent.press(getByText('Login'));

        await waitFor(() => {
        expect(router.replace).toHaveBeenCalledWith('/(business)/business_home');
        });

    });


});
