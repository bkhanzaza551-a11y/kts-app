import React from 'react';
import { View, Text, StyleSheet } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';
import Icon from '../../theme/Icon';
import { TYPOGRAPHY } from '../../theme/typography';

export const EmptyState = ({ icon = '📭', iconName, title, message }) => (
  <View style={styles.container}>
    <View style={styles.iconFrame}>{iconName ? <Icon name={iconName} size={25} color={COLORS.gold} /> : <Text style={styles.icon}>{icon}</Text>}</View>
    <Text style={styles.title}>{title}</Text>
    {message && <Text style={styles.message}>{message}</Text>}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  iconFrame: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#1B2127',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  icon: { fontSize: 26 },
  title: { ...TYPOGRAPHY.h4, color: COLORS.white, textAlign: 'center', marginBottom: 8 },
  message: { ...TYPOGRAPHY.body2, color: COLORS.grey, textAlign: 'center', lineHeight: 20 },
});
