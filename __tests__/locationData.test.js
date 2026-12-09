import {
  COUNTRIES,
  formatInternationalPhone,
  getCitiesForCountry,
  getCountryDialCode,
  isCityValidForCountry,
  stripCountryDialCode,
} from '../src/constants/locationData';

describe('profile country and city data', () => {
  it('provides real city choices and a dial code for every selectable country', () => {
    expect(COUNTRIES.length).toBeGreaterThan(20);

    COUNTRIES.forEach((country) => {
      const cities = getCitiesForCountry(country);
      expect(getCountryDialCode(country)).toMatch(/^\+\d+$/);
      expect(cities.length).toBeGreaterThan(0);
      expect(cities).not.toContain('Capital City');
      expect(cities).not.toContain('Other City');
    });
  });

  it('validates that a selected city belongs to the selected country', () => {
    expect(isCityValidForCountry('Pakistan', 'Karachi')).toBe(true);
    expect(isCityValidForCountry('Pakistan', 'Dubai')).toBe(false);
    expect(isCityValidForCountry('Germany', 'Berlin')).toBe(true);
  });

  it('formats and restores phone numbers using only the selected country code', () => {
    expect(formatInternationalPhone('Pakistan', '0300-123 4567')).toBe('+92 03001234567');
    expect(stripCountryDialCode('+92 03001234567', 'Pakistan')).toBe('03001234567');
    expect(stripCountryDialCode('+1 4165550123', 'Canada')).toBe('4165550123');
  });
});
