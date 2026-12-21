import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet, TouchableOpacity } from '../../theme/native';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING } from '../../theme/spacing';
import Icon from '../../theme/Icon';

export const Input = ({ label, error, icon, secureTextEntry, ...props }) => {
  const [isFocused, setIsFocused] = useState(false);
  const [hidden, setHidden] = useState(secureTextEntry);

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.inputWrapper, isFocused && styles.focusedWrapper, error && styles.errorWrapper]}>
        {icon && <Icon name={icon} size={22} color={isFocused ? '#D8B459' : '#888888'} style={styles.leftIcon} />}
        
        <TextInput
          style={styles.input}
          accessibilityLabel={label}
          placeholder={label}
          placeholderTextColor="#888888"
          secureTextEntry={hidden}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          {...props}
        />

        {secureTextEntry && (
          <TouchableOpacity onPress={() => setHidden(!hidden)} hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
            <Icon name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color="#888888" />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  label: { color: '#A9B2BB', fontSize: 12, lineHeight: 18, marginBottom: 8 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    backgroundColor: '#11161B',
    borderColor: '#293139',
    height: 48,
    borderRadius: 12,
  },
  focusedWrapper: { borderColor: '#D8B459', backgroundColor: '#1B2127' },
  errorWrapper: { borderColor: '#E46B71' },
  leftIcon: { marginRight: 12 },
  input: { flex: 1, ...TYPOGRAPHY.body1, height: '100%', fontSize: 13, color: '#F0F2F4' },
  errorText: { ...TYPOGRAPHY.caption, marginTop: 4, marginLeft: 4, color: '#E46B71' },
});
