import { PageIntro } from '../../components/common/PageIntro';
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, ActivityIndicator, TouchableOpacity } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING, RADIUS } from '../../theme/spacing';
import { Card } from '../../components/common/Card';
import Icon from '../../theme/Icon';
import { formatDate } from '../../utils/formatters';
import { useCurrency } from '../../context/CurrencyContext';
import client from '../../api/client';

export const PaymentHistoryScreen = () => {
  const [transactions, setTransactions] = React.useState([]);
  const [refreshing, setRefreshing] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const { formatAmount } = useCurrency();

  const load = async () => {
    setError('');
    try {
      const response = await client.get('/payments/history');
      setTransactions(response.data.data?.data || response.data.data || []);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load payment history.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.centerState]}>
        <ActivityIndicator size="large" color={COLORS.gold} />
        <Text style={styles.stateText}>Loading payment history...</Text>
      </View>
    );
  }

  if (error && transactions.length === 0) {
    return (
      <View style={[styles.container, styles.centerState]}>
        <Text style={styles.errorTitle}>Could not load payments</Text>
        <Text style={styles.stateText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => { setLoading(true); load(); }}>
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const renderItem = ({ item }) => (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{item.description || item.type || 'Payment'}</Text>
          <Text style={styles.date}>{formatDate(item.created_at, 'datetime')}</Text>
        </View>
        <View style={styles.right}>
          <Text style={styles.amount}>{formatAmount(item.amount)}</Text>
          <View style={[styles.statusBadge, { backgroundColor: item.status === 'completed' ? COLORS.greenMuted : COLORS.goldMuted }]}>
            <Text style={[styles.statusText, { color: item.status === 'completed' ? COLORS.green : COLORS.gold }]}>{item.status?.toUpperCase()}</Text>
          </View>
        </View>
      </View>
    </Card>
  );

  return (
    <FlatList
      style={styles.container}
      data={transactions}
      keyExtractor={(item, i) => String(item.id || i)}
      renderItem={renderItem}
      ListHeaderComponent={<PageIntro eyebrow="BILLING & RECORDS" title="Payment activity" description="A clear record of your payments, amounts and status." icon="receipt" />}
      ListEmptyComponent={<View style={styles.emptyPanel}>
        <View style={styles.emptyIcon}><Icon name="receipt" size={24} color="#CDB16C" /></View>
        <Text style={styles.emptyTitle}>No transactions yet</Text>
        <Text style={styles.emptyDescription}>Your payment records will appear here.</Text>
        <View style={styles.emptyFooter}><Icon name="gesture-swipe-down" size={15} color="#6F7B85" /><Text style={styles.emptyHint}>Pull down to refresh</Text></View>
      </View>}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={COLORS.gold} />}
    />
  );
};

const styles = StyleSheet.create({
  intro: { marginBottom: 26, paddingTop: 8 },
  eyebrow: { color: COLORS.gold, fontSize: 10, letterSpacing: 1.2, marginBottom: 12 },
  introTitle: { color: COLORS.white, fontSize: 24, lineHeight: 31, fontWeight: '600' },
  introSubtitle: { color: COLORS.grey, fontSize: 12, lineHeight: 20, marginTop: 8 },
  container: { flex: 1, backgroundColor: COLORS.black },
  list: {
    padding: 20,
    paddingBottom: 132,
    flexGrow: 1,
  },
  card: {
    borderColor: '#283038',
    shadowOpacity: 0,
    elevation: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderBottomWidth: 0.5,
    borderBottomColor: '#29313A',
    borderRadius: 0,
    padding: 0,
    paddingVertical: 18,
    marginBottom: 0,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: {
    ...TYPOGRAPHY.body1,
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '500',
  },
  date: {
    ...TYPOGRAPHY.caption,
    marginTop: 4,
    fontSize: 10,
    color: '#778692',
  },
  right: { marginLeft: 12, alignItems: 'flex-end' },
  amount: {
    ...TYPOGRAPHY.h4,
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  statusBadge: {
    marginTop: 8,
    borderRadius: 5,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  statusText: { ...TYPOGRAPHY.caption, fontSize: 9, fontWeight: '500' },
  centerState: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  stateText: { ...TYPOGRAPHY.body2, color: COLORS.grey, textAlign: 'center', marginTop: 12 },
  errorTitle: { ...TYPOGRAPHY.h4, color: COLORS.white, marginBottom: 4 },
  retryButton: {
    marginTop: 20,
    backgroundColor: COLORS.gold,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  retryText: { color: COLORS.black, fontWeight: '600' },
  emptyHint: {
    fontSize: 10,
    color: '#73818D',
  },
  emptyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 30,
    paddingTop: 17,
    borderTopWidth: 0.5,
    borderTopColor: '#29313A',
  },
  emptyDescription: {
    fontSize: 12,
    lineHeight: 21,
    color: '#83919D',
    marginTop: 9,
  },
  emptyTitle: {
    fontSize: 17,
    lineHeight: 23,
    color: '#E5EBF1',
    fontWeight: '500',
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#23271F',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  emptyPanel: {
    backgroundColor: '#13181D',
    borderRadius: 14,
    padding: 24,
    marginTop: 4,
  },
});
