import { PageIntro } from '../../components/common/PageIntro';
import React, { useState } from 'react';
import { Text, StyleSheet, ScrollView, TextInput, Alert } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING } from '../../theme/spacing';
import { Button } from '../../components/common/Button';
import client from '../../api/client';

export const ChangeSecurityCodeScreen = ({ navigation }) => {
  const [currentCode, setCurrentCode] = useState('');
  const [newCode, setNewCode] = useState('');
  const [confirmCode, setConfirmCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!currentCode || !newCode || !confirmCode) {
      Alert.alert('Error', 'All fields are required');
      return;
    }
    if (newCode !== confirmCode) {
      Alert.alert('Error', 'Security codes do not match');
      return;
    }
    if (!/^[A-Z0-9]{8}$/.test(newCode) || !/^[A-Z0-9]{8}$/.test(currentCode)) {
      Alert.alert('Error', 'Security codes must be exactly 8 letters or numbers');
      return;
    }
    setLoading(true);
    try {
      await client.put('/change-security-code', {
        current_security_code: currentCode,
        new_security_code: newCode,
      });
      Alert.alert('Success', 'Security code changed successfully', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to change security code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <PageIntro eyebrow="ACCOUNT SECURITY" title="Update your security code" description="Choose a new 8-character code for your account." icon="shield-key-outline" />

      <Text style={styles.label}>Current Security Code</Text>
      <TextInput
        style={styles.input}
        value={currentCode}
        onChangeText={(t) => setCurrentCode(t.replace(/[^a-z0-9]/gi, '').toUpperCase())}
        autoCapitalize="characters"
        maxLength={8}
        secureTextEntry
        placeholder="Enter current code"
        placeholderTextColor={COLORS.grey}
      />

      <Text style={styles.label}>New Security Code</Text>
      <TextInput
        style={styles.input}
        value={newCode}
        onChangeText={(t) => setNewCode(t.replace(/[^a-z0-9]/gi, '').toUpperCase())}
        autoCapitalize="characters"
        maxLength={8}
        secureTextEntry
        placeholder="Enter new 8-character code"
        placeholderTextColor={COLORS.grey}
      />

      <Text style={styles.label}>Confirm New Security Code</Text>
      <TextInput
        style={styles.input}
        value={confirmCode}
        onChangeText={(t) => setConfirmCode(t.replace(/[^a-z0-9]/gi, '').toUpperCase())}
        autoCapitalize="characters"
        maxLength={8}
        secureTextEntry
        placeholder="Confirm new code"
        placeholderTextColor={COLORS.grey}
      />

      <Button title={loading ? 'Changing...' : 'Change Security Code'} onPress={handleSubmit} disabled={loading} style={styles.btn} />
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
