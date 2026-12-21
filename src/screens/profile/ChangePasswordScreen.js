import { PageIntro } from '../../components/common/PageIntro';
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Alert, ActivityIndicator } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING } from '../../theme/spacing';
import { Button } from '../../components/common/Button';
import client from '../../api/client';

export const ChangePasswordScreen = ({ navigation }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'All fields are required');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      await client.put('/change-password', { current_password: currentPassword, password: newPassword, password_confirmation: confirmPassword });
      Alert.alert('Success', 'Password changed successfully', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <PageIntro eyebrow="ACCOUNT SECURITY" title="Update your password" description="Use a strong password to keep your KTS account secure." icon="lock-outline" />

      <Text style={styles.label}>Current Password</Text>
      <TextInput style={styles.input} value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry placeholder="Enter current password" placeholderTextColor={COLORS.grey} />

      <Text style={styles.label}>New Password</Text>
      <TextInput style={styles.input} value={newPassword} onChangeText={setNewPassword} secureTextEntry placeholder="Enter new password" placeholderTextColor={COLORS.grey} />

      <Text style={styles.label}>Confirm New Password</Text>
      <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry placeholder="Confirm new password" placeholderTextColor={COLORS.grey} />

      <Button title={loading ? 'Changing...' : 'Change Password'} onPress={handleSubmit} disabled={loading} style={styles.btn} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  content: {
    paddingTop: 16,
    padding: 20,
    paddingBottom: 132,
  },
  title: {
    ...TYPOGRAPHY.h2,
    marginBottom: SPACING.sm,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '600',
    color: '#F0F2F4',
    letterSpacing: -0.4,
  },
  subtitle: {
    ...TYPOGRAPHY.body2,
    color: '#87939D',
    lineHeight: 21,
    marginTop: 6,
    marginBottom: 28,
  },
  label: {
    ...TYPOGRAPHY.caption,
    textTransform: 'none',
    letterSpacing: 0,
    marginBottom: 9,
    fontSize: 11,
    color: '#8D99A3',
    fontWeight: '400',
    marginTop: 10,
  },
  input: {
    color: COLORS.white,
    ...TYPOGRAPHY.body1,
    borderColor: '#303940',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 10,
    fontSize: 13,
    padding: 14,
    minHeight: 48,
  },
  btn: {
    marginTop: 26,
  },
});
