import React from 'react';
import { Text, StyleSheet, ScrollView } from 'react-native';
import { COLORS } from '../../theme/colors';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING } from '../../theme/spacing';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';

export const CheckoutScreen = ({ navigation }) => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Secure Checkout</Text>
      <Card style={styles.noticeCard}>
        <Text style={styles.icon}>🔒</Text>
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
  content: { padding: SPACING.screen, paddingBottom: 40, flexGrow: 1, justifyContent: 'center' },
  title: { ...TYPOGRAPHY.h2, color: COLORS.white, marginBottom: SPACING.xl },
  noticeCard: { alignItems: 'center', marginBottom: SPACING.xl, borderColor: COLORS.gold, borderWidth: 1 },
  icon: { fontSize: 40, marginBottom: SPACING.md },
  noticeTitle: { ...TYPOGRAPHY.h3, color: COLORS.gold, textAlign: 'center', marginBottom: SPACING.md },
  noticeText: { ...TYPOGRAPHY.body2, color: COLORS.silver, textAlign: 'center', marginBottom: SPACING.md },
});
