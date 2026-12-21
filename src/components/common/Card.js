import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING } from '../../theme/spacing';

export const Card = ({ children, style, onPress, title, subtitle }) => {
  const Container = onPress ? TouchableOpacity : View;
  return (
    <Container style={[styles.card, style]} onPress={onPress} activeOpacity={onPress ? 0.7 : 1}>
      {(title || subtitle) && (
        <View style={styles.header}>
          {title && <Text style={styles.title}>{title}</Text>}
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      )}
      {children}
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#15191D',
    borderColor: '#283038',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 18,
  },
  header: { marginBottom: SPACING.md },
  title: { ...TYPOGRAPHY.h4, color: COLORS.white, fontSize: 16, fontWeight: '600' },
  subtitle: { ...TYPOGRAPHY.body3, color: COLORS.grey, marginTop: 2 },
});
