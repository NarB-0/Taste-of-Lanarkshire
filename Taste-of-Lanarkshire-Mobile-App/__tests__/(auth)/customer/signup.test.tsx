import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import SignUpScreen from '../../../app/(auth)/customer/signup';
import { useAuth } from '@/contexts/AuthContext';
import { router } from 'expo-router';
import { Alert } from 'react-native';

jest.mock('@/contexts/AuthContext');
jest.spyOn(Alert, 'alert');

describe('SignUpScreen', () => {

    beforeEach(() => {
    jest.clearAllMocks();
    });

    it('renders the business register screen', () => {
        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signUp: jest.fn(),
        });

        const { getByText, getByPlaceholderText } = render(<SignUpScreen />);

        // Title, labels and input boxes should render
        expect(getByText('Create Account')).toBeTruthy();
        expect(getByText('Sign up to get started')).toBeTruthy();

        expect(getByText('Email')).toBeTruthy();
        expect(getByPlaceholderText('Enter your email')).toBeTruthy();

        expect(getByText('Password')).toBeTruthy();
        expect(getByPlaceholderText('Enter your password')).toBeTruthy();

        expect(getByText('Confirm Password')).toBeTruthy();
        expect(getByPlaceholderText('Confirm your password')).toBeTruthy();


        expect(getByText('Sign Up')).toBeTruthy();
        expect(getByText('Login')).toBeTruthy();

    });

    it('calls signUp with correct details when form is valid', async () => {
        const signUpMock = jest.fn().mockResolvedValue(undefined);

        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signUp: signUpMock,
        });

        const { getByPlaceholderText, getByText } = render(<SignUpScreen />);

        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test@example.com');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'Qwerty123');
        fireEvent.changeText(getByPlaceholderText('Confirm your password'), 'Qwerty123');

        fireEvent.press(getByText('Sign Up'));

        await waitFor(() => {
            expect(signUpMock).toHaveBeenCalledWith(
                'test@example.com',
                'Qwerty123',
                'customer'
            );
        });
    });

    it('shows error when trying to submit empty form ', async () => {
        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signUp: jest.fn(),
        });

        const { getByPlaceholderText, getByText, findByText } = render(<SignUpScreen />);

        fireEvent.changeText(getByPlaceholderText('Enter your email'), '');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), '');
        fireEvent.changeText(getByPlaceholderText('Confirm your password'), '');

        fireEvent.press(getByText('Sign Up'));

        expect(await findByText('Email is required')).toBeTruthy();
        expect(await findByText('Password is required')).toBeTruthy();
        expect(await findByText('Confirm password is required')).toBeTruthy();

    });

    it('shows error when passwords do not match and when password is not strong enough', async () => {
        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signUp: jest.fn(),
        });

        const { getByPlaceholderText, findByText } = render(<SignUpScreen />);


        // passwords are different 
        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test@example.com');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'Password123');
        fireEvent.changeText(getByPlaceholderText('Confirm your password'), 'Password321');

        expect(await findByText('Passwords do not match')).toBeTruthy();

        // passwords is too short 
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'passwo');
        fireEvent.changeText(getByPlaceholderText('Confirm your password'), 'passwo');

        expect(await findByText('Password must be at least 8 characters')).toBeTruthy();

        // password should have a lowercase letter 
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'PASSWORD');
        fireEvent.changeText(getByPlaceholderText('Confirm your password'), 'PASSWORD');

        expect(await findByText('Password must contain at least one lowercase letter')).toBeTruthy();

        // password should have a uppercase letter 
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'password');
        fireEvent.changeText(getByPlaceholderText('Confirm your password'), 'password');

        expect(await findByText('Password must contain at least one uppercase letter')).toBeTruthy();

        // password should have a number 
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'Password');
        fireEvent.changeText(getByPlaceholderText('Confirm your password'), 'Password');

        expect(await findByText('Password must contain at least one number')).toBeTruthy();

    });


    it('shows error when email entered is not an email ', async () => {
        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signUp: jest.fn(),
        });

        const { getByPlaceholderText, getByText, findByText } = render(<SignUpScreen />);

        // email entered is not an email
        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'password123');
        fireEvent.changeText(getByPlaceholderText('Confirm your password'), 'password321');

        fireEvent.press(getByText('Sign Up'));

        expect(await findByText('Invalid email')).toBeTruthy();
    });

    it('does not call router.dismissAll after successful sign up (navigation handled by index)', async () => {
        const signUpMock = jest.fn().mockResolvedValue(undefined);

        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signUp: signUpMock,
        });

        const { getByPlaceholderText, getByText } = render(<SignUpScreen />);

        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test@example.com');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'Qwerty123');
        fireEvent.changeText(getByPlaceholderText('Confirm your password'), 'Qwerty123');

        fireEvent.press(getByText('Sign Up'));

        await waitFor(() => {
            expect(signUpMock).toHaveBeenCalled();
            expect(router.dismissAll).not.toHaveBeenCalled();
        });
    });

    it('Error Alert shows up when signup fails', async () => {
        const signUpMock = jest.fn().mockRejectedValue({ code: 'auth/email-already-in-use', });

        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signUp: signUpMock,
        });

        const { getByPlaceholderText, getByText } = render(<SignUpScreen />);

        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test@example.com');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'Qwerty123');
        fireEvent.changeText(getByPlaceholderText('Confirm your password'), 'Qwerty123');

        fireEvent.press(getByText('Sign Up'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenNthCalledWith(
                1,
                'Sign Up Error',
                'An account with this email already exists.',
            );
        });

    });

    it('does not navigate after successful sign up (navigation handled by index)', async () => {
        const signUpMock = jest.fn().mockResolvedValue(undefined);

        (useAuth as jest.Mock).mockReturnValue({
            user: null,
            role: null,
            loading: false,
            signUp: signUpMock,
        });

        const { getByPlaceholderText, getByText } = render(<SignUpScreen />);

        fireEvent.changeText(getByPlaceholderText('Enter your email'), 'test@example.com');
        fireEvent.changeText(getByPlaceholderText('Enter your password'), 'Qwerty123');
        fireEvent.changeText(getByPlaceholderText('Confirm your password'), 'Qwerty123');

        fireEvent.press(getByText('Sign Up'));

        await waitFor(() => {
            expect(signUpMock).toHaveBeenCalled();
            expect(router.replace).not.toHaveBeenCalled();
        });
    });
});