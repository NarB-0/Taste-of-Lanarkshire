import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import AboutUsScreen from '@/app/about';
import { router } from 'expo-router';

jest.mock('@/constants/styles', () => ({
    getStyle: () => ({
        container: {},
        card: {},
        subtitle: {},
        sectionTitle: {},
        text: {},
    }),
    getColors: () => ({
        foreground_default: 'black',
        subtitle: 'gray',
    }),
}));

jest.mock('@expo/vector-icons', () => ({
    Ionicons: () => null,
}));

describe('AboutUsScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders main content', () => {
        const { getByText } = render(<AboutUsScreen />);

        expect(getByText('About Us')).toBeTruthy();
        expect(getByText('Our Mission')).toBeTruthy();
        expect(getByText('What We Do')).toBeTruthy();
        expect(getByText('Our Team')).toBeTruthy();
    });

    it('calls router.back when canGoBack is true', () => {
        (router.canGoBack as jest.Mock).mockReturnValue(true);

        const { getByTestId } = render(<AboutUsScreen />);

        fireEvent.press(getByTestId('back-button'));

        expect(router.back).toHaveBeenCalled();
        expect(router.replace).not.toHaveBeenCalled();
    });

    it('calls router.replace when canGoBack is false', () => {
        (router.canGoBack as jest.Mock).mockReturnValue(false);

        const { getByTestId } = render(<AboutUsScreen />);

        fireEvent.press(getByTestId('back-button'));

        expect(router.replace).toHaveBeenCalledWith('/');
        expect(router.back).not.toHaveBeenCalled();
    });
});