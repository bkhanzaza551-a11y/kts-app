import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, Alert } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';
import { SPACING } from '../../theme/spacing';
import { TYPOGRAPHY } from '../../theme/typography';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { authApi } from '../../api/auth';

export const ResetPasswordScreen = ({ navigation, route }) => {
  const email = route?.params?.email || '';
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!email || !/^\d{6}$/.test(otp)) {
      Alert.alert('Invalid OTP', 'Enter the 6-digit reset OTP sent to your email.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Weak Password', 'Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmation) {
      Alert.alert('Password Mismatch', 'The new passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword({
        email,
        otp,
        password,
        password_confirmation: confirmation,
      });
      Alert.alert('Password Reset', 'Your password has been changed successfully.', [
        { text: 'Sign In', onPress: () => navigation.popToTop() },
      ]);
    } catch (error) {
      Alert.alert('Reset Failed', error.message || 'Unable to reset your password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.content}>
        <Text style={styles.title}>Create New Password</Text>
        <Text style={styles.subtitle}>Enter the 6-digit OTP sent to {email} and choose a new password.</Text>
        <Input
          label="Reset OTP"
          value={otp}
          onChangeText={(value) => setOtp(value.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          maxLength={6}
          icon="key-outline"
        />
        <Input label="New Password" value={password} onChangeText={setPassword} secureTextEntry icon="lock-outline" />
        <Input label="Confirm Password" value={confirmation} onChangeText={setConfirmation} secureTextEntry icon="lock-check-outline" />
        <Button title="RESET PASSWORD" onPress={handleReset} loading={loading} />
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  content: { flex: 1, justifyContent: 'center', gap: SPACING.md, padding: 24 },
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
    marginBottom: SPACING.md,
    fontSize: 12,
    lineHeight: 21,
    color: '#8997A3',
  },
});
