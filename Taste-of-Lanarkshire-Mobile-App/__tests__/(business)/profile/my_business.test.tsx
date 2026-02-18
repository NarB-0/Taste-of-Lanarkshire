import React from 'react';
import { render, waitFor, fireEvent, act, userEvent } from '@testing-library/react-native';
import BusinessProfileScreen from '@/app/(business)/profile/my_business';
import { getDocs, getDoc, updateDoc } from 'firebase/firestore';
import { Alert } from 'react-native';

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn(),
  getDoc: jest.fn(),
  doc: jest.fn(),
  query: jest.fn((collectionRef, ...queries) => ({ collectionRef, queries })),
  where: jest.fn((field, operator, value) => ({ field, operator, value })),
  updateDoc: jest.fn(),
}));

jest.mock('@/config/firebase', () => ({
  db: {},
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { },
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

    it('Reverts updated fields, displays alert when cancel is pressed', async () => {
      const alertSpy = jest.spyOn(Alert, 'alert');
      
      const { findByText, findByDisplayValue, queryByDisplayValue } = render(<BusinessProfileScreen/>);
      const nameInput = await findByDisplayValue("shoulddisplay");
      const emailInput = await findByDisplayValue("shoulddisplay@gmail.com");
      const button = await findByText("Cancel");

      fireEvent.changeText(nameInput, 'changed')
      fireEvent.changeText(emailInput, 'changed')

      expect(queryByDisplayValue('shoulddisplay')).toBeNull();
      expect(queryByDisplayValue('shoulddisplay@gmail.com')).toBeNull();

      fireEvent.press(button);

      expect(alertSpy).toHaveBeenCalledWith('Fields Reset');
      expect(await findByDisplayValue('shoulddisplay')).toBeTruthy();
      expect(await findByDisplayValue('shoulddisplay@gmail.com')).toBeTruthy();
    })
})
