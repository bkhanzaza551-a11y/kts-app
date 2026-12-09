import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../theme/colors';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING, RADIUS } from '../../theme/spacing';
import { Button } from '../../components/common/Button';

export const PaymentSuccessScreen = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.checkCircle}>
          <Text style={styles.checkmark}>!</Text>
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
  content: { flex: 1, padding: SPACING.screen, justifyContent: 'center', alignItems: 'center' },
  checkCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.gold, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.xxl },
  checkmark: { fontSize: 48, color: COLORS.white, fontWeight: '700' },
  title: { ...TYPOGRAPHY.h2, color: COLORS.white, marginBottom: 8 },
  subtitle: { ...TYPOGRAPHY.body2, color: COLORS.silver, marginBottom: SPACING.xxxl },
  receiptCard: { width: '100%', backgroundColor: COLORS.darkCard, borderRadius: RADIUS.lg, padding: SPACING.xl, marginBottom: SPACING.xxl, borderWidth: 1, borderColor: COLORS.darkBorder },
  receiptLabel: { ...TYPOGRAPHY.body2, color: COLORS.silver, textAlign: 'center', lineHeight: 22 },
});
