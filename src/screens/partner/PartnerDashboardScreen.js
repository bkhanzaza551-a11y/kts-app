import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, RefreshControl, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from '../../theme/native';
import Icon from '../../theme/Icon';
import { useDispatch } from 'react-redux';
import { referralApi } from '../../api/referrals';
import { logout } from '../../store/authSlice';
import { useAppTheme } from '../../context/ThemeContext';

const COLORS = { bg: '#0B0D10', card: '#15191D', border: '#242A30', gold: '#D8B459', white: '#F0F2F4', muted: '#9AA4AF', green: '#20C77A' };

export const PartnerDashboardScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { preference, setMode } = useAppTheme();
  const nextTheme = preference === 'system' ? 'light' : preference === 'light' ? 'dark' : 'system';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await referralApi.getPartnerDashboard();
      setData(response.data?.data);
    } catch (error) {
      Alert.alert('Partner Dashboard', error.message || 'Unable to load partner data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color={COLORS.gold} size="large" /></View>;
  }
  if (!data) {
    return <View style={styles.center}>
      <Text style={styles.muted}>Partner dashboard is unavailable.</Text>
      <TouchableOpacity style={styles.primaryBtn} onPress={() => { setLoading(true); load(); }}><Text style={styles.primaryText}>TRY AGAIN</Text></TouchableOpacity>
      <TouchableOpacity style={styles.secondaryBtn} onPress={() => dispatch(logout())}><Text style={styles.secondaryText}>LOG OUT</Text></TouchableOpacity>
    </View>;
  }

  const shareInvite = () => Share.share({
    title: 'Join KTS Markets',
    message: `Join KTS Markets using my referral code ${data.partner.referral_code}\n${data.invite_link}`,
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={COLORS.gold} onRefresh={() => { setRefreshing(true); load(); }} />}>
      <View style={styles.header}>
        <View style={{flex: 1, marginRight: 12}}><Text style={styles.eyebrow}>KTS PARTNER MODE</Text><Text style={styles.title}>Welcome, {data.partner.name}</Text></View>
        <TouchableOpacity accessibilityLabel={'Appearance: ' + preference + '. Switch to ' + nextTheme} onPress={() => setMode(nextTheme)} style={styles.iconBtn}><Icon name={preference === 'system' ? 'theme-light-dark' : preference === 'light' ? 'white-balance-sunny' : 'weather-night'} color={COLORS.gold} size={22} /></TouchableOpacity>
        <TouchableOpacity accessibilityLabel="Log out" onPress={() => dispatch(logout())} style={styles.iconBtn}><Icon name="logout" color={COLORS.white} size={22} /></TouchableOpacity>
      </View>

      <View style={styles.hero}>
        <Text style={styles.label}>YOUR REFERRAL CODE</Text>
        <Text style={styles.code}>{data.partner.referral_code}</Text>
        <Text style={styles.muted}>Share your KTS Play Store invite link. New users will be permanently assigned to you.</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={shareInvite}><Icon name="share-variant" size={20} color="#0B0D10" /><Text style={styles.primaryText}>Share KTS Invite Link</Text></TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => Linking.openURL(data.partner.exness_referral_link)}><Icon name="open-in-new" size={19} color={COLORS.gold} /><Text style={styles.secondaryText}>Open My Exness Partner Link</Text></TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.navigate('PartnerInvestorAccountForm')}><Icon name="shield-account-outline" size={20} color={COLORS.gold} /><Text style={styles.secondaryText}>Manage MT5 Investor Account</Text></TouchableOpacity>
      <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.navigate('PartnerInvestorAccounts')}><Icon name="account-group-outline" size={20} color={COLORS.gold} /><Text style={styles.secondaryText}>View Partner Accounts</Text></TouchableOpacity>

      <View style={styles.statsRow}>
        <View style={styles.stat}><Text style={styles.statValue}>{data.stats.total_referrals}</Text><Text style={styles.statLabel}>Total Users</Text></View>
        <View style={styles.stat}><Text style={styles.statValue}>{data.stats.verified_accounts}</Text><Text style={styles.statLabel}>Verified</Text></View>
        <View style={styles.stat}><Text style={styles.statValue}>{data.stats.pending_accounts}</Text><Text style={styles.statLabel}>Pending</Text></View>
      </View>

      <Text style={styles.sectionTitle}>My Referred Users</Text>
      <View style={styles.listCard}>
        {data.referrals.length === 0 ? <Text style={[styles.muted, styles.empty]}>No referred users yet. Share your invite link to get started.</Text> : data.referrals.map((user, index) => (
          <View key={user.id} style={[styles.userRow, index < data.referrals.length - 1 && styles.rowBorder]}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{user.name?.charAt(0)?.toUpperCase()}</Text></View>
            <View style={styles.userInfo}><Text style={styles.userName}>{user.name}</Text><Text style={styles.userEmail}>{user.email}</Text></View>
            <Text style={[styles.status, user.account_status === 'approved' || user.account_status === 'linked' ? styles.statusOk : null]}>{user.account_status.replace('_', ' ').toUpperCase()}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.footer}>Commissions and Sub-Agent rewards are managed by Exness under your approved partnership arrangement.</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingTop: 54, paddingBottom: 132 },
  center: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  eyebrow: { color: COLORS.gold, fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  title: {
    marginTop: 4,
    color: '#F0F2F4',
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  iconBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 11,
    borderRadius: 12,
  },
  hero: {
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 20,
  },
  label: {
    color: '#87939D',
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'none',
    letterSpacing: 0,
  },
  code: {
    color: COLORS.gold,
    marginVertical: 8,
    fontSize: 26,
    fontWeight: '500',
  },
  muted: { color: COLORS.muted, lineHeight: 20 },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: COLORS.gold,
    padding: 14,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  primaryText: { color: '#0B0D10', fontWeight: '600' },
  secondaryBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.gold,
    padding: 13,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryText: { color: COLORS.gold, fontWeight: '500' },
  statsRow: { flexDirection: 'row', gap: 10, marginVertical: 20 },
  stat: {
    flex: 1,
    alignItems: 'center',
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 14,
  },
  statValue: {
    color: COLORS.white,
    fontSize: 23,
    fontWeight: '400',
  },
  statLabel: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  sectionTitle: {
    color: COLORS.white,
    marginBottom: 10,
    fontSize: 16,
    fontWeight: '500',
  },
  listCard: {
    borderColor: COLORS.border,
    overflow: 'hidden',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
  },
  userRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2B2A18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: COLORS.gold, fontWeight: '900' },
  userInfo: { flex: 1, marginLeft: 11 },
  userName: { color: COLORS.white, fontWeight: '700' },
  userEmail: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  status: { color: '#F3B64C', fontSize: 9, fontWeight: '900' },
  statusOk: { color: COLORS.green },
  empty: { padding: 22, textAlign: 'center' },
  footer: { color: '#69737D', textAlign: 'center', fontSize: 11, lineHeight: 17, marginTop: 18 },
});
