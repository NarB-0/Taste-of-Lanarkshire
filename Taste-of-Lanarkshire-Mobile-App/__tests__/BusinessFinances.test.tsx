import React from 'react';
import { render, act } from '@testing-library/react-native';
// Use a mock to disable the firebase imports so that they don't immediately throw errors
jest.mock('@/config/firebase.ts', () => {
    return {
        default: jest.fn().mockImplementation(() => ({
            auth:null,
            db:null
        }))
    };
});
import TabTwoScreen from '@/app/(business)/finances.tsx';
import getBusinessData from '@/helpers/finances-helper'
jest.mock('@/helpers/finances-helper');

describe('BusinessFinances', () => {
    it('renders correct date when it is in the future', async () => {
        getBusinessData.mockImplementation(() => Promise.resolve({ contractEndDate: 25000, })) // Use a random contract end date - we're goind to ignore it here anyway
        const { getByText } = render(<TabTwoScreen />);
        await act(async () => {
            await Promise.resolve(); // Let all promises resolve
        });
        expect(getByText('Your Subscription')).toBeTruthy();
        expect(getByText('Billing')).toBeTruthy();
        expect(getByText('Cost:')).toBeTruthy();
        expect(getByText('£50.00 (annually)')).toBeTruthy();
        expect(getByText('Next Due:')).toBeTruthy();
        expect(getByText('What You Get')).toBeTruthy();
        expect(getByText('- Featured on our maps')).toBeTruthy();
        expect(getByText('- Analytics insights')).toBeTruthy();
    });
    it('renders correct date when it is in the future', async () => {
        getBusinessData.mockImplementation(() => Promise.resolve({ contractEndDate: 15769699000, })) // Set 'Sep 20th 2469' as the contract end date - This is a reasonable date that will *always* be in the future
        const { getByText } = render(<TabTwoScreen />);
        await act(async () => {
            await Promise.resolve(); // Let all promises resolve
        });
        expect(getByText(/Fri Sep 20 2469/)).toBeTruthy();
    });
    it('renders correctly when date is overdue', async () => {
        getBusinessData.mockImplementation(() => Promise.resolve({ contractEndDate: 0, })) // Set 'Jan 1st 1970' as the contract end date - This is a date that is long overdue
        const { getByText } = render(<TabTwoScreen />);
        await act(async () => {
            await Promise.resolve(); // Let all promises resolve
        });
        expect(getByText(/OVERDUE - Please renew your subscription ASAP/)).toBeTruthy();
    });
    it('renders correctly when date is invalid', async () => {
        getBusinessData.mockImplementation(() => Promise.resolve({ contractEndDate: "INVALID", })) // Set the contract end date as a string (should be a number)
        const { getByText } = render(<TabTwoScreen />);
        await act(async () => {
            await Promise.resolve(); // Let all promises resolve
        });
        expect(getByText(/Invalid Date \(in NaN days\)/)).toBeTruthy();
    });
});
