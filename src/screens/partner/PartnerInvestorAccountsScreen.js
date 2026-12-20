import React, { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { referralApi } from '../../api/referrals';

const C = { bg: '#0B0D10', card: '#15191D', line: '#242A30', text: '#F0F2F4', muted: '#9AA4AF', gold: '#D8B459' };

const Heading = ({ navigation, title, subtitle }) => <>
  <TouchableOpacity accessibilityLabel="Go back" onPress={() => navigation.goBack()} style={s.back}><Icon name="arrow-left" size={24} color={C.text} /></TouchableOpacity>
  <Text style={s.eyebrow}>KTS MARKETS / INVESTOR ACCESS</Text>
  <Text style={s.title}>{title}</Text><Text style={s.subtitle}>{subtitle}</Text>
</>;

const PartnerAvatar = ({ name }) => <View style={s.avatar}><Text style={s.avatarText}>{String(name || 'P').trim().charAt(0).toUpperCase()}</Text></View>;

const AccountCard = ({ account }) => {
  return <View style={s.card}>
    <View style={s.row}><PartnerAvatar name={account.user_name || account.partner_name} /><View style={s.identity}><Text style={s.name}>{account.user_name || account.partner_name}</Text><Text style={s.small}>Exness · Read-only investor account</Text></View><Icon name="shield-key-outline" size={20} color={C.gold} /></View>
    <View style={s.divider} />
    <Text style={s.label}>EXNESS ID</Text><Text selectable style={s.login}>{account.mt5_login}</Text>
    <Text style={s.label}>SERVER NAME</Text><Text selectable style={s.value}>{account.mt5_server}</Text>
    <Text style={s.small}>Investor passwords are encrypted and available only to authorized admins.</Text>
  </View>;
};

export const PartnerInvestorAccountsScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const listRequest = useRef(0);
  const load = useCallback(async (next = 1) => {
    const request = ++listRequest.current;
    setBusy(true); setError('');
    try {
      const response = await referralApi.getInvestorAccounts(next);
      const result = response.data.data;
      if (request !== listRequest.current) { return; }
      setAccounts(previous => next === 1 ? result.data : [...new Map([...previous, ...result.data].map(item => [item.id, item])).values()]);
      setPage(result.current_page); setHasMore(result.current_page < result.last_page);
    } catch (e) { if (request === listRequest.current) { setError(e.message || 'Unable to load partner accounts.'); } }
    finally { if (request === listRequest.current) { setLoading(false); setRefreshing(false); setBusy(false); } }
  }, []);
  useFocusEffect(useCallback(() => { setLoading(true); load(); return () => { listRequest.current += 1; setAccounts([]); }; }, [load]));
  return <ScrollView style={s.container} contentContainerStyle={[s.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 120 }]} refreshControl={<RefreshControl refreshing={refreshing} tintColor={C.gold} onRefresh={() => { setRefreshing(true); load(); }} />}>
    <Heading navigation={navigation} title="Investor accounts" subtitle="View Exness IDs and server names shared by KTS users." />
    <View style={s.notice}><Icon name="shield-check-outline" color={C.gold} size={20} /><Text style={s.noticeText}>Investor passwords stay encrypted and are never shown to other app users.</Text></View>
    <TouchableOpacity style={s.primary} onPress={() => navigation.navigate('PartnerInvestorAccountForm')}><Text style={s.primaryText}>Add or update my investor details</Text></TouchableOpacity>
    {loading ? <ActivityIndicator color={C.gold} style={s.loader} /> : null}
    {error ? <View style={s.card}><Text style={s.subtitle}>{error}</Text><TouchableOpacity disabled={busy} onPress={() => load()} style={s.secondary}><Text style={s.gold}>Try again</Text></TouchableOpacity></View> : null}
    {!loading && !error && !accounts.length ? <View style={s.empty}><Icon name="account-group-outline" color={C.gold} size={38} /><Text style={s.name}>No accounts shared yet</Text><Text style={s.subtitle}>Accounts will appear here when active users share their investor details.</Text></View> : null}
    {accounts.map(account => <AccountCard key={account.id} account={account} />)}
    {hasMore ? <TouchableOpacity disabled={busy} onPress={() => load(page + 1)} style={s.secondary}>{busy ? <ActivityIndicator color={C.gold} /> : <Text style={s.gold}>Load more accounts</Text>}</TouchableOpacity> : null}
  </ScrollView>;
};

export const PartnerInvestorAccountFormScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState({ mt5_login: '', mt5_server: '', investor_password: '' });
  const [existing, setExisting] = useState(false);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const formRequest = useRef(0);
  const load = useCallback(async () => {
    const request = ++formRequest.current;
    setLoading(true); setReady(false);
    try {
      const result = await referralApi.getOwnInvestorAccount();
      const data = result.data.data;
      if (request !== formRequest.current) { return; }
      setExisting(Boolean(data)); setForm({ mt5_login: data?.mt5_login || '', mt5_server: data?.mt5_server || '', investor_password: '' }); setReady(true);
    } catch (e) { if (request === formRequest.current) { Alert.alert('Investor account', e.message || 'Unable to load account.'); } }
    finally { if (request === formRequest.current) { setLoading(false); } }
  }, []);
  useFocusEffect(useCallback(() => { load(); return () => { formRequest.current += 1; setReady(false); setBusy(false); setForm({ mt5_login: '', mt5_server: '', investor_password: '' }); setConsent(false); }; }, [load]));
  const save = async () => {
    if (!/^\d{1,32}$/.test(form.mt5_login) || !form.mt5_server.trim() || (!existing && !form.investor_password) || !consent) {
      Alert.alert('Check your details', 'Enter your Exness ID, server name and investor password, then confirm.'); return;
    }
    setBusy(true);
    const request = formRequest.current;
    try {
      await referralApi.saveInvestorAccount({ ...form, mt5_server: form.mt5_server.trim(), share_consent: true });
      if (request !== formRequest.current) { return; }
      setForm(previous => ({ ...previous, investor_password: '' })); setExisting(true); setConsent(false);
      Alert.alert('Account shared', 'Your investor account is now visible to all signed-in KTS users.');
    } catch (e) { if (request === formRequest.current) { Alert.alert('Unable to save', e.message || 'Please try again.'); } }
    finally { if (request === formRequest.current) { setBusy(false); } }
  };
  const remove = () => Alert.alert('Remove shared account?', 'Your investor details will be removed from Partner accounts.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: async () => {
    setBusy(true);
    try { await referralApi.removeInvestorAccount(); setExisting(false); setForm({ mt5_login: '', mt5_server: '', investor_password: '' }); setConsent(false); }
    catch (e) { Alert.alert('Unable to remove', e.message); }
    finally { setBusy(false); }
  } }]);
  return <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40 }]}>
    <Heading navigation={navigation} title="Your investor details" subtitle="Add your Exness ID, server name and read-only investor password." />
    <View style={s.notice}><Icon name="lock-outline" color={C.gold} size={22} /><Text style={s.noticeText}>Enter your MT5 investor password only. Never enter your trading / master password. The app does not verify the password type with MT5.</Text></View>
    {loading ? <ActivityIndicator color={C.gold} style={s.loader} /> : !ready ? <TouchableOpacity style={s.secondary} onPress={load}><Text style={s.gold}>Retry</Text></TouchableOpacity> : <View style={s.card}>
      <Text style={s.name}>MetaTrader 5 details</Text>
      <Text style={s.fieldLabel}>Exness ID</Text><TextInput accessibilityLabel="Exness ID" style={s.input} keyboardType="number-pad" editable={!busy} maxLength={32} value={form.mt5_login} onChangeText={v => setForm({ ...form, mt5_login: v.replace(/\D/g, '') })} placeholder="e.g. 12345678" placeholderTextColor={C.muted} />
      <Text style={s.fieldLabel}>Server name</Text><TextInput accessibilityLabel="Server name" style={s.input} editable={!busy} maxLength={120} autoCapitalize="none" autoCorrect={false} value={form.mt5_server} onChangeText={v => setForm({ ...form, mt5_server: v })} placeholder="e.g. Exness-MT5Real" placeholderTextColor={C.muted} />
      <Text style={s.fieldLabel}>Investor password</Text><TextInput accessibilityLabel="Investor password" style={s.input} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={255} value={form.investor_password} onChangeText={v => setForm({ ...form, investor_password: v })} placeholder={existing ? 'Leave blank to keep current password' : 'Read-only investor password'} placeholderTextColor={C.muted} />
      <View style={s.consent}><Switch accessibilityLabel="Confirm investor details" value={consent} disabled={busy} onValueChange={setConsent} trackColor={{ false: C.line, true: '#776339' }} thumbColor={consent ? C.gold : C.muted} /><Text style={s.noticeText}>I confirm this is my read-only investor password. My Exness ID and server name may be listed in the app; the password is encrypted and admin-only.</Text></View>
      <TouchableOpacity disabled={busy || !consent} style={[s.primary, (!consent || busy) && s.disabled]} onPress={save}>{busy ? <ActivityIndicator color={C.bg} /> : <Text style={s.primaryText}>{existing ? 'Update shared account' : 'Share investor account'}</Text>}</TouchableOpacity>
      {existing ? <TouchableOpacity disabled={busy} style={s.secondary} onPress={remove}><Text style={s.danger}>Remove shared account</Text></TouchableOpacity> : null}
    </View>}
    <TouchableOpacity style={s.secondary} onPress={() => navigation.navigate('PartnerInvestorAccounts')}><Text style={s.gold}>View investor accounts</Text><Icon name="arrow-top-right" color={C.gold} size={18} /></TouchableOpacity>
  </ScrollView></KeyboardAvoidingView>;
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg }, content: { padding: 20 }, back: { alignSelf: 'flex-start', padding: 8, marginLeft: -8, marginBottom: 18 },
  eyebrow: { color: C.gold, fontSize: 10, letterSpacing: 1.6, marginBottom: 10 }, title: { color: C.text, fontSize: 28, fontWeight: '600', letterSpacing: -0.6 },
  subtitle: { color: C.muted, fontSize: 14, lineHeight: 22, marginTop: 8 }, notice: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 14, padding: 16, marginTop: 22 },
  noticeText: { flex: 1, color: C.muted, fontSize: 12, lineHeight: 19 }, card: { backgroundColor: C.card, borderRadius: 18, borderColor: C.line, borderWidth: 1, padding: 20, marginTop: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, identity: { flex: 1 }, name: { color: C.text, fontSize: 17, fontWeight: '600' }, small: { color: C.muted, fontSize: 11, lineHeight: 17, marginTop: 5 },
  divider: { height: 1, backgroundColor: C.line, marginVertical: 18 }, label: { fontSize: 10, letterSpacing: 1, color: C.muted, marginBottom: 5 }, login: { color: C.text, fontSize: 28, fontWeight: '500', marginBottom: 18 },
  value: { color: C.text, fontSize: 15, lineHeight: 23 }, passwordRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 18, marginTop: 18, marginBottom: 14, gap: 10 },
  reveal: { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 10, borderRadius: 10, backgroundColor: '#25251D' }, gold: { color: C.gold, fontSize: 13, fontWeight: '500' },
  secondary: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, padding: 16, marginTop: 12 }, empty: { alignItems: 'center', paddingVertical: 48, gap: 12 }, loader: { marginVertical: 40 },
  fieldLabel: { color: C.muted, fontSize: 12, marginTop: 22, marginBottom: 9 }, input: { backgroundColor: C.bg, color: C.text, borderColor: C.line, borderWidth: 1, borderRadius: 12, padding: 14, minHeight: 52 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2B2A22', borderWidth: 1, borderColor: '#45402F' }, avatarText: { color: C.gold, fontSize: 17, fontWeight: '700' },
  consent: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 22 }, primary: { backgroundColor: C.gold, borderRadius: 12, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: C.bg, fontWeight: '600', fontSize: 14 }, disabled: { opacity: 0.45 }, danger: { color: '#F06470', fontSize: 13 },
});
