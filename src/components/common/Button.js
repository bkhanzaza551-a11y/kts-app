import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING } from '../../theme/spacing';
import Icon from '../../theme/Icon';

export const Button = ({ title, onPress, variant = 'primary', loading, disabled, style, icon, rightIcon }) => {
  if (variant === 'primary') {
    return (
      <TouchableOpacity onPress={onPress} disabled={disabled || loading} activeOpacity={0.8} style={[styles.primary, disabled && styles.disabled, style]}>
        {loading ? <ActivityIndicator color={COLORS.black} /> : (
          <>
            {icon}
            <Text style={styles.primaryText}>{title}</Text>
            {rightIcon && (
              <View style={styles.rightIconCircle}>
                <Icon name={rightIcon} size={18} color={variant === 'primary' ? '#0B0D10' : COLORS.gold} style={{marginLeft: 2}} />
              </View>
            )}
          </>
        )}
      </TouchableOpacity>
    );
  }

  if (variant === 'social') {
    return (
      <TouchableOpacity onPress={onPress} disabled={disabled || loading} activeOpacity={0.8} style={[styles.social, disabled && styles.disabled, style]}>
        {loading ? <ActivityIndicator color={COLORS.white} /> : (
          <>
            {icon}
            <Text style={styles.socialText}>{title}</Text>
          </>
        )}
      </TouchableOpacity>
    );
  }

  if (variant === 'outline') {
    return (
      <TouchableOpacity onPress={onPress} disabled={disabled || loading} activeOpacity={0.8} style={[styles.outline, disabled && styles.disabled, style]}>
        {loading ? <ActivityIndicator color={COLORS.gold} /> : (
          <>
            {icon}
            <Text style={styles.outlineText}>{title}</Text>
            {rightIcon && (
              <View style={styles.rightIconCircle}>
                <Icon name={rightIcon} size={18} color={variant === 'primary' ? '#0B0D10' : COLORS.gold} style={{marginLeft: 2}} />
              </View>
            )}
          </>
        )}
      </TouchableOpacity>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center', // Exact bright gold from mockup
    paddingHorizontal: SPACING.md,
    shadowColor: '#D8B459',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    height: 48,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    backgroundColor: '#CDB16C',
    shadowOpacity: 0,
    elevation: 0,
  },
  primaryText: {
    ...TYPOGRAPHY.button,
    color: '#000000',
    flex: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
  },
  rightIconCircle: {
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    right: 12,
    backgroundColor: 'transparent',
    width: 26,
    height: 26,
  },
  social: {
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    gap: 12,
    height: 48,
    backgroundColor: '#15191D',
    borderColor: '#303940',
  },
  socialText: { ...TYPOGRAPHY.button, color: '#F0F2F4', fontSize: 14, fontWeight: '500' },
  outline: {
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: SPACING.md,
    height: 48,
    borderWidth: 1,
    borderColor: '#70613D',
  },
  outlineText: {
    ...TYPOGRAPHY.button,
    flex: 1,
    textAlign: 'center',
    color: '#D8B459',
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0,
  },
  disabled: { opacity: 0.5 },
});
