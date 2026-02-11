import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import RestaurantCard from '../components/RestaurantCard';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

jest.mock('@/constants/styles', () => ({
	getStyle: jest.fn(() => ({
		container: { flex: 1 },
		title: { color: '#000' },
		subtitle: { color: '#666' },
		text: { color: '#000' },
		input: { borderColor: '#DDD', backgroundColor: '#EEE' },
		alternate: { backgroundColor: '#FFF' },
	})),
}));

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


	// EXTENDED INFORMATION TEST SUITE
	// gives correct info and includes fallbacks if info is missing

	it('renders a category when provided', () => {
		const restaurant = { id: '1', name: 'Brew Lab', cuisine: 'Coffee', type: 'cafe', image: '' };
		const { getByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(getByText('Brew Lab')).toBeTruthy();
		expect(getByText('Cafe')).toBeTruthy();
	});

	it('does not render category when missing', () => {
		const restaurant = { id: '1', name: 'No Type Place', cuisine: 'Modern', image: '' };
		const { queryByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(queryByText('Restaurant')).toBeNull();
		expect(queryByText('Cafe')).toBeNull();
	});

	it('renders review fallback when there are no reviews', () => {
		const restaurant = { id: '1', name: 'Quiet Spot', cuisine: 'British', image: '' };
		const { getByText, queryByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(getByText('No Reviews Yet')).toBeTruthy();
		expect(queryByText(/\d\.\d/)).toBeNull();
	});

	it('omits distance and price when missing', () => {
		const restaurant = { id: '1', name: 'Hidden Gem', cuisine: 'Thai', image: '' };
		const { queryByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(queryByText(/miles away/i)).toBeNull();
		expect(queryByText('£')).toBeNull();
	});

	it('renders rating, distance, and price when provided', () => {
		const restaurant = {
			id: '1',
			name: 'Rating House',
			cuisine: 'Seafood',
			image: '',
			avgRating: 4.7,
			reviewCount: 12,
			distanceKm: 1.60934,
			priceRange: '£££',
		};
		const { getByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(getByText('4.7 (12)')).toBeTruthy();
		expect(getByText('1.0 miles away')).toBeTruthy();
		expect(getByText('£££')).toBeTruthy();
	});
});