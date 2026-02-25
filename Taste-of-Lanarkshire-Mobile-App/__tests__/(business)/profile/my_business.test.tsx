import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import BusinessProfileScreen from '@/app/(business)/profile/my_business';
import { getDoc, updateDoc, documentId } from 'firebase/firestore';
import { Alert } from 'react-native';

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({ docs: [{ id: 'mockUID' }] }),
  getDoc: jest.fn(),
  doc: jest.fn(),
  query: jest.fn((collectionRef, ...queries) => ({ collectionRef, queries })),
  where: jest.fn((field, operator, value) => ({ field, operator, value })),
  updateDoc: jest.fn().mockResolvedValue(undefined),
  documentId: jest.fn(),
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

  const setup = async () => {
    const utils = render(<BusinessProfileScreen />);
    await utils.findByDisplayValue('shoulddisplay');
    return utils;
  };

  let alertSpy;

  beforeEach(() => {
    jest.clearAllMocks();

    alertSpy = jest.spyOn(Alert, 'alert');

    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        email: 'shoulddisplay@gmail.com',
        displayName: 'shoulddisplay',
        profileImage: '',
      }),
    });
  });
  

  it('Displays correct displayName', async () => {
    const { getByDisplayValue } = await setup();

    expect(getByDisplayValue('shoulddisplay')).toBeTruthy();
  });

  it('Displays correct email', async () => {
    const { getByDisplayValue } = await setup();

    expect(getByDisplayValue('shoulddisplay@gmail.com')).toBeTruthy();
  })

  it('Reverts updated fields, displays alert when cancel is pressed', async () => {    
    const { getByText, queryByDisplayValue, getByDisplayValue } = await setup();
    const nameInput = getByDisplayValue("shoulddisplay");
    const emailInput = getByDisplayValue("shoulddisplay@gmail.com");
    const button = getByText("Cancel");

    fireEvent.changeText(nameInput, 'changed')
    fireEvent.changeText(emailInput, 'changed')

    expect(queryByDisplayValue('shoulddisplay')).toBeNull();
    expect(queryByDisplayValue('shoulddisplay@gmail.com')).toBeNull();

    fireEvent.press(button);

    expect(alertSpy).toHaveBeenCalledWith('Fields Reset');
    expect(getByDisplayValue('shoulddisplay')).toBeTruthy();
    expect(getByDisplayValue('shoulddisplay@gmail.com')).toBeTruthy();
  });

  it('Displays dialog when save changes pressed', async () => {
    const { getByText } = await setup();

    const button = getByText("Save Changes");

    fireEvent.press(button);

    //wait for update because handleSubmit blocks alert popup if called before fields render fully
    await act(async () => {});

    expect(alertSpy).toHaveBeenCalledWith(
      'Are You Sure?',
      'Your profile information will be updated',
      expect.anything(),
    );
  });

  it('Displays error dialog if updated fields match original', async () => {
    const { getByText } = await setup();

    const button = getByText("Save Changes");

    fireEvent.press(button);

    //wait for update because handleSubmit blocks alert popup if called before fields render fully
    await act(async () => {});

    expect(alertSpy).toHaveBeenCalledWith(
      'Are You Sure?',
      'Your profile information will be updated',
      expect.anything(),
    );

    const proceedButton = alertSpy.mock.calls[0][2].find((button) => button.text == "Proceed");

    proceedButton.onPress();

    expect(alertSpy).toHaveBeenCalledWith(
      'New Info Matches Old',
      'Your Profile information has not been updated'
    );
  });

  it('Doesn\'t display error if updated fields don\'t match original', async () => {
    const { getByText, getByDisplayValue } = await setup();
    const nameInput = getByDisplayValue("shoulddisplay");
    
    fireEvent.changeText(nameInput, 'changed')

    const button = getByText("Save Changes");

    fireEvent.press(button);

    //wait for update because handleSubmit blocks alert popup if called before fields render fully
    await act(async () => {});

    expect(alertSpy).toHaveBeenCalledWith(
      'Are You Sure?',
      'Your profile information will be updated',
      expect.anything(),
    );

    const proceedButton = alertSpy.mock.calls[0][2].find((button) => button.text == "Proceed");

    proceedButton.onPress();

    expect(alertSpy).not.toHaveBeenCalledWith(
      'New Info Matches Old',
      'Your Profile information has not been updated'
    );
  });

  it('Calls updateDoc if fields changed and save pressed', async () => {
    const { getByText, getByDisplayValue } = await setup();
    const nameInput = getByDisplayValue("shoulddisplay");
    
    fireEvent.changeText(nameInput, 'changed')

    const button = getByText("Save Changes");
    fireEvent.press(button);

    //wait for update because handleSubmit blocks alert popup if called before fields render fully
    await act(async () => {});

    const proceedButton = alertSpy.mock.calls[0][2].find((button) => button.text == "Proceed");
    proceedButton.onPress();

    await act(async () => {});
    expect(updateDoc).toHaveBeenCalled();
  });
})
