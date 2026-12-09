// A signal level is a market quote, so account currency selection must not
// convert it or hide the precision needed to place a trade.
export const formatSignalPrice = (value, symbol = '') => {
  if (value === null || value === undefined || value === '') return '—';
  const price = Number(value);
  if (!Number.isFinite(price)) return '—';

  const pair = String(symbol).toUpperCase().replace('/', '');
  const isForex = /^[A-Z]{6}$/.test(pair) && !/^(XAU|XAG|XPT|XPD)/.test(pair);
  const decimals = isForex ? (pair.endsWith('JPY') ? 3 : 5) : 2;
  return price.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: isForex ? decimals : 5,
  });
};
