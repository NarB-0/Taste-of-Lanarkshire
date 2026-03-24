import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import TabTwoScreen from '@/app/(business)/business_home';

jest.mock('@/config/firebase', () => ({
    db: {},
    auth : {currentUser:{}},
}));

jest.mock('firebase/firestore', () => {
  let listener: any = null;

  return {
    collection: jest.fn(() => ({})),
    query: jest.fn(() => ({})),
    where: jest.fn(() => ({})),
    doc: jest.fn(() => ({})),

    getDocs: jest.fn(() => ({
      docs: [{ id: 'biz1' }],
    })),

    updateDoc: jest.fn(),
    increment: jest.fn((n) => n),
    serverTimestamp: jest.fn(() => 'timestamp'),

    onSnapshot: jest.fn((_, callback) => {
      listener = callback;

      setTimeout(() => {
        callback({
          empty: false,
          docs: [
            {
              id: 'biz1',
              data: () => ({
                analytics: {
                  views: 1190,
                  favourites: 221,
                },
              }),
            },
          ],
        });
      }, 0);

      return jest.fn();
    }),
  };
});
// jest.mock('@/helpers/business-home-helper', () => {
//     getCurrentBusiness: jest.fn();
// });

jest.mock('react-native-safe-area-context', () => {
  return {
    SafeAreaProvider: ({ children }) => children,
    useSafeAreaInsets: () => ({
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
    }),
  };
});

jest.mock('@/helpers/business-home-helper', () => () => new Promise ((resolve,reject) => {
    resolve({
        analytics: {
            views: 1190,
            favourites: 221,
        },
        promotion: "",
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
        const { getByText, queryByText } = render(<TabTwoScreen />);
        await waitFor(() => {
            expect(getByText('Dashboard')).toBeTruthy();
            expect(getByText('Profile Views')).toBeTruthy();
            expect(getByText('Favourites')).toBeTruthy();
            expect(getByText('Preview & Edit Details')).toBeTruthy();
            expect(getByText('Promotions')).toBeTruthy();
            expect(getByText('Has Active Promotion')).toBeTruthy();
            expect(getByText('No')).toBeTruthy();
            expect(getByText('Apply')).toBeTruthy();
            
            expect(queryByText('End Date')).toBeNull();
        });
    });
       
    it('Displays promotion toggle correctly', async () => {
        const { getByText, getByTestId, queryByText } = render(<TabTwoScreen />);
        
        await waitFor(() => {
            expect(queryByText('End Date')).toBeNull();
        });
        // Toggle promotion on
        fireEvent.press(getByTestId('promotion-toggle'));
        await waitFor(() => {
            expect(getByText('End Date')).toBeTruthy();
        });
        // Toggle promotion off
        fireEvent.press(getByTestId('promotion-toggle'));
        await waitFor(() => {
            expect(queryByText('End Date')).toBeNull();
        });
    });
    
    it('Displays editable business card correctly', async () => {
        const { getByText, getByTestId } = render(<TabTwoScreen />);
        
        fireEvent.press(getByTestId('preview-button'));
        await waitFor(() => {
            expect(getByText('Name & Type')).toBeTruthy();
            expect(getByText('Cuisines')).toBeTruthy();
            expect(getByText('Opening Hours')).toBeTruthy();
        });
    });
    
    it('Displays analytics correctly', async () => {
        const { getByText, queryByText } = render(<TabTwoScreen />);
        await waitFor(() => {
            expect(getByText('1190')).toBeTruthy();
            expect(getByText('221')).toBeTruthy();
        });
    });
});
