import React from 'react';
import { render, waitFor, fireEvent, act } from '@testing-library/react-native';
import BusinessProfileScreen from '@/app/(business)/profile/my_business';
import { getDocs, getDoc } from 'firebase/firestore';

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn(),
  getDoc: jest.fn(),
  doc: jest.fn(),
  query: jest.fn((collectionRef, ...queries) => ({ collectionRef, queries })),
  where: jest.fn((field, operator, value) => ({ field, operator, value })),
}));

jest.mock('@/config/firebase', () => ({
  db: {},
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { uid: '123' },
  }),
}));

describe('Business Profile', () => {
  
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        email: 'shoulddisplay@gmail.com',
        displayName: 'shoulddisplay',
        profileImage: '',
      }),
    });

    it('Displays correct displayName', async () => {
      const { findByDisplayValue } = render(<BusinessProfileScreen/>);

      expect(await findByDisplayValue('shoulddisplay')).toBeTruthy();
    })

    it('Displays correct email', async () => {
      const { findByDisplayValue } = render(<BusinessProfileScreen/>);

      expect(await findByDisplayValue('shoulddisplay@gmail.com')).toBeTruthy();
    })
})
