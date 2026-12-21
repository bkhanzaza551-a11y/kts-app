import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING } from '../../theme/spacing';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { fetchPlans } from '../../store/paymentSlice';
import { useCurrency } from '../../context/CurrencyContext';

export const PaymentPlansScreen = () => {
  const dispatch = useDispatch();
  const { plans, isLoading, error } = useSelector(s => s.payments);
  const [selected, setSelected] = React.useState(null);
  const { formatAmount } = useCurrency();

  useEffect(() => { dispatch(fetchPlans()); }, [dispatch]);

  useEffect(() => {
    if (plans.length && !plans.find(p => p.id === selected)) {
      setSelected(plans[0]?.id);
    }
  }, [plans, selected]);

  const selectedPlan = plans.find(plan => plan.id === selected);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Choose Your Plan</Text>
        <Text style={styles.subtitle}>Unlock the full power of KTS Markets</Text>
      </View>

      {isLoading && !plans.length ? <Text style={styles.statusText}>Loading current plans...</Text> : null}

      {!isLoading && error && !plans.length ? (
        <Card style={styles.statusCard}>
          <Text style={styles.errorText}>Unable to load current plans. Prices are not available offline.</Text>
          <Button title="Retry" onPress={() => dispatch(fetchPlans())} />
        </Card>
      ) : null}

      {!isLoading && !error && !plans.length ? (
        <Text style={styles.statusText}>No subscription plans are currently available.</Text>
      ) : null}

      {plans.map(plan => (
        <Card key={plan.id} style={[styles.planCard, selected === plan.id && styles.planCardActive]}
          onPress={() => setSelected(plan.id)}>
          {plan.popular && <View style={styles.popularBadge}><Text style={styles.popularText}>MOST POPULAR</Text></View>}
          <Text style={[styles.planName, { color: plan.color || COLORS.gold }]}>{plan.name}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatAmount(plan.price)}</Text>
            <Text style={styles.period}>/{plan.duration_days || 30} days</Text>
          </View>
          <View style={styles.features}>
            {plan.features.map((f, i) => (
              <View key={i} style={styles.featureRow}>
                <Text style={styles.check}>✓</Text>
                <Text style={styles.feature}>{f}</Text>
              </View>
            ))}
          </View>
          {selected === plan.id && <View style={[styles.selectedIndicator, { backgroundColor: plan.color || COLORS.gold }]} />}
        </Card>
      ))}

      {selectedPlan ? (
        <Card style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>Secure checkout is temporarily unavailable</Text>
          <Text style={styles.noticeText}>No payment will be collected in the app until server-verified billing is enabled.</Text>
        </Card>
      ) : null}
      <Button title={selectedPlan ? `Checkout unavailable for ${selectedPlan.name}` : 'Select a plan'} disabled />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  content: {
    padding: 20,
    paddingBottom: 132,
  },
  header: { alignItems: 'flex-start', marginBottom: 28 },
  title: {
    ...TYPOGRAPHY.h2,
    color: '#F0F2F4',
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  subtitle: { ...TYPOGRAPHY.body2, marginTop: 8, color: '#87939D', lineHeight: 21 },
  planCard: {
    overflow: 'hidden',
    backgroundColor: '#15191D',
    borderColor: '#283038',
    borderWidth: 1,
    borderRadius: 18,
    shadowOpacity: 0,
    elevation: 0,
    marginBottom: 18,
  },
  planCardActive: { borderColor: COLORS.gold },
  popularBadge: { backgroundColor: COLORS.gold, paddingVertical: 4, alignItems: 'center' },
  popularText: { ...TYPOGRAPHY.caption, color: COLORS.black, fontWeight: '700' },
  planName: { ...TYPOGRAPHY.h3, marginTop: SPACING.md, fontSize: 19, fontWeight: '600' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: SPACING.sm },
  price: { ...TYPOGRAPHY.h1, color: COLORS.white, fontSize: 30, fontWeight: '500' },
  period: { ...TYPOGRAPHY.body2, color: COLORS.grey },
  features: { marginTop: SPACING.lg },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  check: { color: COLORS.gold, fontWeight: '700' },
  feature: { ...TYPOGRAPHY.body2, color: COLORS.silver },
  selectedIndicator: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 3 },
  statusCard: { marginBottom: SPACING.lg },
  statusText: {
    ...TYPOGRAPHY.body1,
    color: COLORS.silver,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  errorText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  noticeCard: {
    marginBottom: SPACING.lg,
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 20,
  },
  noticeTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.gold,
    marginBottom: SPACING.sm,
    fontSize: 16,
    fontWeight: '500',
  },
  noticeText: { ...TYPOGRAPHY.body2, color: COLORS.silver },
});
