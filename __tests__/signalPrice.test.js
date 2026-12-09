import { formatSignalPrice } from '../src/utils/signalPrice';

describe('signal execution price display', () => {
  it('keeps forex entry precision and does not add an account currency symbol', () => {
    expect(formatSignalPrice('1.12345', 'EURUSD')).toBe('1.12345');
    expect(formatSignalPrice('1.12000', 'EUR/USD')).toBe('1.12000');
    expect(formatSignalPrice('156.12300', 'USDJPY')).toBe('156.123');
  });

  it('formats metal levels and missing data without misleading prices', () => {
    expect(formatSignalPrice('3000.00000', 'XAUUSD')).toBe('3,000.00');
    expect(formatSignalPrice(null, 'XAUUSD')).toBe('—');
    expect(formatSignalPrice('invalid', 'EURUSD')).toBe('—');
  });
});
