import React from 'react';
import { render, waitFor, act } from '@testing-library/react-native';
import TabTwoScreen from '@/app/(business)/business_home';

import getCurrentBusiness from '@/helpers/business-home-helper'

jest.mock('@/config/firebase', () => ({
    db: {},
}));

// jest.mock('@/helpers/business-home-helper', () => {
//     getCurrentBusiness: jest.fn();
// });

jest.mock('@/helpers/business-home-helper', () => () => new Promise ((resolve,reject) => {
    resolve({
        promotion: "20% off on Tuesdays!",
        promotionExists: false,
        promotionEndDate: new Date(),
    })
    reject()
}));

describe('BusinessHome', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });
    
    it('Renders page correctly', async () => {
        const { getByText } = render(<TabTwoScreen />);
        await waitFor(() => {
            expect(getByText('Home')).toBeTruthy();
            expect(getByText('Preview & Edit Details')).toBeTruthy();
            expect(getByText('Promotions')).toBeTruthy();
            expect(getByText('Has Promotion')).toBeTruthy();
            expect(getByText('No')).toBeTruthy();
            expect(getByText('Apply')).toBeTruthy();
            expect(getByText('Reset')).toBeTruthy();
        });
    });
});
