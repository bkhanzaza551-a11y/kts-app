import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Linking, RefreshControl } from 'react-native';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from '../../theme/native';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS } from '../../theme/darkTheme';
import { useContentInsets } from '../../hooks/useContentInsets';
import client from '../../api/client';

const dollars = cents => '$' + (cents / 100).toFixed(2) + ' USD';
const statuses = {
  pending: 'In review',
  processing: 'Payout in progress',
  paid: 'Paid',
  rejected: 'Rejected',
};

export const TradingRewardScreen = () => {
  const insets = useContentInsets();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [account, setAccount] = useState('');
  const [server, setServer] = useState('');
  const [email, setEmail] = useState('');
  const requestSequence = useRef(0);
  const submitting = useRef(false);
  const reward = data?.reward;
  const latest = reward?.withdrawals[0];
  const watchStatus = data?.real_account_status === 'pending'
    || latest?.status === 'pending' || latest?.status === 'processing';

  const refresh = useCallback(async (silent = false) => {
    const sequence = ++requestSequence.current;
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const result = await client.get('/trading-reward');
      if (requestSequence.current === sequence) setData(result.data.data);
    } catch {
      if (!silent && requestSequence.current === sequence) {
        setError('Could not load trading rewards. Pull down to retry.');
      }
    } finally {
      if (requestSequence.current === sequence) setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  useFocusEffect(useCallback(() => {
    if (!watchStatus) return undefined;
    const timer = setInterval(() => {
      if (!submitting.current) refresh(true);
    }, 20000);
    return () => clearInterval(timer);
  }, [refresh, watchStatus]));

  const submit = async (path, payload) => {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await client.post(path, payload);
      setNotice(response.data.message);
      await refresh();
    } catch (requestError) {
      const response = requestError.response?.data;
      setError(Object.values(response?.errors ?? {})[0]?.[0] || response?.message || requestError.message || 'Request failed. Please try again.');
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  const submitAccount = () => {
    if (!/^\d{4,20}$/.test(account.trim()) || !server.trim() || !email.trim()) {
      setError('Enter your MT5 account number, server name and Exness email.');
      return;
    }
    submit('/trading-reward/account', {
      exness_account_number: account.trim(),
      account_server: server.trim(),
      demo_email: email.trim(),
    });
  };

  const canWithdraw = reward && (!latest || latest.status === 'rejected');

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
    >
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {notice ? <Text accessibilityLiveRegion="polite" style={styles.text}>{notice}</Text> : null}
      {!data && loading ? <ActivityIndicator color={COLORS.gold} /> : null}
      {reward ? (
        <>
          <View style={styles.card}>
            <Text style={styles.title}>Trading reward</Text>
            <Text style={styles.amount}>{dollars(reward.amount_cents)}</Text>
            <Text style={styles.text}>MT5 {reward.account_number} · {reward.account_server}</Text>
            <Text style={styles.text}>{latest ? statuses[latest.status] : 'Available to request'}</Text>
            {canWithdraw ? (
              <TouchableOpacity accessibilityRole="button" style={styles.button} disabled={saving}
                onPress={() => submit('/trading-reward/withdraw')}>
                <Text style={styles.buttonText}>{saving ? 'Submitting…' : 'Request withdrawal'}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          {reward.withdrawals.length > 0 ? (
            <View style={styles.card}>
              <Text style={styles.title}>Withdrawal history</Text>
              {reward.withdrawals.map(item => (
                <View key={item.id} style={styles.history}>
                  <Text style={styles.text}>#{item.id} · {statuses[item.status]}</Text>
                  {item.rejection_reason ? <Text style={styles.text}>{item.rejection_reason}</Text> : null}
                </View>
              ))}
            </View>
          ) : null}
        </>
      ) : null}
      {!reward && data?.offer_available ? (
        <View style={styles.card}>
          <Text style={styles.title}>Real account reward</Text>
          <Text style={styles.amount}>{dollars(data.offer_amount_cents)}</Text>
          <Text style={styles.text}>Open a real Exness account with the KTS link. Submit its MT5 details for verification and approval.</Text>
          {data.referral_link?.startsWith('https://') ? (
            <TouchableOpacity accessibilityRole="link" onPress={() => Linking.openURL(data.referral_link)
              .catch(() => setError('Could not open the Exness link.'))}>
              <Text style={styles.link}>Open KTS Exness link</Text>
            </TouchableOpacity>
          ) : null}
          {data.real_account_status === 'pending' ? (
            <Text style={styles.text}>Your real account is under review.</Text>
          ) : (
            <>
              <TextInput accessibilityLabel="MT5 account number" placeholder="MT5 account number"
                placeholderTextColor={COLORS.grey} keyboardType="number-pad" maxLength={20}
                style={styles.input} value={account} onChangeText={setAccount} />
              <TextInput accessibilityLabel="MT5 server name" placeholder="MT5 server name"
                placeholderTextColor={COLORS.grey} autoCapitalize="none" maxLength={100}
                style={styles.input} value={server} onChangeText={setServer} />
              <TextInput accessibilityLabel="Exness registered email" placeholder="Exness registered email"
                placeholderTextColor={COLORS.grey} autoCapitalize="none" keyboardType="email-address" maxLength={255}
                style={styles.input} value={email} onChangeText={setEmail} />
              <TouchableOpacity accessibilityRole="button" style={styles.button} disabled={saving} onPress={submitAccount}>
                <Text style={styles.buttonText}>{saving ? 'Submitting…' : 'Submit real account'}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      ) : null}
      {data && !reward && !data.offer_available ? (
        <Text style={styles.text}>{data.real_account_status === 'pending'
          ? 'Your real account is under review. The reward offer is currently unavailable.'
          : 'No trading reward is currently available for your account.'}</Text>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14 },
  card: { borderWidth: 1, borderColor: COLORS.grey, borderRadius: 16, padding: 16, gap: 12 },
  title: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  amount: { color: COLORS.gold, fontSize: 28, fontWeight: '700' },
  text: { color: COLORS.white, lineHeight: 21 },
  link: { color: COLORS.gold, fontWeight: '700', paddingVertical: 6 },
  error: { color: '#EF4444', lineHeight: 21 },
  input: { color: COLORS.white, borderWidth: 1, borderColor: COLORS.grey, borderRadius: 10, padding: 12 },
  button: { backgroundColor: COLORS.gold, borderRadius: 10, padding: 13, alignItems: 'center' },
  buttonText: { color: '#171205', fontWeight: '700' },
  history: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.grey, paddingTop: 10 },
});
