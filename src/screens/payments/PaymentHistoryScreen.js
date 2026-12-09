import React, { useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, ActivityIndicator, TouchableOpacity } from 'react-native';
import { COLORS } from '../../theme/colors';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING, RADIUS } from '../../theme/spacing';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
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
      ListEmptyComponent={<EmptyState icon="💳" title="No Payments" message="Your payment history will appear here" />}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={COLORS.gold} />}
    />
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  list: { padding: SPACING.screen, paddingBottom: 40 },
  card: { marginBottom: SPACING.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { ...TYPOGRAPHY.body1, color: COLORS.white, fontWeight: '600' },
  date: { ...TYPOGRAPHY.caption, color: COLORS.grey, marginTop: 4 },
  right: { alignItems: 'flex-end' },
  amount: { ...TYPOGRAPHY.h4, color: COLORS.white },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: RADIUS.full, marginTop: 4 },
  statusText: { ...TYPOGRAPHY.caption, fontWeight: '600' },
  centerState: { alignItems: 'center', justifyContent: 'center', padding: SPACING.screen },
  stateText: { ...TYPOGRAPHY.body2, color: COLORS.grey, textAlign: 'center', marginTop: 12 },
  errorTitle: { ...TYPOGRAPHY.h4, color: COLORS.white, marginBottom: 4 },
  retryButton: { marginTop: 20, backgroundColor: COLORS.gold, paddingHorizontal: 22, paddingVertical: 12, borderRadius: RADIUS.md },
  retryText: { color: COLORS.black, fontWeight: '800' },
});
