import { normalizeMarketSymbol, resolveTradingViewSymbol } from '../src/utils/tradingViewSymbol';

describe('TradingView symbol resolver', () => {
  test.each([
    ['EUR/USD', 'OANDA:EURUSD'],
    ['xau-usd', 'OANDA:XAUUSD'],
    ['gold', 'OANDA:XAUUSD'],
    ['BTCUSDT', 'BINANCE:BTCUSDT'],
    ['eth', 'BINANCE:ETHUSDT'],
    ['US30', 'CAPITALCOM:US30'],
    ['WTI/USD', 'TVC:USOIL'],
  ])('maps %s to %s', (input, expected) => {
    expect(resolveTradingViewSymbol(input)).toBe(expected);
  });

  test.each(['QAUSD', 'TESTUSD', 'NOTREAL', '', null])('rejects unsupported symbol %s', (input) => {
    expect(resolveTradingViewSymbol(input)).toBeNull();
  });

  test('normalizes separators and case', () => {
    expect(normalizeMarketSymbol(' eur/usd ')).toBe('EURUSD');
  });
});
