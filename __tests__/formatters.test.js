import { formatPrice, formatPips, formatCurrency, formatWinRate } from '../src/utils/formatters';

describe('Trading and Currency Formatters', () => {
  describe('formatPrice', () => {
    it('returns double dash for null or undefined price', () => {
      expect(formatPrice(null)).toBe('--');
      expect(formatPrice(undefined)).toBe('--');
    });

    it('formats standard forex pairs to 5 decimal places', () => {
      expect(formatPrice(1.08523, 'EURUSD')).toBe('1.08523');
      expect(formatPrice(1.25, 'GBPUSD')).toBe('1.25000');
    });

    it('formats JPY pairs to 2 decimal places', () => {
      expect(formatPrice(155.432, 'USDJPY')).toBe('155.43');
    });

    it('formats large numbers (gold/indices) to 2 decimal places', () => {
      expect(formatPrice(2350.567, 'XAUUSD')).toBe('2350.57');
    });
  });

  describe('formatPips', () => {
    it('formats positive pips with plus sign', () => {
      expect(formatPips(45.5)).toBe('+45.5 pips');
    });

    it('formats negative pips without extra plus', () => {
      expect(formatPips(-20)).toBe('-20.0 pips');
    });

    it('handles null values gracefully', () => {
      expect(formatPips(null)).toBe('--');
    });
  });

  describe('formatWinRate', () => {
    it('calculates win percentage correctly', () => {
      expect(formatWinRate(8, 10)).toBe('80.0%');
      expect(formatWinRate(1, 3)).toBe('33.3%');
    });

    it('returns 0% when total is zero or null', () => {
      expect(formatWinRate(0, 0)).toBe('0%');
      expect(formatWinRate(5, 0)).toBe('0%');
    });
  });
});
