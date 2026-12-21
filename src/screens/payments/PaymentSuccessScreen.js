import React from 'react';
import Icon from '../../theme/Icon';
import { View, Text, StyleSheet } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING, RADIUS } from '../../theme/spacing';
import { Button } from '../../components/common/Button';

export const PaymentSuccessScreen = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.checkCircle}>
          <Icon name="information-outline" size={28} color={COLORS.gold} />
        </View>
        <Text style={styles.title}>Payment Not Verified</Text>
        <Text style={styles.subtitle}>No payment has been charged. Secure checkout is temporarily unavailable.</Text>

        <View style={styles.receiptCard}>
          <Text style={styles.receiptLabel}>A subscription will only activate after a future server-verified payment provider confirms the transaction.</Text>
        </View>

        <Button title="Go Back" onPress={() => navigation.goBack()} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    paddingBottom: 132,
  },
  checkCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xxl,
    backgroundColor: '#29251B',
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  checkmark: { fontWeight: '700', fontSize: 30, color: '#36B889' },
  title: {
    ...TYPOGRAPHY.h2,
    marginBottom: 8,
    color: '#F0F2F4',
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  subtitle: {
    ...TYPOGRAPHY.body2,
    color: COLORS.silver,
    marginBottom: SPACING.xxxl,
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
  },
  receiptCard: {
    width: '100%',
    marginBottom: SPACING.xxl,
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 20,
  },
  receiptLabel: { ...TYPOGRAPHY.body2, color: COLORS.silver, textAlign: 'center', lineHeight: 22 },
});
