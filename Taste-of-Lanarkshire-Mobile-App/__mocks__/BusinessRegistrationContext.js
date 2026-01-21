module.exports = {
  useBusinessRegistration: () => ({
    data: {
      businessName: '',
      category: '',
      cuisine: [],
      description: '',
      address: '',
      postcode: '',
      phone: '',
      website: '',
      lat: 0,
      lng: 0,
      openingHours: {},
      priceRange: '',
      logo: null,
      coverImage: null,
    },
    updateData: jest.fn(),
    clearData: jest.fn(),
    submitBusiness: jest.fn(),
  }),
};