import { useAppTheme } from '../../context/ThemeContext';
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Share } from '../../theme/native';
import Icon from '../../theme/Icon';
import { useContentInsets } from '../../hooks/useContentInsets';
import { WebView } from '../../theme/WebView';

export const MarketDetailScreen = ({ route, navigation }) => {
  const insets = useContentInsets();
  const { mode: colorMode } = useAppTheme();
  const { symbol, pair, price, change, bid, ask, updatedAt } = route.params || {};
  
  const [marketData, setMarketData] = useState(
    Number.isFinite(Number(price))
      ? {
          lastPrice: Number(price),
          priceChangePercent: Number(change || 0),
          bidPrice: Number(bid || 0),
          askPrice: Number(ask || 0),
          closeTime: Number(updatedAt || 0),
        }
      : null
  );
  const [tf, setTf] = useState('15'); 
  const [isChartLoading, setIsChartLoading] = useState(true);
  const [tickerLoading, setTickerLoading] = useState(true);
  const [tickerError, setTickerError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    setTickerLoading(true);
    setTickerError('');

    fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol || 'BTCUSDT'}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Market provider returned ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const requiredNumbers = [data.lastPrice, data.priceChangePercent, data.bidPrice, data.askPrice, data.closeTime]
          .map(Number);
        if (!requiredNumbers.every(Number.isFinite) || requiredNumbers[0] <= 0) {
          throw new Error('Market provider returned incomplete data');
        }
        setMarketData(data);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setTickerError('Live quote unavailable. Showing the last received value.');
        }
      })
      .finally(() => {
        clearTimeout(timeout);
        setTickerLoading(false);
      });

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [retryKey, symbol]);

  const timeframes = [
    { label: '15m', value: '15' },
    { label: '1H', value: '60' },
    { label: '4H', value: '240' },
    { label: '1D', value: 'D' },
    { label: '1W', value: 'W' },
  ];

  const currentPrice = Number(marketData?.lastPrice);
  const formattedPrice = Number.isFinite(currentPrice)
    ? currentPrice < 10
      ? currentPrice.toFixed(4)
      : currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '—';
  const changeNumber = Number(marketData?.priceChangePercent);
  const currentChange = Number.isFinite(changeNumber) ? changeNumber.toFixed(2) : '—';
  const movement = changeNumber > 0 ? 'up' : changeNumber < 0 ? 'down' : 'flat';
  const color = movement === 'up' ? '#00C853' : movement === 'down' ? '#FF4444' : '#87939D';
  const closeTime = Number(marketData?.closeTime);
  const isStale = !Number.isFinite(closeTime) || Math.abs(Date.now() - closeTime) > 5 * 60 * 1000 || Boolean(tickerError);

  const formatQuote = useCallback((value, decimals = 2) => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0
      ? number.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: 4 })
      : '—';
  }, []);

  const handleShare = async () => {
    await Share.share({
      message: `${pair || 'BTC/USDT'}: ${formattedPrice} (${currentChange === '—' ? 'change unavailable' : `${movement === 'up' ? '+' : ''}${currentChange}% / 24h`}) — KTS Markets`,
    });
  };

  const openMainTab = (tabName) => navigation.getParent()?.navigate(tabName);

  const tradingViewHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=no">
      <style>
        body,html{margin:0;padding:0;height:100%;background-color:${colorMode === 'light' ? '#F7F8FA' : '#0B0E11'};}
        .tradingview-widget-container{height:100%;width:100%;}
      </style>
    </head>
    <body>
      <div class="tradingview-widget-container">
        <div id="tradingview_chart" style="height:100%;width:100%"></div>
        <script type="text/javascript" src="https://s3.tradingview.com/tv.js"></script>
        <script type="text/javascript">
          new TradingView.widget({
            "autosize": true,
            "symbol": "BINANCE:${symbol || 'BTCUSDT'}",
            "interval": "${tf}",
            "timezone": "Etc/UTC",
            "theme": "${colorMode}",
            "style": "1",
            "locale": "en",
            "enable_publishing": false,
            "backgroundColor": "${colorMode === 'light' ? '#FFFFFF' : '#0B0D10'}",
            "gridColor": "${colorMode === 'light' ? '#EDF0F3' : '#161A1F'}",
            "hide_top_toolbar": true,
            "hide_legend": true,
            "save_image": false,
            "container_id": "tradingview_chart"
          });
        </script>
      </div>
    </body>
    </html>
  `;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
            <Icon name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <Icon name="menu-swap" size={22} color="#FFF" style={{ marginLeft: 15 }} />
          <Text style={styles.headerTitle}>{pair || 'BTC/USDT'}</Text>
          <View style={styles.tagBadge}><Text style={styles.tagText}>SPOT</Text></View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconBtn} onPress={handleShare} accessibilityLabel="Share market quote">
            <Icon name="share-variant-outline" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.feedStatus, isStale && styles.feedStatusStale]}>
        <View style={[styles.feedDot, isStale && styles.feedDotStale]} />
        <Text style={[styles.feedStatusText, isStale && styles.feedStatusTextStale]}>
          {tickerLoading
            ? 'Refreshing live quote…'
            : isStale
              ? tickerError || 'Quote may be stale'
              : `Live · updated ${new Date(closeTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
        </Text>
        {!tickerLoading && tickerError ? (
          <TouchableOpacity onPress={() => setRetryKey((value) => value + 1)}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Ticker Stats Section */}
      <View style={styles.statsContainer}>
        <View style={styles.priceLeft}>
          <Text style={[styles.mainPrice, { color }]}>{formattedPrice}</Text>
          <View style={styles.fiatRow}>
            <Text style={styles.fiatPrice}>USDT {formattedPrice}</Text>
            <Text style={[styles.changePercent, { color }]}>
              {currentChange === '—' ? '—' : `${movement === 'up' ? '+' : ''}${currentChange}%`}
            </Text>
          </View>
        </View>
        
        <View style={styles.statsRight}>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Best Bid</Text>
            <Text style={styles.statValue}>{formatQuote(marketData?.bidPrice, currentPrice < 10 ? 4 : 2)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Best Ask</Text>
            <Text style={styles.statValue}>{formatQuote(marketData?.askPrice, currentPrice < 10 ? 4 : 2)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>24h High / Low</Text>
            <Text style={styles.statValue}>{formatQuote(marketData?.highPrice)} / {formatQuote(marketData?.lowPrice)}</Text>
          </View>
        </View>
      </View>

      {/* Timeframes */}
      <View style={styles.timeframeRow}>
        {timeframes.map((t) => (
          <TouchableOpacity 
            key={t.value} 
            style={[styles.tfBtn, tf === t.value && styles.tfBtnActive]} 
            onPress={() => { setIsChartLoading(true); setTf(t.value); }}
          >
            <Text style={[styles.tfText, tf === t.value && styles.tfTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
        <View style={{ flex: 1 }} />
      </View>

      {/* Chart Section */}
      <View style={styles.chartWrapper}>
        {isChartLoading && (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color="#D8B459" />
          </View>
        )}
        <WebView 
          key={colorMode + tf} // Force remount on TF change to update HTML
          source={{ html: tradingViewHtml }} 
          style={styles.webView}
          scrollEnabled={false}
          bounces={false}
          onLoadEnd={() => setIsChartLoading(false)}
          onError={() => setIsChartLoading(false)}
        />
      </View>

      {/* Bottom Features (Optional for Signals App) */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 105 }]}>
        <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
           <Icon name="share-variant-outline" size={20} color="#D8B459" />
           <Text style={styles.actionText}>Share Quote</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => openMainTab('Bots')}>
           <Icon name="robot-outline" size={20} color="#00C853" />
           <Text style={styles.actionText}>Bot</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => openMainTab('Markets')}>
           <Icon name="chart-line" size={20} color="#FFF" />
           <Text style={styles.actionText}>Signals</Text>
        </TouchableOpacity>
      </View>

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0D10' },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    height: 50,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { padding: 8 },
  headerTitle: {
    marginLeft: 10,
    fontSize: 16,
    fontWeight: '600',
    color: '#F0F2F4',
    letterSpacing: 0,
  },
  tagBadge: {
    backgroundColor: '#283038',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  tagText: { color: '#A0A0A0', fontSize: 10, fontWeight: '600' },
  feedStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 7,
    backgroundColor: '#14251F',
  },
  feedStatusStale: { backgroundColor: 'rgba(255,167,38,0.12)' },
  feedDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#00C853' },
  feedDotStale: { backgroundColor: '#FFA726' },
  feedStatusText: { color: '#69F0AE', fontSize: 11, flex: 1 },
  feedStatusTextStale: { color: '#FFCC80' },
  retryText: { color: '#D8B459', fontSize: 11, fontWeight: '600' },

  // Ticker Stats
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  priceLeft: { justifyContent: 'center' },
  mainPrice: { fontSize: 32, fontWeight: '500' },
  fiatRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 8 },
  fiatPrice: { fontSize: 13, color: '#888', fontWeight: '500' },
  changePercent: { fontSize: 13, fontWeight: '700' },

  statsRight: { justifyContent: 'space-between', paddingVertical: 4 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 15, marginBottom: 4 },
  statLabel: { fontSize: 11, color: '#888', fontWeight: '500' },
  statValue: { fontSize: 11, color: '#FFF', fontWeight: '600' },

  // Timeframes
  timeframeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingHorizontal: 10,
    borderColor: '#283038',
    height: 44,
  },
  tfBtn: {
    paddingHorizontal: 12,
    height: '100%',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tfBtnActive: { borderBottomColor: '#D8B459' },
  tfText: { color: '#888', fontSize: 12, fontWeight: '500' },
  tfTextActive: { color: '#FFF' },
  tfBtnIcon: { paddingHorizontal: 10, height: '100%', justifyContent: 'center' },

  // Chart
  chartWrapper: { flex: 1, backgroundColor: '#0B0D10', position: 'relative' },
  webView: { flex: 1, backgroundColor: '#0B0D10' },
  loader: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0B0D10',
    zIndex: 10,
  },

  // Footer
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 15,
    borderTopWidth: 1,
    backgroundColor: '#0B0D10',
    borderColor: '#283038',
  },
  actionBtn: { alignItems: 'center', gap: 6 },
  actionText: { color: '#A0A0A0', fontSize: 11, fontWeight: '600' },
});
