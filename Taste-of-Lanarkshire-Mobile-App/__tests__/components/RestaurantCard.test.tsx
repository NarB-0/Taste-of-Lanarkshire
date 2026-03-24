import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import RestaurantCard from '@/components/RestaurantCard';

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


	it('omits distance and price when missing', () => {
		const restaurant = { id: '1', name: 'Hidden Gem', cuisine: 'Thai', image: '' };
		const { queryByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(queryByText(/miles away/i)).toBeNull();
		expect(queryByText('£')).toBeNull();
	});

	it('renders distance and price when provided', () => {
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
		const { getByText, queryByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(queryByText('4.7 (12)')).toBeNull();
		expect(queryByText('No Reviews Yet')).toBeNull();
		expect(getByText(/1\.0\s*miles away/i)).toBeTruthy();
		expect(getByText(/£££/)).toBeTruthy();
	});

	it('renders promotion text when promotion exists', () => {
		const restaurant = {
			id: '1',
			name: 'The Bakehouse',
			cuisine: 'Bakery',
			image: '',
			promotionExists: true,
			promotion: 'Buy 2 main courses for 50% off',
		};
		const { getByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(getByText('Buy 2 main courses for 50% off')).toBeTruthy();
	});

	it('does not render promotion text when promotion flag is false', () => {
		const restaurant = {
			id: '1',
			name: 'The Bakehouse',
			cuisine: 'Bakery',
			image: '',
			promotionExists: false,
			promotion: 'Buy 2 main courses for 50% off',
		};
		const { queryByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(queryByText('Buy 2 main courses for 50% off')).toBeNull();
	});

	it('renders promotion when promotionExists is not provided', () => {
		const restaurant = {
			id: '1',
			name: 'The Bakehouse',
			cuisine: 'Bakery',
			image: '',
			promotion: 'Weekend brunch deal',
		};
		const { getByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(getByText('Weekend brunch deal')).toBeTruthy();
	});

	it('does not render promotion when text is whitespace only', () => {
		const restaurant = {
			id: '1',
			name: 'The Bakehouse',
			cuisine: 'Bakery',
			image: '',
			promotionExists: true,
			promotion: '   ',
		};
		const { queryByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(queryByText('   ')).toBeNull();
	});

	it('renders trimmed promotion text with single-line ellipsis props', () => {
		const restaurant = {
			id: '1',
			name: 'The Bakehouse',
			cuisine: 'Bakery',
			image: '',
			promotionExists: true,
			promotion: '   Buy 2 main courses for 50% off   ',
		};
		const { getByText, queryByText } = render(<RestaurantCard restaurant={restaurant} />);
		const promoNode = getByText('Buy 2 main courses for 50% off');

		expect(queryByText('Buy 2 main courses for 50% off')).toBeTruthy();
		expect(promoNode.props.numberOfLines).toBe(1);
		expect(promoNode.props.ellipsizeMode).toBe('tail');
	});

	it('does not render promotion when promotion has expired', () => {
		const restaurant = {
			id: '1',
			name: 'The Bakehouse',
			cuisine: 'Bakery',
			image: '',
			promotionExists: true,
			promotion: 'Expired offer',
			promotionEndDate: new Date('2000-01-01T00:00:00Z'),
		};
		const { queryByText } = render(<RestaurantCard restaurant={restaurant} />);

		expect(queryByText('Expired offer')).toBeNull();
	});
});