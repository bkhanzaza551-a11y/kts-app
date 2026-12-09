import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { storage } from '../utils/storage';

const CURRENCIES = {
  USD: { symbol: '$', name: 'US Dollar', code: 'USD' },
  USDT: { symbol: '₮', name: 'Tether', code: 'USDT' },
  PKR: { symbol: 'Rs', name: 'Pakistani Rupee', code: 'PKR' },
};

const RATES = {
  USD_USDT: 1.0,
  USD_PKR: 278.50,
  USDT_USD: 1.0,
  USDT_PKR: 278.50,
  PKR_USD: 0.00359,
  PKR_USDT: 0.00359,
};

const CurrencyContext = createContext();

export const CurrencyProvider = ({ children }) => {
  const [currency, setCurrency] = useState('USD');
  const [rates, setRates] = useState(RATES);
  const [rateStatus, setRateStatus] = useState('loading');
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState(null);

  const loadCurrency = useCallback(async () => {
    try {
      const saved = await storage.getCurrency();
      if (saved && CURRENCIES[saved]) {
        setCurrency(saved);
      }
    } catch (e) {
      console.warn('Failed to load currency:', e);
    }
  }, []);

  const applyUsdRates = useCallback((pkrRate, updatedAt) => {
    const pkr = Number(pkrRate);
    if (!Number.isFinite(pkr) || pkr <= 0) return false;
    setRates({
      USD_USDT: 1,
      USD_PKR: pkr,
      USDT_USD: 1,
      USDT_PKR: pkr,
      PKR_USD: 1 / pkr,
      PKR_USDT: 1 / pkr,
    });
    setRatesUpdatedAt(updatedAt || Date.now());
    return true;
  }, []);

  const loadRates = useCallback(async () => {
    let cached = null;
    try {
      cached = await storage.getFxRates();
      if (cached?.pkr && applyUsdRates(cached.pkr, cached.updatedAt)) {
        setRateStatus('cached');
      }

      const response = await fetch('https://open.er-api.com/v6/latest/USD');
      if (!response.ok) throw new Error(`FX provider returned ${response.status}`);
      const payload = await response.json();
      const pkr = Number(payload?.rates?.PKR);
      if (!applyUsdRates(pkr, Date.now())) throw new Error('FX provider returned invalid PKR rate');
      await storage.setFxRates({ pkr, updatedAt: Date.now() });
      setRateStatus('live');
    } catch (error) {
      setRateStatus(cached?.pkr ? 'cached' : 'fallback');
    }
  }, [applyUsdRates]);

  useEffect(() => {
    loadCurrency();
    loadRates();
  }, [loadCurrency, loadRates]);

  const switchCurrency = async (newCurrency) => {
    if (CURRENCIES[newCurrency]) {
      setCurrency(newCurrency);
      await storage.setCurrency(newCurrency);
    }
  };

  const convert = (amount, from = 'USD') => {
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount)) return null;
    if (from === currency) return numericAmount;
    const key = `${from}_${currency}`;
    if (rates[key]) {
      return numericAmount * rates[key];
    }
    return null;
  };

  const formatAmount = (amount, from = 'USD') => {
    if (amount == null) return '--';
    const converted = convert(amount, from);
    if (!Number.isFinite(converted)) return '--';
    const info = CURRENCIES[currency];
    return `${info.symbol} ${converted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getCurrencies = () => CURRENCIES;
  const getCurrentCurrency = () => CURRENCIES[currency];
  const getCurrentCurrencyCode = () => currency;

  return (
    <CurrencyContext.Provider value={{
      currency,
      switchCurrency,
      convert,
      formatAmount,
      getCurrencies,
      getCurrentCurrency,
      getCurrentCurrencyCode,
      rateStatus,
      ratesUpdatedAt,
      refreshRates: loadRates,
    }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
};
