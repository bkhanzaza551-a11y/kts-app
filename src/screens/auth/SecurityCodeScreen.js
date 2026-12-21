import Icon from '../../theme/Icon';
import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity } from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING } from '../../theme/spacing';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { verifySecurityCode, cancelSecurityChallenge, clearError } from '../../store/authSlice';

export const SecurityCodeScreen = ({ navigation }) => {
  const [code, setCode] = useState('');
  const dispatch = useDispatch();
  const { isLoading, error, securityChallengeToken } = useSelector(s => s.auth);

  const handleVerify = () => {
    if (code.length === 8) {
      dispatch(verifySecurityCode({
        security_code: code,
        challenge_token: securityChallengeToken,
      }));
    }
  };

  const handleBackToLogin = () => {
    dispatch(cancelSecurityChallenge());
    navigation.replace('Login');
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Icon name="shield-lock-outline" size={30} color={COLORS.gold} style={styles.emoji} />
          <Text style={styles.title}>Security Code</Text>
          <Text style={styles.subtitle}>Enter your security code to continue</Text>
        </View>

        {error && <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>}

        <Input label="Security Code" value={code} onChangeText={(value) => {
          setCode(value.replace(/[^a-z0-9]/gi, '').toUpperCase());
          dispatch(clearError());
        }}
          placeholder="Enter 8-character code" secureTextEntry icon="lock-outline" autoCapitalize="characters" maxLength={8} />

        <Button title="Verify" onPress={handleVerify} loading={isLoading} disabled={code.length !== 8} />
        <TouchableOpacity style={styles.backLink} onPress={handleBackToLogin} disabled={isLoading}>
          <Text style={styles.backLinkText}>Use a different account</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  content: { flex: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 40 },
  emoji: { fontSize: 30, marginBottom: 20 },
  title: {
    ...TYPOGRAPHY.h2,
    color: '#F0F2F4',
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '500',
    letterSpacing: -0.5,
  },
  subtitle: {
    ...TYPOGRAPHY.body2,
    marginTop: 8,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 21,
    color: '#8997A3',
  },
  errorBox: {
    backgroundColor: 'rgba(255,23,68,0.1)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.red,
  },
  errorText: { ...TYPOGRAPHY.body3, color: COLORS.red, textAlign: 'center' },
  backLink: { marginTop: 20, padding: 10, alignSelf: 'center' },
  backLinkText: { ...TYPOGRAPHY.body3, color: COLORS.primary, fontWeight: '700' },
});
