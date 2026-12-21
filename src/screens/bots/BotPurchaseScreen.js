import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from '../../theme/native';
import Icon from '../../theme/Icon';
import { useContentInsets } from '../../hooks/useContentInsets';
import { useCurrency } from '../../context/CurrencyContext';
import { RiskDisclaimer } from '../../components/common/RiskDisclaimer';

const COLORS = {
  bg: '#0B0D10',
  card: '#15191D',
  border: '#283038',
  gold: '#D8B459',
  goldMuted: 'rgba(216,180,89, 0.1)',
  white: '#F0F2F4',
  grey: '#A0A0A0',
  green: '#00C853',
};

const AVAILABLE_BOTS = [
  { 
    id: 1, 
    name: 'KTS Scalper Pro', 
    description: 'High-frequency scalping on EURUSD, GBPUSD', 
    price: 99, 
    monthly: 29, 
    features: ['Auto Trade Execution', 'Algorithmic Rule Strategy', '24/5 Forex Trading', 'Dynamic Risk Management'],
    popular: true
  },
  { 
    id: 2, 
    name: 'KTS Swing Master', 
    description: 'Long-term swing trading on Gold & Indices', 
    price: 149, 
    monthly: 49, 
    features: ['Swing Trend Strategy', 'Multi-Asset Support', 'Drawdown Protection', 'Weekly Performance Reports'] 
  },
  { 
    id: 3, 
    name: 'KTS Crypto Hunter', 
    description: '24/7 Crypto trading bot for BTC, ETH', 
    price: 199, 
    monthly: 59, 
    features: ['24/7 Crypto Market', 'Martingale Safety Off', 'DCA Mode Available', 'Real-time Portfolio Track'] 
  },
];

export const BotPurchaseScreen = ({ navigation }) => {
  const { formatAmount } = useCurrency();
  const insets = useContentInsets();

  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 115 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Bot Store</Text>
          <Text style={styles.subtitle}>Supercharge your trading with our battle-tested AI bots</Text>
        </View>

        {AVAILABLE_BOTS.map(bot => (
          <View key={bot.id} style={[styles.botCard, bot.popular && styles.botCardPopular]}>
            
            {bot.popular && (
              <View style={styles.popularBadge}>
                <Icon name="fire" size={14} color="#0B0D10" />
                <Text style={styles.popularText}>MOST POPULAR</Text>
              </View>
            )}

            <View style={styles.cardHeader}>
              <View style={styles.iconContainer}>
                <Icon name="robot-outline" size={32} color={COLORS.gold} />
              </View>
              <View style={styles.titleContainer}>
                <Text style={styles.botName}>{bot.name}</Text>
                <Text style={styles.botDesc}>{bot.description}</Text>
              </View>
            </View>

            <View style={styles.featuresBox}>
              {bot.features.map((f, i) => (
                <View key={i} style={styles.featureRow}>
                  <Icon name="check-decagram" size={16} color={COLORS.green} style={styles.checkIcon} />
                  <Text style={styles.featureText}>{f}</Text>
                </View>
              ))}
            </View>

            <View style={styles.pricingRow}>
              <View style={styles.priceBox}>
                <Text style={styles.priceLabel}>Lifetime License</Text>
                <Text style={styles.priceAmount}>{formatAmount(bot.price)}</Text>
              </View>
              <View style={styles.priceDivider} />
              <View style={styles.priceBox}>
                <Text style={styles.priceLabel}>Monthly Rent</Text>
                <Text style={styles.priceAmountGold}>{formatAmount(bot.monthly)}<Text style={styles.perMo}>/mo</Text></Text>
              </View>
            </View>

            <TouchableOpacity 
              style={styles.buyBtn} 
              activeOpacity={0.8}
              onPress={() => navigation.navigate('BotDetail', { botId: bot.id })}
            >
              <Text style={styles.buyBtnText}>View Details & Subscribe</Text>
              <Icon name="arrow-right" size={18} color="#0B0D10" />
            </TouchableOpacity>
          </View>
        ))}

        {/* Financial Risk Warning */}
        <RiskDisclaimer style={{ marginTop: 8, marginBottom: 20 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingBottom: 132 },

  header: { paddingHorizontal: 4, marginBottom: 24 },
  title: {
    marginBottom: 6,
    color: '#F0F2F4',
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  subtitle: { color: '#87939D', fontSize: 13, lineHeight: 21 },

  botCard: {
    marginBottom: 24,
    position: 'relative',
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 20,
  },
  botCardPopular: { borderColor: 'rgba(216,180,89, 0.4)' },

  popularBadge: {
    position: 'absolute',
    top: -12,
    right: 20,
    backgroundColor: COLORS.gold,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
    zIndex: 10,
  },
  popularText: { fontSize: 10, fontWeight: '600', color: '#0B0D10', letterSpacing: 0.5 },

  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  iconContainer: {
    backgroundColor: COLORS.goldMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    borderColor: 'rgba(216,180,89,0.2)',
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 0,
  },
  titleContainer: { flex: 1 },
  botName: {
    color: COLORS.white,
    marginBottom: 4,
    fontSize: 17,
    fontWeight: '500',
  },
  botDesc: {
    color: COLORS.grey,
    fontSize: 12,
    lineHeight: 20,
  },

  featuresBox: { marginBottom: 20, paddingHorizontal: 4 },
  featureRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  checkIcon: { marginRight: 10 },
  featureText: {
    color: '#EAEAEA',
    fontSize: 12,
    fontWeight: '400',
  },

  pricingRow: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderColor: COLORS.border,
    borderWidth: 0,
    backgroundColor: '#0F1419',
  },
  priceBox: { flex: 1, alignItems: 'center' },
  priceDivider: { width: 1, height: '100%', backgroundColor: COLORS.border, marginHorizontal: 10 },
  priceLabel: {
    marginBottom: 6,
    color: '#87939D',
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'none',
    letterSpacing: 0,
  },
  priceAmount: {
    color: COLORS.white,
    fontSize: 23,
    fontWeight: '400',
  },
  priceAmountGold: {
    color: COLORS.gold,
    fontSize: 23,
    fontWeight: '400',
  },
  perMo: { fontSize: 14, color: COLORS.grey, fontWeight: '600' },

  buyBtn: {
    backgroundColor: COLORS.gold,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  buyBtnText: { color: '#0B0D10', fontSize: 14, fontWeight: '600' },
});
