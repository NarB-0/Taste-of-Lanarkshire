import React from 'react';
import { render, waitFor, fireEvent, act, userEvent } from '@testing-library/react-native';
import BusinessProfileScreen from '@/app/(business)/profile/my_business';
import { getDocs, getDoc, updateDoc } from 'firebase/firestore';
import { Alert } from 'react-native';
import { useForm, Controller } from 'react-hook-form';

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

  let alertSpy;

  beforeEach(() => {
    alertSpy = jest.spyOn(Alert, 'alert');
  });

  afterEach(() => {
    alertSpy.mockClear();
  });

  it('Displays correct displayName', async () => {
    const { findByDisplayValue } = render(<BusinessProfileScreen/>);

    expect(await findByDisplayValue('shoulddisplay')).toBeTruthy();
  });

  it('Displays correct email', async () => {
    const { findByDisplayValue } = render(<BusinessProfileScreen/>);

    expect(await findByDisplayValue('shoulddisplay@gmail.com')).toBeTruthy();
  })

  it('Reverts updated fields, displays alert when cancel is pressed', async () => {    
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
  });

  it('Displays dialog when save changes pressed', async () => {
    const { findByText, findByDisplayValue } = render(<BusinessProfileScreen/>);
    const nameInput = await findByDisplayValue("shoulddisplay");
    const emailInput = await findByDisplayValue("shoulddisplay@gmail.com");

    const button = await findByText("Save Changes");

    fireEvent.press(button);

    //wait for update because handleSubmit blocks alert popup if called before fields render fully
    await waitFor(() => {
      expect(alertSpy).not.toHaveBeenCalled();
    })

    expect(alertSpy).toHaveBeenCalledWith(
      'Are You Sure?',
      'Your profile information will be updated',
      expect.anything(),
    );
  });
})
