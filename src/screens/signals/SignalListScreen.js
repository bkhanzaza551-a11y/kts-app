import { TourTarget } from '../../components/common/InteractiveTourGuide';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator, ScrollView } from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../theme/Icon';
import { useContentInsets } from '../../hooks/useContentInsets';
import { Skeleton } from '../../components/common/Skeleton';
import { AnimatedScreen } from '../../components/common/AnimatedScreen';
import { RiskDisclaimer } from '../../components/common/RiskDisclaimer';
import { fetchSignals, fetchCategories, clearSignals } from '../../store/signalSlice';
import { formatSignalPrice } from '../../utils/signalPrice';

const COLORS = {
  bg: '#0B0E11',
  card: '#12161A',
  border: '#1E2329',
  gold: '#D8B459',
  goldMuted: 'rgba(255, 215, 0, 0.1)',
  white: '#FFFFFF',
  grey: '#A0A0A0',
  green: '#36B889',
  red: '#E46B71',
  blue: '#98A6B5',
  orange: '#FF9800'
};

export const SignalListScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { items, categories, isLoading, page, lastPage, error } = useSelector(s => s.signals);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const insets = useContentInsets();

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    dispatch(clearSignals());
    dispatch(fetchSignals({ page: 1, ...(selectedCategory ? { category_id: selectedCategory } : {}) }));
  }, [dispatch, selectedCategory]);

  const loadMore = () => {
    // Fix: Prevent endless loop on empty list by checking items.length > 0
    if (!isLoading && page > 1 && page <= lastPage && items.length > 0) {
      dispatch(fetchSignals({ page, ...(selectedCategory ? { category_id: selectedCategory } : {}) }));
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    dispatch(clearSignals());
    await dispatch(fetchSignals({ page: 1, ...(selectedCategory ? { category_id: selectedCategory } : {}) }));
    setRefreshing(false);
  };

  const filteredItems = items;

  const formatSymbol = (sym) => {
    if (!sym) return '';
    if (sym.includes('/')) return sym;
    if (sym.length === 6) return sym.substring(0, 3) + '/' + sym.substring(3);
    if (sym.includes('USDT')) return sym.replace('USDT', '/USDT');
    return sym;
  };

  const renderSignal = ({ item }) => {
    const isBuy = item.direction?.toLowerCase() === 'buy';
    const isWin = item.result?.toLowerCase() === 'win';
    const isLoss = item.result?.toLowerCase() === 'loss';
    const formattedSym = formatSymbol(item.symbol);

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('SignalDetail', { signalId: item.id })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <View style={styles.symbolBadge}>
              <Icon name={item.symbol?.includes('BTC') ? 'currency-btc' : item.symbol?.includes('XAU') ? 'gold' : 'chart-line'} size={20} color={COLORS.gold} />
            </View>
            <View style={styles.titleWrapper}>
              <Text style={styles.cardTitle} numberOfLines={1} ellipsizeMode="tail">
                {formattedSym}
              </Text>
              <Text style={styles.cardTime}>
                {item.published_at ? `${new Date(item.published_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} (local)` : 'Recently'}
              </Text>
            </View>
          </View>
          <View style={[styles.directionBadge, {
            backgroundColor: isBuy ? 'rgba(0,200,83,0.12)' : 'rgba(255,68,68,0.12)',
            borderColor: isBuy ? 'rgba(0,200,83,0.3)' : 'rgba(255,68,68,0.3)',
          }]}>
            <Icon
              name={isBuy ? 'arrow-top-right' : 'arrow-bottom-right'}
              size={13}
              color={isBuy ? COLORS.green : COLORS.red}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.directionText, { color: isBuy ? COLORS.green : COLORS.red }]}>
              {isBuy ? 'BUY' : 'SELL'}
            </Text>
          </View>
        </View>

        <View style={styles.entryHero}>
          <Text style={styles.entryHeroLabel}>Entry price</Text>
          <Text style={styles.entryHeroValue}>{formatSignalPrice(item.entry_price, item.symbol)}</Text>
        </View>
        {item.title ? <Text style={styles.setupTitle} numberOfLines={2}>{item.title}</Text> : null}
        <View style={styles.priceRow}>
          <View style={styles.priceCol}>
            <Text style={styles.priceLabel}>Take profit</Text>
            <Text style={[styles.priceValue, { color: COLORS.green }]}>{formatSignalPrice(item.take_profit, item.symbol)}</Text>
          </View>
          <View style={styles.priceDivider} />
          <View style={styles.priceCol}>
            <Text style={styles.priceLabel}>Stop loss</Text>
            <Text style={[styles.priceValue, { color: COLORS.red }]}>{formatSignalPrice(item.stop_loss, item.symbol)}</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.statusGroup}>
            <View style={[styles.statusDot, { backgroundColor: item.status === 'active' ? COLORS.green : COLORS.grey }]} />
            <Text style={[styles.statusText, { color: item.status === 'active' ? COLORS.green : COLORS.grey }]}>
              {item.status?.toUpperCase() || 'PENDING'}
            </Text>
          </View>

          {item.result && item.result !== 'pending' && (
            <View style={[styles.resultPill, { backgroundColor: isWin ? 'rgba(0,200,83,0.12)' : isLoss ? 'rgba(255,68,68,0.12)' : 'rgba(33,150,243,0.12)' }]}>
              <Text style={[styles.resultPillText, { color: isWin ? COLORS.green : isLoss ? COLORS.red : COLORS.blue }]}>
                {item.result.toUpperCase()}
              </Text>
            </View>
          )}

          {item.pips_result != null && (
            <Text style={[styles.pipsText, { color: item.pips_result >= 0 ? COLORS.green : COLORS.red }]}>
              {item.pips_result >= 0 ? '+' : ''}{item.pips_result} pips
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View style={styles.catContainer}>
      {error && items.length > 0 && (
        <TouchableOpacity onPress={onRefresh} style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
          <Text style={{ color: COLORS.orange }}>Could not refresh signals. Showing previously loaded data. Tap to retry.</Text>
        </TouchableOpacity>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catList}>
        <TouchableOpacity
          style={[styles.catChip, !selectedCategory && styles.catChipActive]}
          onPress={() => setSelectedCategory(null)}
        >
          <Text style={[styles.catText, !selectedCategory && styles.catTextActive]}>All Markets</Text>
        </TouchableOpacity>
        {categories?.map(c => (
          <TouchableOpacity
            key={c.id}
            style={[styles.catChip, selectedCategory === c.id && styles.catChipActive]}
            onPress={() => setSelectedCategory(c.id)}
          >
            <Text style={[styles.catText, selectedCategory === c.id && styles.catTextActive]}>{c.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderEmpty = () => {
    if (isLoading && items.length === 0) {
      return (
        <View style={{ gap: 16, marginTop: 10 }}>
          {[1, 2, 3].map((_, idx) => (
            <View key={idx} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.headerLeft}>
                  <Skeleton width={48} height={28} borderRadius={8} />
                  <View>
                    <Skeleton width={100} height={16} borderRadius={4} style={{ marginBottom: 6 }} />
                    <Skeleton width={60} height={12} borderRadius={4} />
                  </View>
                </View>
                <Skeleton width={60} height={24} borderRadius={12} />
              </View>
              <View style={styles.priceRow}>
                 <Skeleton width={50} height={30} borderRadius={6} />
                 <View style={styles.priceDivider} />
                 <Skeleton width={50} height={30} borderRadius={6} />
                 <View style={styles.priceDivider} />
                 <Skeleton width={50} height={30} borderRadius={6} />
              </View>
            </View>
          ))}
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>Signals unavailable</Text>
          <Text style={styles.emptyDesc}>Check your connection and try again.</Text>
          <TouchableOpacity onPress={onRefresh} style={{ marginTop: 18 }}>
            <Text style={{ color: COLORS.gold, fontWeight: '700' }}>Try again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconBg}>
          <Icon name="chart-timeline-variant" size={60} color={COLORS.gold} />
          <View style={styles.floatingStar}>
            <Icon name="bell-alert" size={20} color={COLORS.gold} />
          </View>
        </View>
        <Text style={styles.emptyTitle}>No Signals</Text>
        <Text style={styles.emptyDesc}>
          There are no trading signals matching your criteria right now. Check back later for new setups!
        </Text>
      </View>
    );
  };

  return (
    <AnimatedScreen style={styles.container}>
      <TourTarget id="signals-header" style={[styles.header, { paddingTop: insets.top + 15 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="chart-line-variant" size={24} color={COLORS.gold} /><Text style={styles.headerTitle}>Signals</Text></View>
        <Text style={styles.headerSub}>Published trading setups · {filteredItems.length} {filteredItems.length === 1 ? 'signal' : 'signals'}</Text>
      </TourTarget>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderSignal}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={filteredItems.length > 0 ? <RiskDisclaimer compact style={{ marginTop: 16 }} /> : null}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 110 }]}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.gold} />}
      />
    </AnimatedScreen>
  );
};

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  header: { paddingHorizontal: 20, paddingBottom: 16, backgroundColor: '#12161A', borderBottomWidth: 1, borderColor: COLORS.border },
  headerTitle: { fontSize: 26, color: COLORS.white, fontWeight: '800' },
  headerSub: { fontSize: 13, color: COLORS.grey, marginTop: 2, fontWeight: '500' },

  catContainer: { paddingVertical: 16 },
  catList: { paddingHorizontal: 16, gap: 10 },
  catChip: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 24, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  catChipActive: { backgroundColor: COLORS.goldMuted, borderColor: COLORS.gold },
  catText: { fontSize: 13, color: COLORS.grey, fontWeight: '600' },
  catTextActive: { color: COLORS.gold, fontWeight: '700' },

  list: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 100 },

  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, marginRight: 8 },
  titleWrapper: { flex: 1 },
  symbolBadge: { backgroundColor: COLORS.goldMuted, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(255,215,0,0.3)' },
  symbolText: { fontSize: 12, color: COLORS.gold, fontWeight: '800' },
  cardTitle: { fontSize: 14, color: COLORS.white, fontWeight: '700' },
  cardTime: { fontSize: 11, color: COLORS.grey, marginTop: 2 },

  directionBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1 },
  directionText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },

  priceRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: COLORS.bg, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  priceCol: { flex: 1, alignItems: 'center' },
  priceDivider: { width: 1, height: '80%', backgroundColor: COLORS.border },
  priceLabel: { fontSize: 10, color: COLORS.grey, fontWeight: '600', marginBottom: 4, letterSpacing: 0.5 },
  priceValue: { fontSize: 14, color: COLORS.white, fontWeight: '800' },

  cardFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 16, gap: 10 },
  statusGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  resultPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  resultPillText: { fontSize: 11, fontWeight: '800' },
  pipsText: { fontSize: 13, fontWeight: '800', marginLeft: 'auto' },

  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80, paddingHorizontal: 20 },
  emptyIconBg: { width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.goldMuted, alignItems: 'center', justifyContent: 'center', marginBottom: 24, position: 'relative', borderWidth: 1, borderColor: 'rgba(255,215,0,0.2)' },
  floatingStar: { position: 'absolute', top: 5, right: 5 },
  emptyTitle: { fontSize: 22, color: COLORS.white, fontWeight: '800', marginBottom: 12 },
  emptyDesc: { fontSize: 14, color: COLORS.grey, textAlign: 'center', lineHeight: 22, paddingHorizontal: 10 },
});





const styles = StyleSheet.create({
  ...baseStyles,
  setupTitle: { color: '#A2ABB3', fontSize: 11, lineHeight: 16, marginBottom: 12 },
  container: { flex: 1, backgroundColor: '#0B0D10' },
  header: { paddingHorizontal: 20, paddingBottom: 16, backgroundColor: '#0B0D10' },
  headerTitle: { color: '#F0F2F4', fontSize: 23, fontWeight: '600' },
  headerSub: { color: '#79838C', fontSize: 11, marginTop: 7 },
  list: { flexGrow: 1, paddingHorizontal: 18 },
  catContainer: { paddingTop: 5, paddingBottom: 18 },
  catList: { gap: 22 },
  catChip: { paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  catChipActive: { borderBottomColor: COLORS.gold },
  catText: { fontSize: 12, color: '#8E979F', fontWeight: '500' },
  catTextActive: { color: '#F0F2F4', fontWeight: '600' },
  card: { backgroundColor: '#15191D', borderRadius: 22, padding: 18, marginBottom: 12, borderWidth: 1, borderColor: '#272D32' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 17 },
  symbolBadge: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#22272C', alignItems: 'center', justifyContent: 'center' },
  cardTitle: { color: '#F0F2F4', fontSize: 16, fontWeight: '600' },
  cardTime: { color: '#79838C', fontSize: 10, marginTop: 4 },
  directionBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 5 },
  directionText: { fontSize: 10, fontWeight: '600' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#272D32' },
  priceCol: { flex: 1, alignItems: 'flex-start' },
  priceDivider: { width: 1, backgroundColor: '#272D32', marginRight: 12 },
  priceLabel: { color: '#87919A', fontSize: 10, marginBottom: 5 },
  priceValue: { color: '#F0F2F4', fontSize: 16, fontWeight: '500' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  statusDot: { width: 5, height: 5, borderRadius: 3 },
  statusText: { fontSize: 9, fontWeight: '500', letterSpacing: 0.6 },
  resultPill: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 4 },
  resultPillText: { fontSize: 9, fontWeight: '600' },
  pipsText: { fontSize: 12, fontWeight: '600', marginLeft: 'auto' },
  emptyIconBg: { width: 60, height: 60, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  floatingStar: { display: 'none' },
  emptyTitle: { color: '#F0F2F4', fontSize: 17, fontWeight: '600', marginBottom: 8 },
  entryHero: { marginBottom: 13 },
  entryHeroLabel: { color: '#87919A', fontSize: 10, marginBottom: 3 },
  entryHeroValue: { color: '#F0F2F4', fontSize: 32, fontWeight: '400', letterSpacing: -0.8 },

});
