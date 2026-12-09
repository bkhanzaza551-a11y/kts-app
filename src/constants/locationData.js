export const COUNTRY_DATA = {
  Pakistan: { code: '+92', flag: '🇵🇰', cities: ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala', 'Hyderabad'] },
  'United Arab Emirates': { code: '+971', flag: '🇦🇪', cities: ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Fujairah', 'Ras Al Khaimah', 'Umm Al Quwain', 'Al Ain'] },
  'Saudi Arabia': { code: '+966', flag: '🇸🇦', cities: ['Riyadh', 'Jeddah', 'Mecca', 'Medina', 'Dammam', 'Khobar', 'Tabuk', 'Abha', 'Taif'] },
  'United States': { code: '+1', flag: '🇺🇸', cities: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose'] },
  'United Kingdom': { code: '+44', flag: '🇬🇧', cities: ['London', 'Manchester', 'Birmingham', 'Liverpool', 'Leeds', 'Glasgow', 'Edinburgh', 'Bristol'] },
  India: { code: '+91', flag: '🇮🇳', cities: ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad'] },
  Canada: { code: '+1', flag: '🇨🇦', cities: ['Toronto', 'Vancouver', 'Montreal', 'Calgary', 'Edmonton', 'Ottawa', 'Winnipeg'] },
  Australia: { code: '+61', flag: '🇦🇺', cities: ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide', 'Gold Coast', 'Canberra'] },
  Germany: { code: '+49', flag: '🇩🇪', cities: ['Berlin', 'Hamburg', 'Munich', 'Cologne', 'Frankfurt', 'Stuttgart', 'Düsseldorf'] },
  France: { code: '+33', flag: '🇫🇷', cities: ['Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice', 'Nantes', 'Bordeaux'] },
  Turkey: { code: '+90', flag: '🇹🇷', cities: ['Istanbul', 'Ankara', 'Izmir', 'Bursa', 'Antalya', 'Adana', 'Konya'] },
  Malaysia: { code: '+60', flag: '🇲🇾', cities: ['Kuala Lumpur', 'George Town', 'Johor Bahru', 'Ipoh', 'Shah Alam', 'Kota Kinabalu', 'Kuching'] },
  Singapore: { code: '+65', flag: '🇸🇬', cities: ['Singapore'] },
  Qatar: { code: '+974', flag: '🇶🇦', cities: ['Doha', 'Al Rayyan', 'Al Wakrah', 'Umm Salal', 'Al Khor'] },
  Oman: { code: '+968', flag: '🇴🇲', cities: ['Muscat', 'Salalah', 'Sohar', 'Nizwa', 'Sur'] },
  Bahrain: { code: '+973', flag: '🇧🇭', cities: ['Manama', 'Riffa', 'Muharraq', 'Hamad Town', 'Isa Town'] },
  Kuwait: { code: '+965', flag: '🇰🇼', cities: ['Kuwait City', 'Al Ahmadi', 'Hawalli', 'Salmiya', 'Jahra'] },
  Bangladesh: { code: '+880', flag: '🇧🇩', cities: ['Dhaka', 'Chattogram', 'Khulna', 'Rajshahi', 'Sylhet', 'Barishal'] },
  'Sri Lanka': { code: '+94', flag: '🇱🇰', cities: ['Colombo', 'Kandy', 'Galle', 'Jaffna', 'Negombo', 'Anuradhapura'] },
  'South Africa': { code: '+27', flag: '🇿🇦', cities: ['Johannesburg', 'Cape Town', 'Durban', 'Pretoria', 'Gqeberha', 'Bloemfontein'] },
  Nigeria: { code: '+234', flag: '🇳🇬', cities: ['Lagos', 'Abuja', 'Kano', 'Ibadan', 'Port Harcourt', 'Benin City'] },
  Kenya: { code: '+254', flag: '🇰🇪', cities: ['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Eldoret', 'Thika'] },
  Egypt: { code: '+20', flag: '🇪🇬', cities: ['Cairo', 'Alexandria', 'Giza', 'Sharm El Sheikh', 'Luxor', 'Mansoura'] },
};

export const COUNTRIES = Object.keys(COUNTRY_DATA);

export const getCitiesForCountry = (country) => COUNTRY_DATA[country]?.cities || [];

export const getCountryDialCode = (country) => COUNTRY_DATA[country]?.code || '';

export const stripCountryDialCode = (value, country) => {
  const dialCode = getCountryDialCode(country);
  const normalized = String(value || '').trim();
  const withoutCode = dialCode && normalized.startsWith(dialCode)
    ? normalized.slice(dialCode.length)
    : normalized;
  return withoutCode.replace(/[^0-9]/g, '');
};

export const formatInternationalPhone = (country, localNumber) => {
  const dialCode = getCountryDialCode(country);
  const digits = String(localNumber || '').replace(/[^0-9]/g, '');
  return dialCode && digits ? `${dialCode} ${digits}` : '';
};

export const isCityValidForCountry = (country, city) => (
  getCitiesForCountry(country).includes(String(city || '').trim())
);
