import React from 'react';
import Icon from '../../theme/Icon';
import { Text, StyleSheet, ScrollView } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING } from '../../theme/spacing';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';

export const CheckoutScreen = ({ navigation }) => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Secure Checkout</Text>
      <Card style={styles.noticeCard}>
        <Icon name="lock-outline" size={28} color={COLORS.gold} style={styles.icon} />
        <Text style={styles.noticeTitle}>Payments are temporarily unavailable</Text>
        <Text style={styles.noticeText}>For your protection, KTS Markets will not collect card or CVV details until a server-verified payment provider is enabled.</Text>
        <Text style={styles.noticeText}>No payment has been charged.</Text>
      </Card>
      <Button title="Go Back" variant="outline" onPress={() => navigation.goBack()} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    paddingBottom: 132,
  },
  title: {
    ...TYPOGRAPHY.h2,
    marginBottom: SPACING.xl,
    color: '#F0F2F4',
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  noticeCard: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 20,
  },
  icon: { fontSize: 28, marginBottom: 18 },
  noticeTitle: {
    ...TYPOGRAPHY.h3,
    textAlign: 'center',
    marginBottom: SPACING.md,
    color: '#F0F2F4',
    fontSize: 16,
    fontWeight: '500',
  },
  noticeText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.silver,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
});
