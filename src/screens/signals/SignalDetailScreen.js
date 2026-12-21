import { useAppTheme } from '../../context/ThemeContext';
import React, { useState, useEffect, useLayoutEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from '../../theme/native';
import { WebView } from '../../theme/WebView';
import Icon from '../../theme/Icon';
const COLORS = { white: '#F0F2F4', grey: '#87919A', gold: '#D8B459', green: '#36B889', red: '#E46B71' };
import { formatSignalPrice } from '../../utils/signalPrice';
import { useContentInsets } from '../../hooks/useContentInsets';
import { Skeleton } from '../../components/common/Skeleton';
import { RiskDisclaimer } from '../../components/common/RiskDisclaimer';
import client from '../../api/client';
import { resolveTradingViewSymbol } from '../../utils/tradingViewSymbol';

export const SignalDetailScreen = ({ route, navigation }) => {
  const { signalId } = route.params || {};
  const [signal, setSignal] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [chartError, setChartError] = useState(null);
  const [chartInterval, setChartInterval] = useState('15');
  const [chartRetry, setChartRetry] = useState(0);
  const [activeInfoTab, setActiveInfoTab] = useState('levels');
  const insets = useContentInsets();
  const { mode: colorMode } = useAppTheme();
  const tvSymbol = resolveTradingViewSymbol(signal?.symbol);

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  useFocusEffect(React.useCallback(() => {
    let isMounted = true;
    const fetchSignalDetail = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const response = await client.get(`/signals/${signalId}`, {
          params: retryCount ? { refresh: retryCount } : undefined,
        });
        if (isMounted) setSignal(response.data.data);
      } catch (e) {
        if (isMounted) {
          setSignal(null);
          setLoadError(e.response?.status === 404 ? 'This signal is no longer available.' : 'Could not load this signal. Check your connection and try again.');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    fetchSignalDetail();
    return () => { isMounted = false; };
  }, [signalId, retryCount]));

  useEffect(() => {
    setChartError(null);
    setChartLoading(Boolean(tvSymbol));
  }, [tvSymbol, chartInterval, chartRetry]);

  if (!isLoading && !signal) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.navbar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Icon name="arrow-left" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>
        <View style={{ padding: 24, alignItems: 'center' }}>
          <Text style={{ color: COLORS.white, textAlign: 'center', marginBottom: 16 }}>{loadError}</Text>
          <TouchableOpacity onPress={() => setRetryCount(count => count + 1)}>
            <Text style={{ color: COLORS.gold, fontWeight: '700' }}>Try again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isLoading || !signal) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.navbar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Icon name="arrow-left" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>
        <View style={{ padding: 16, gap: 16 }}>
          <Skeleton width="60%" height={24} borderRadius={8} />
          <Skeleton width="80%" height={32} borderRadius={8} />
          <Skeleton width="100%" height={320} borderRadius={16} />
          <Skeleton width="100%" height={150} borderRadius={16} />
        </View>
      </View>
    );
  }

  const isBuy = signal.direction?.toLowerCase() === 'buy';
  const isWin = signal.result?.toLowerCase() === 'win';
  const isLoss = signal.result?.toLowerCase() === 'loss';
  const isActive = signal.status?.toLowerCase() === 'active';
  const isClosed = signal.status?.toLowerCase() === 'closed';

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
        <div class="tradingview-widget-container__widget" style="height:100%;width:100%"></div>
        <script type="text/javascript">
          (function () {
            var ready = false;
            function notify(type, message) {
              if (type === 'chart-ready') ready = true;
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, message: message || '' }));
            }
            var root = document.querySelector('.tradingview-widget-container');
            var observer = new MutationObserver(function () {
              if (root.querySelector('iframe')) {
                observer.disconnect();
                notify('chart-ready');
              }
            });
            observer.observe(root, { childList: true, subtree: true });
            window.addEventListener('error', function () {
              notify('chart-error', 'The live chart provider could not be loaded.');
            });
            var script = document.createElement('script');
            script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
            script.async = true;
            script.text = JSON.stringify({
              "autosize": true,
              "symbol": "${tvSymbol || ''}",
              "interval": "${chartInterval}",
              "timezone": "Etc/UTC",
              "theme": "${colorMode}",
              "style": "1",
              "locale": "en",
              "enable_publishing": false,
              "backgroundColor": "${colorMode === 'light' ? '#FFFFFF' : '#12161A'}",
              "gridColor": "#1E2329",
              "hide_top_toolbar": true,
              "hide_legend": false,
              "save_image": false,
              "hide_volume": false,
              "support_host": "https://www.tradingview.com"
            });
            root.appendChild(script);
            setTimeout(function () {
              if (!ready) {
                notify('chart-error', 'The live chart timed out. Check your connection and try again.');
              }
            }, 15000);
          })();
        </script>
      </div>
    </body>
    </html>
  `;

  return (
    <View style={styles.container}>
      {/* Sleek Custom Navbar */}
      <View style={[styles.navbar, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={26} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Signal details</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 115 }]}
        showsVerticalScrollIndicator={false}
      >

        <View style={styles.heroSection}>
          <View style={styles.instrumentRow}>
            <View style={styles.instrumentIcon}><Icon name="chart-line" size={20} color={COLORS.gold} /></View>
            <View style={styles.instrumentCopy}>
              <Text style={styles.instrumentSymbol}>{signal.symbol}</Text>
              <Text style={styles.instrumentSubtitle}>Trading signal</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: isActive ? '#302B20' : '#242B30' }]}>
              <View style={[styles.heroStatusDot, { backgroundColor: isActive ? COLORS.gold : COLORS.grey }]} />
              <Text style={[styles.statusText, { color: isActive ? COLORS.gold : COLORS.grey }]}>{signal.status?.toUpperCase()}</Text>
            </View>
          </View>
          <View style={styles.heroPriceRow}>
            <View style={styles.heroPriceCopy}>
              <Text style={styles.entryCaption}>Entry price</Text>
              <Text style={styles.entryHeadline} numberOfLines={1} adjustsFontSizeToFit>{formatSignalPrice(signal.entry_price, signal.symbol)}</Text>
            </View>
            <View style={[styles.dirBadge, { backgroundColor: isBuy ? '#17312A' : '#332226' }]}>
              <Icon name={isBuy ? 'arrow-top-right' : 'arrow-bottom-right'} size={16} color={isBuy ? COLORS.green : COLORS.red} />
              <Text style={[styles.dirText, { color: isBuy ? COLORS.green : COLORS.red }]}>{signal.direction?.toUpperCase()}</Text>
            </View>
          </View>
          <View style={styles.heroTargets}>
            <View style={styles.heroTargetCol}>
              <Text style={styles.heroTargetLabel}>Take profit</Text>
              <Text style={[styles.heroTargetValue, { color: COLORS.green }]}>{formatSignalPrice(signal.take_profit, signal.symbol)}</Text>
            </View>
            <View style={styles.heroTargetDivider} />
            <View style={styles.heroTargetCol}>
              <Text style={styles.heroTargetLabel}>Stop loss</Text>
              <Text style={[styles.heroTargetValue, { color: COLORS.red }]}>{formatSignalPrice(signal.stop_loss, signal.symbol)}</Text>
            </View>
          </View>
          {((signal.result && signal.result !== 'pending') || signal.pips_result != null) ? (
            <View style={styles.heroResultRow}>
              <View style={styles.heroResultHeading}>
                <Icon name={isWin ? 'check-circle-outline' : isLoss ? 'close-circle-outline' : 'chart-line'} size={17} color={isWin ? COLORS.green : isLoss ? COLORS.red : COLORS.grey} />
                <Text style={styles.heroResultLabel}>Result</Text>
                {signal.result && signal.result !== 'pending' ? <Text style={[styles.heroResultOutcome, { color: isWin ? COLORS.green : isLoss ? COLORS.red : COLORS.grey }]}>{signal.result.toUpperCase()}</Text> : null}
              </View>
              {signal.pips_result != null ? <Text style={[styles.heroResultPips, { color: Number(signal.pips_result) > 0 ? COLORS.green : Number(signal.pips_result) < 0 ? COLORS.red : COLORS.white }]}>{Number(signal.pips_result) > 0 ? '+' : ''}{signal.pips_result} <Text style={styles.heroResultUnit}>pips</Text></Text> : null}
            </View>
          ) : null}
          <Text style={styles.titleText}>{signal.title || `${signal.direction?.toUpperCase()} ${signal.symbol}`}</Text>
          <View style={styles.heroMetaRow}>
            <Icon name="clock-outline" size={12} color={COLORS.grey} />
            <Text style={styles.timeText}>{signal.published_at ? new Date(signal.published_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' · Local time' : 'Recently published'}</Text>
            <Icon name="eye-outline" size={12} color={COLORS.grey} />
            <Text style={styles.viewText}>{signal.views_count || 0}</Text>
          </View>
        </View>

        {/* Dynamic TradingView Chart */}
        <View style={[styles.chartWrapper, !tvSymbol && styles.chartWrapperUnavailable]}>
          {tvSymbol ? (
            <>
              <View style={styles.chartTimeframes}>
                {[
                  ['15m', '15'],
                  ['1H', '60'],
                  ['4H', '240'],
                  ['1D', 'D'],
                ].map(([label, value]) => (
                  <TouchableOpacity
                    key={value}
                    style={[styles.chartTimeframeButton, chartInterval === value && styles.chartTimeframeButtonActive]}
                    onPress={() => setChartInterval(value)}
                  >
                    <Text style={[styles.chartTimeframeText, chartInterval === value && styles.chartTimeframeTextActive]}>{label}</Text>
                  </TouchableOpacity>
                ))}
                <View style={styles.chartProviderBadge}>
                  <Text style={styles.chartProviderText}>LIVE CHART</Text>
                </View>
              </View>
              <WebView
                key={`${colorMode}-${tvSymbol}-${chartInterval}-${chartRetry}`}
                source={{ html: tradingViewHtml }}
                style={styles.webView}
                originWhitelist={['*']}
                javaScriptEnabled
                domStorageEnabled
                thirdPartyCookiesEnabled
                scrollEnabled={false}
                bounces={false}
                onMessage={(event) => {
                  try {
                    const message = JSON.parse(event.nativeEvent.data);
                    if (message.type === 'chart-ready') {
                      setChartLoading(false);
                      setChartError(null);
                    } else if (message.type === 'chart-error') {
                      setChartLoading(false);
                      setChartError(message.message || 'Live chart unavailable.');
                    }
                  } catch (_) {
                    // Ignore messages not emitted by the chart bootstrap.
                  }
                }}
                onError={() => {
                  setChartLoading(false);
                  setChartError('Live chart unavailable. Check your connection and try again.');
                }}
                onHttpError={() => {
                  setChartLoading(false);
                  setChartError('The chart provider returned an error. Please try again.');
                }}
              />
              {chartLoading ? (
                <View style={styles.chartLoader}>
                  <ActivityIndicator size="large" color={COLORS.gold} />
                  <Text style={styles.chartLoadingText}>Loading {signal.symbol} candles…</Text>
                </View>
              ) : null}
              {chartError ? (
                <View style={styles.chartMessageOverlay}>
                  <Icon name="chart-line-variant" size={34} color={COLORS.gold} />
                  <Text style={styles.chartMessageTitle}>Live chart unavailable</Text>
                  <Text style={styles.chartMessageText}>{chartError}</Text>
                  <TouchableOpacity style={styles.chartRetryButton} onPress={() => setChartRetry(value => value + 1)}>
                    <Icon name="refresh" size={17} color="#0B0E11" />
                    <Text style={styles.chartRetryText}>Retry chart</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </>
          ) : (
            <View style={styles.unsupportedChart}>
              <Icon name="chart-box-outline" size={25} color={COLORS.grey} />
              <Text style={styles.chartMessageTitle}>No market chart for {signal.symbol}</Text>
              <Text style={styles.chartMessageText}>
                A live chart is not available for this symbol. The published trade levels are shown below.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.infoSheet}>
          <View style={styles.infoTabs}>
            {[['levels', 'Trade levels'], ['analysis', 'Analysis'], ['result', 'Result']].map(([key, label]) => (
              <TouchableOpacity key={key} style={styles.infoTab} onPress={() => setActiveInfoTab(key)}>
                <Text style={[styles.infoTabText, activeInfoTab === key && styles.infoTabTextActive]}>{label}</Text>
                {activeInfoTab === key ? <View style={styles.infoTabIndicator} /> : null}
              </TouchableOpacity>
            ))}
          </View>
          {activeInfoTab === 'levels' ? <View>
        {/* Premium Trade levels Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Trade levels</Text>

          <View style={styles.levelRow}>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(255, 215, 0, 0.1)' }]}>
              <Icon name="ray-start-arrow" size={22} color={COLORS.gold} />
            </View>
            <View style={styles.levelInfo}>
              <Text style={styles.levelLabel}>Entry Price</Text>
              <Text style={[styles.levelValue, { color: COLORS.white }]}>{formatSignalPrice(signal.entry_price, signal.symbol)}</Text>
            </View>
          </View>

          <View style={styles.levelDivider} />

          <View style={styles.levelRow}>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(0, 200, 83, 0.1)' }]}>
              <Icon name="flag-checkered" size={22} color={COLORS.green} />
            </View>
            <View style={styles.levelInfo}>
              <Text style={styles.levelLabel}>Take Profit</Text>
              <Text style={[styles.levelValue, { color: COLORS.green }]}>{formatSignalPrice(signal.take_profit, signal.symbol)}</Text>
            </View>
          </View>

          <View style={styles.levelDivider} />

          <View style={styles.levelRow}>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(255, 68, 68, 0.1)' }]}>
              <Icon name="shield-remove-outline" size={22} color={COLORS.red} />
            </View>
            <View style={styles.levelInfo}>
              <Text style={styles.levelLabel}>Stop Loss</Text>
              <Text style={[styles.levelValue, { color: COLORS.red }]}>{formatSignalPrice(signal.stop_loss, signal.symbol)}</Text>
            </View>
          </View>

          {/* If Closed Price exists */}
          {signal.close_price && (
            <>
              <View style={styles.levelDivider} />
              <View style={styles.levelRow}>
                <View style={[styles.iconBox, { backgroundColor: 'rgba(152,166,181,0.1)' }]}>
                  <Icon name="lock-check" size={22} color="#2196F3" />
                </View>
                <View style={styles.levelInfo}>
                  <Text style={styles.levelLabel}>Close Price</Text>
                  <Text style={[styles.levelValue, { color: '#98A6B5' }]}>{formatSignalPrice(signal.close_price, signal.symbol)}</Text>
                </View>
              </View>
            </>
          )}

        </View>

          </View> : null}
          {activeInfoTab === 'analysis' ? <View>
        {/* Signal analysis / Description (Highly Prominent) */}
        {signal.description ? (
          <View style={styles.descCard}>
            <View style={styles.descHeader}>
              <Icon name="text-box-search-outline" size={22} color={COLORS.gold} />
              <Text style={styles.descTitle}>Signal analysis</Text>
            </View>
            <Text style={styles.descText}>{signal.description}</Text>
          </View>
        ) : null}

            {!signal.description ? <Text style={styles.infoEmpty}>No analysis was published for this signal.</Text> : null}
          </View> : null}
          {activeInfoTab === 'result' ? <View>
        {/* Pips Result Card (If trade is closed or has result) */}
        {(signal.result && signal.result !== 'pending') || (signal.pips_result != null) ? (
          <View style={[styles.resultCard, { borderColor: isWin ? 'rgba(0,200,83,0.5)' : isLoss ? 'rgba(255,68,68,0.5)' : '#1E2329' }]}>
            <View style={styles.resultHeader}>
              <Icon name={isWin ? 'trophy' : isLoss ? 'alert-circle' : 'minus-circle'} size={28} color={isWin ? COLORS.green : isLoss ? COLORS.red : COLORS.grey} />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={styles.resultLabel}>Trade Result</Text>
                <Text style={[styles.resultValue, { color: isWin ? COLORS.green : isLoss ? COLORS.red : COLORS.white }]}>
                  {signal.result?.toUpperCase()}
                </Text>
              </View>
              {signal.pips_result != null && (
                <View style={styles.pipsBox}>
                  <Text style={[styles.pipsValue, { color: signal.pips_result > 0 ? COLORS.green : signal.pips_result < 0 ? COLORS.red : COLORS.white }]}>
                    {signal.pips_result > 0 ? '+' : ''}{signal.pips_result}
                  </Text>
                  <Text style={styles.pipsLabel}>PIPS</Text>
                </View>
              )}
            </View>
          </View>
        ) : null}

            {(!signal.result || signal.result === 'pending') && signal.pips_result == null ? <Text style={styles.infoEmpty}>The result will appear when this signal is closed.</Text> : null}
          </View> : null}
        </View>

        <RiskDisclaimer compact style={{ marginTop: 8, marginBottom: 20 }} />
      </ScrollView>
    </View>
  );
};

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E11' },

  navbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 16, backgroundColor: '#12161A', zIndex: 10 },
  backBtn: { padding: 4 },
  navTitle: { fontSize: 18, color: COLORS.white, fontWeight: '800', letterSpacing: 1 },

  content: { padding: 16 },

  heroSection: { marginBottom: 24 },
  titleRow: { marginBottom: 12 },
  titleText: { fontSize: 24, color: COLORS.white, fontWeight: '800', lineHeight: 32 },

  badgesRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  dirBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, gap: 6 },
  dirText: { fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  statusText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  viewBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
  viewText: { fontSize: 13, color: COLORS.grey, fontWeight: '600' },

  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeText: { fontSize: 13, color: COLORS.grey, fontWeight: '500' },

  chartWrapper: { height: 350, backgroundColor: '#12161A', borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#1E2329', marginBottom: 24, position: 'relative' },
  webView: { flex: 1, backgroundColor: '#12161A' },
  chartLoader: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', backgroundColor: '#12161A', zIndex: 10 },
  chartLoadingText: { color: COLORS.grey, fontSize: 12, marginTop: 12 },
  chartTimeframes: { height: 42, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#1E2329', zIndex: 20 },
  chartTimeframeButton: { height: '100%', minWidth: 46, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  chartTimeframeButtonActive: { borderBottomColor: COLORS.gold },
  chartTimeframeText: { color: COLORS.grey, fontSize: 12, fontWeight: '700' },
  chartTimeframeTextActive: { color: COLORS.white },
  chartProviderBadge: { marginLeft: 'auto', backgroundColor: 'rgba(0,200,83,0.12)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  chartProviderText: { color: COLORS.green, fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  chartMessageOverlay: { ...StyleSheet.absoluteFillObject, top: 42, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28, backgroundColor: '#12161A', zIndex: 11 },
  unsupportedChart: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28 },
  chartMessageTitle: { color: COLORS.white, fontSize: 16, fontWeight: '800', marginTop: 12, textAlign: 'center' },
  chartMessageText: { color: COLORS.grey, fontSize: 12, lineHeight: 18, marginTop: 8, textAlign: 'center' },
  chartRetryButton: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 16, backgroundColor: COLORS.gold, borderRadius: 9, paddingHorizontal: 14, paddingVertical: 9 },
  chartRetryText: { color: '#0B0E11', fontSize: 12, fontWeight: '800' },

  descCard: { backgroundColor: '#12161A', borderRadius: 20, padding: 20, marginBottom: 24, borderWidth: 1, borderColor: '#1E2329' },
  descHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 },
  descTitle: { fontSize: 16, color: COLORS.gold, fontWeight: '700' },
  descText: { fontSize: 14, color: '#D0D0D0', lineHeight: 24 },

  resultCard: { backgroundColor: '#12161A', borderRadius: 20, padding: 20, marginBottom: 24, borderWidth: 1 },
  resultHeader: { flexDirection: 'row', alignItems: 'center' },
  resultLabel: { fontSize: 13, color: COLORS.grey, fontWeight: '600', marginBottom: 4 },
  resultValue: { fontSize: 20, fontWeight: '800', letterSpacing: 1 },
  pipsBox: { alignItems: 'flex-end' },
  pipsValue: { fontSize: 26, fontWeight: '900' },
  pipsLabel: { fontSize: 11, color: COLORS.grey, fontWeight: '700', letterSpacing: 1 },

  card: { backgroundColor: '#12161A', borderRadius: 20, padding: 24, marginBottom: 24, borderWidth: 1, borderColor: '#1E2329' },
  cardTitle: { fontSize: 18, color: COLORS.white, fontWeight: '800', marginBottom: 24 },

  levelRow: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  levelInfo: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  levelLabel: { fontSize: 14, color: COLORS.grey, fontWeight: '600' },
  levelValue: { fontSize: 18, fontWeight: '800' },
  levelDivider: { height: 1, backgroundColor: '#1E2329', marginVertical: 16, marginLeft: 64 },
});

const styles = StyleSheet.create({
  ...baseStyles,
  container: { flex: 1, backgroundColor: '#0B0D10' },
  navbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingBottom: 12, backgroundColor: '#0B0D10' },
  backBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  navTitle: { color: COLORS.white, fontSize: 13, fontWeight: '500' },
  content: { paddingHorizontal: 18, paddingTop: 14 },
  instrumentRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 19 },
  instrumentIcon: { width: 33, height: 33, borderRadius: 17, backgroundColor: '#22272C', alignItems: 'center', justifyContent: 'center' },
  instrumentSymbol: { color: COLORS.white, fontSize: 17, fontWeight: '600' },
  entryCaption: { color: COLORS.grey, fontSize: 11, marginBottom: 3 },
  entryHeadline: { color: COLORS.white, fontSize: 40, fontWeight: '500', letterSpacing: -1.3 },
  heroSection: { marginBottom: 18, backgroundColor: '#15191D', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#282F34' },
  titleRow: { marginBottom: 12 },
  titleText: { color: COLORS.grey, fontSize: 12, lineHeight: 18, fontWeight: '400' },
  badgesRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 },
  dirBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 5 },
  dirText: { fontSize: 10, fontWeight: '600' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 5 },
  statusText: { fontSize: 10, fontWeight: '600' },
  timeText: { color: COLORS.grey, fontSize: 10, flex: 1 },
  viewText: { color: COLORS.grey, fontSize: 10 },
  chartWrapper: { height: 300, backgroundColor: '#12161A', borderRadius: 10, overflow: 'hidden', marginBottom: 22, position: 'relative' },
  chartWrapperUnavailable: { height: 115 },
  chartTimeframes: { height: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 5 },
  chartTimeframeButton: { minWidth: 43, paddingVertical: 7, alignItems: 'center', borderRadius: 5 },
  chartTimeframeButtonActive: { backgroundColor: '#302B20' },
  chartTimeframeText: { color: COLORS.grey, fontSize: 11 },
  chartTimeframeTextActive: { color: COLORS.gold },
  chartProviderBadge: { marginLeft: 'auto', paddingHorizontal: 8 },
  chartProviderText: { color: COLORS.grey, fontSize: 8, letterSpacing: 0.5 },
  chartMessageTitle: { color: COLORS.white, fontSize: 13, fontWeight: '500', marginTop: 8, textAlign: 'center' },
  chartMessageText: { color: COLORS.grey, fontSize: 11, lineHeight: 17, marginTop: 6, textAlign: 'center' },
  card: { marginBottom: 16 },
  cardTitle: { color: COLORS.white, fontSize: 15, fontWeight: '600', marginBottom: 16 },
  levelRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#181C20', borderRadius: 20, padding: 18, marginBottom: 8 },
  iconBox: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  levelDivider: { display: 'none' },
  descCard: { paddingVertical: 12, marginBottom: 16 },
  descHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  descTitle: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
  descText: { color: '#AAB2BA', fontSize: 12, lineHeight: 21 },
  resultCard: { backgroundColor: '#15191D', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 0.5 },
  resultValue: { fontSize: 17, fontWeight: '600' },
  pipsValue: { fontSize: 25, fontWeight: '500' },
  levelInfo: { flex: 1, gap: 6 },
  levelLabel: { color: COLORS.grey, fontSize: 11, fontWeight: '400' },
  levelValue: { fontSize: 29, fontWeight: '400', letterSpacing: -0.6 },

  infoSheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#121619', padding: 12, paddingTop: 5, marginHorizontal: -6, marginBottom: 12 },
  infoTabs: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 },
  infoTab: { alignItems: 'center', paddingVertical: 14, flex: 1 },
  infoTabText: { color: COLORS.grey, fontSize: 12 },
  infoTabTextActive: { color: COLORS.gold, fontWeight: '600' },
  infoTabIndicator: { position: 'absolute', bottom: 5, width: 20, height: 2, backgroundColor: COLORS.gold, borderRadius: 1 },
  infoEmpty: { color: COLORS.grey, fontSize: 12, lineHeight: 19, padding: 16, paddingBottom: 30 },

  instrumentCopy: { flex: 1 },
  instrumentSubtitle: { color: COLORS.grey, fontSize: 9, marginTop: 3 },
  heroStatusDot: { width: 4, height: 4, borderRadius: 2 },
  heroPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 17 },
  heroPriceCopy: { flex: 1, marginRight: 15 },
  heroTargets: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#2A3035', paddingVertical: 12, marginBottom: 13 },
  heroTargetCol: { flex: 1 },
  heroTargetLabel: { color: COLORS.grey, fontSize: 10, marginBottom: 5 },
  heroTargetValue: { fontSize: 17, fontWeight: '500' },
  heroTargetDivider: { width: 1, backgroundColor: '#2A3035', marginRight: 18 },
  heroMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 },

  heroResultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#2A3035', gap: 10 },
  heroResultHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroResultLabel: { color: COLORS.grey, fontSize: 11 },
  heroResultOutcome: { fontSize: 11, fontWeight: '600', marginLeft: 3 },
  heroResultPips: { fontSize: 18, fontWeight: '600' },
  heroResultUnit: { color: COLORS.grey, fontSize: 10, fontWeight: '400' },

});
