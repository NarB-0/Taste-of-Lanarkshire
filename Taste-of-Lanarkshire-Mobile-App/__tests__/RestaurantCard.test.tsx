import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import RestaurantCard from '../components/RestaurantCard';

describe('RestaurantCard', () => {
	it('renders name and cuisine tags and calls onTagPress when a tag is pressed', () => {
		const restaurant = { id: '1', name: 'Station Kitchen', cuisine: 'Chinese, Noodles', image: '' };
		const onTagPress = jest.fn();

		const { getByText } = render(<RestaurantCard restaurant={restaurant} onTagPress={onTagPress} />);

		// name and tags should render
		expect(getByText('Station Kitchen')).toBeTruthy();
		expect(getByText('Chinese')).toBeTruthy();
		expect(getByText('Noodles')).toBeTruthy();

		// pressing a tag should call handler
		fireEvent.press(getByText('Chinese'));
		expect(onTagPress).toHaveBeenCalledWith('Chinese');
	});
});