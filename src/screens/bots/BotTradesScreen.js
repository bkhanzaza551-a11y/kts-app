import { NoticeState } from '../../components/common/NoticeState';
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING, RADIUS } from '../../theme/spacing';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { formatDate, formatPrice } from '../../utils/formatters';
import { fetchBotTrades } from '../../store/botSlice';
import { useCurrency } from '../../context/CurrencyContext';

export const BotTradesScreen = () => {
  const dispatch = useDispatch();
  const { trades, tradesLoading, tradesError, tradesPage, tradesLastPage } = useSelector(s => s.bots);
  const { formatAmount } = useCurrency();
  const requestedPage = useRef(1);

  useEffect(() => {
    dispatch(fetchBotTrades({ page: 1 }));
  }, [dispatch]);

  const loadNextPage = () => {
    const nextPage = tradesPage + 1;
    if (!tradesLoading && tradesPage > 0 && tradesPage < tradesLastPage && nextPage > requestedPage.current) {
      requestedPage.current = nextPage;
      dispatch(fetchBotTrades({ page: nextPage }));
    }
  };

  const renderTrade = ({ item }) => (
    <View style={styles.tradeCard}>
      <View style={styles.tradeRow}>
        <View style={styles.symbolCol}>
          <Text style={styles.symbol}>{item.symbol || item.pair}</Text>
          <Text style={styles.type}>{item.type || item.direction}</Text>
        </View>
        <Badge text={item.result === 'win' ? 'WIN' : item.result === 'loss' ? 'LOSS' : item.status?.toUpperCase()} variant={item.result || item.status || 'pending'} />
      </View>
      <Text style={styles.lot}>Lot size: {item.volume ?? '--'}</Text>
      <View style={styles.prices}>
        <View style={styles.priceCol}><Text style={styles.priceLabel}>Entry</Text><Text style={styles.priceVal}>{formatPrice(item.open_price ?? item.entry_price, item.symbol || '')}</Text></View>
        <View style={styles.priceCol}><Text style={styles.priceLabel}>Close</Text><Text style={styles.priceVal}>{formatPrice(item.close_price, item.symbol || '')}</Text></View>
        <View style={styles.priceCol}><Text style={styles.priceLabel}>P/L</Text><Text style={[styles.priceVal, { color: (item.profit || 0) >= 0 ? COLORS.green : COLORS.red }]}>{item.profit != null ? `${item.profit >= 0 ? '+' : ''}${formatAmount(item.profit)}` : '--'}</Text></View>
      </View>
      <Text style={styles.time}>Opened: {formatDate(item.opened_at || item.created_at, 'datetime')}{item.closed_at ? ` · Closed: ${formatDate(item.closed_at, 'datetime')}` : ''}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={trades}
        keyExtractor={(item, i) => String(item.id || i)}
        renderItem={renderTrade}
        ListHeaderComponent={<Text style={styles.context}>Recorded bot trades. These may not be from your account. Reported bot stats are separate from this history.</Text>}
        ListEmptyComponent={!tradesLoading && !tradesError ? <EmptyState iconName="chart-timeline-variant" title="No Recorded Trades" message="No trade records are available yet" /> : null}
        ListFooterComponent={tradesLoading ? <ActivityIndicator color={COLORS.gold} /> : tradesError ? (
          <NoticeState title="Trade history unavailable" message={tradesError} actionLabel="Try again" onAction={() => dispatch(fetchBotTrades({ page: tradesPage ? tradesPage + 1 : 1 }))} />
        ) : null}
        onEndReached={loadNextPage}
        onEndReachedThreshold={0.4}
        contentContainerStyle={styles.list}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  list: { padding: 20, paddingBottom: 132 },
  context: {
    ...TYPOGRAPHY.caption,
    color: COLORS.silver,
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 20,
  },
  retry: { ...TYPOGRAPHY.body3, color: COLORS.gold, textAlign: 'center', padding: SPACING.md },
  symbolCol: { flex: 1 },
  tradeCard: {
    marginBottom: SPACING.md,
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 17,
  },
  tradeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  symbol: {
    ...TYPOGRAPHY.h4,
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '500',
  },
  type: { ...TYPOGRAPHY.body3, color: COLORS.silver, marginTop: 2 },
  lot: { ...TYPOGRAPHY.caption, color: COLORS.silver, marginTop: SPACING.sm },
  prices: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    borderRadius: 10,
    backgroundColor: '#0F1419',
    padding: 12,
  },
  priceCol: { flex: 1, alignItems: 'center' },
  priceLabel: { ...TYPOGRAPHY.caption, color: COLORS.grey },
  priceVal: {
    ...TYPOGRAPHY.body2,
    color: COLORS.white,
    marginTop: 4,
    fontSize: 12,
    fontWeight: '500',
  },
  time: { ...TYPOGRAPHY.caption, color: COLORS.grey, marginTop: SPACING.sm, textAlign: 'right' },
});
