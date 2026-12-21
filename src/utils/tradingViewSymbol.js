const FOREX_CURRENCIES = new Set([
  'USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'ZAR', 'TRY', 'MXN',
]);

const CRYPTO_ASSETS = new Set([
  'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'ADA', 'AVAX', 'LINK', 'DOT',
  'NEAR', 'MATIC', 'POL', 'PEPE', 'SUI', 'LTC', 'BCH', 'TRX', 'TON', 'PAXG',
]);

const SYMBOL_ALIASES = {
  GOLD: 'OANDA:XAUUSD',
  XAUUSD: 'OANDA:XAUUSD',
  SILVER: 'OANDA:XAGUSD',
  XAGUSD: 'OANDA:XAGUSD',
  OIL: 'TVC:USOIL',
  OILUSD: 'TVC:USOIL',
  WTI: 'TVC:USOIL',
  WTIUSD: 'TVC:USOIL',
  USOIL: 'TVC:USOIL',
  BRENT: 'TVC:UKOIL',
  BRENTUSD: 'TVC:UKOIL',
  UKOIL: 'TVC:UKOIL',
  US30: 'CAPITALCOM:US30',
  DJ30: 'CAPITALCOM:US30',
  DOW: 'CAPITALCOM:US30',
  NAS100: 'CAPITALCOM:US100',
  USTEC: 'CAPITALCOM:US100',
  NDX: 'NASDAQ:NDX',
  SPX500: 'CAPITALCOM:US500',
  US500: 'CAPITALCOM:US500',
  SP500: 'CAPITALCOM:US500',
  GER40: 'CAPITALCOM:DE40',
  DAX: 'XETR:DAX',
  DAX40: 'CAPITALCOM:DE40',
};

export const normalizeMarketSymbol = (symbol) => String(symbol || '')
  .trim()
  .toUpperCase()
  .replace(/[/\s_-]/g, '');

export const resolveTradingViewSymbol = (symbol) => {
  const clean = normalizeMarketSymbol(symbol);
  if (!clean) {
    return null;
  }

  if (SYMBOL_ALIASES[clean]) {
    return SYMBOL_ALIASES[clean];
  }

  if (clean.endsWith('USDT')) {
    const base = clean.slice(0, -4);
    return CRYPTO_ASSETS.has(base) ? `BINANCE:${clean}` : null;
  }

  if (CRYPTO_ASSETS.has(clean)) {
    return `BINANCE:${clean}USDT`;
  }

  if (/^[A-Z]{6}$/.test(clean)) {
    const base = clean.slice(0, 3);
    const quote = clean.slice(3);
    if (FOREX_CURRENCIES.has(base) && FOREX_CURRENCIES.has(quote) && base !== quote) {
      return `OANDA:${clean}`;
    }
  }

  return null;
};
