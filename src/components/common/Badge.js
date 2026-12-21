import React from 'react';
import { View, Text, StyleSheet } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';

export const Badge = ({ text, variant = 'default', size = 'small' }) => {
  const accent = {
    buy: COLORS.green, sell: COLORS.red, win: COLORS.green, loss: COLORS.red,
    pending: COLORS.gold, active: COLORS.green, closed: COLORS.grey,
    default: COLORS.silver, vip: COLORS.gold, premium: COLORS.goldLight, admin: COLORS.red,
  }[variant] || COLORS.silver;
  return (
    <View style={[styles.badge, { backgroundColor: `${accent}18` }, size === 'large' && styles.large]}>
      <Text style={[styles.text, { color: accent }, size === 'large' && styles.textLarge]}>{text}</Text>
    </View>
  );
};
const styles = StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start' },
  large: { paddingHorizontal: 10, paddingVertical: 6 },
  text: { fontSize: 9, lineHeight: 14, fontWeight: '500', textTransform: 'uppercase' },
  textLarge: { fontSize: 10, lineHeight: 15 },
});
