import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import ProfileScreen from '@/app/(tabs)/profile/profile';
import { useAuth } from '@/contexts/AuthContext';

jest.mock('@/contexts/AuthContext');

describe('profileScreen Module', () => {
  it('renders profileScreen', async () => {
    const getUserData = jest.fn();
    
    (useAuth as jest.Mock).mockReturnValue({
        user: {uid: ""},
        role: 'customer',
        loading: false,
    });
    
    const { getByText, getByPlaceholderText } = render (<ProfileScreen/>)
    

    expect(getByText("Name")).toBeTruthy();
  });
});
