import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from '../../theme/native';
import { referralApi } from '../../api/referrals';

const C = { bg: '#0B0D10', card: '#15191D', border: '#242A30', gold: '#D8B459', white: '#FFF', muted: '#9AA4AF' };

export const PartnerApplicationScreen = ({ navigation }) => {
  const [context, setContext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ motivation: '', promotion_channel: '', estimated_clients: '', exness_registered_email: '' });

  const load = async () => {
    try { const response = await referralApi.getContext(); setContext(response.data?.data); }
    catch (error) { Alert.alert('Partner Program', error.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const submit = async () => {
    if (form.motivation.trim().length < 20 || !form.promotion_channel.trim() || !form.exness_registered_email.trim()) {
      Alert.alert('Incomplete application', 'Enter your Exness email, promotion channel and a short description.'); return;
    }
    setSubmitting(true);
    try {
      await referralApi.apply({ ...form, estimated_clients: form.estimated_clients ? Number(form.estimated_clients) : null });
      Alert.alert('Application submitted', 'Super Admin will arrange your Exness Sub-Agent setup and review the request.');
      await load();
    } catch (error) { Alert.alert('Unable to submit', error.message); }
    finally { setSubmitting(false); }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color={C.gold} /></View>;
  }
  const status = context?.application_status;
  return <ScrollView style={styles.container} contentContainerStyle={styles.content}>
    <TouchableOpacity onPress={() => navigation.goBack()}><Text style={styles.back}>‹ Back</Text></TouchableOpacity>
    <Text style={styles.title}>KTS Partner Program</Text>
    <Text style={styles.subtitle}>Approved partners receive Partner Mode, a unique KTS referral code and their verified Exness Sub-Agent link.</Text>

    {status ? <View style={styles.card}><Text style={styles.statusTitle}>APPLICATION {status.toUpperCase()}</Text><Text style={styles.subtitle}>{status === 'pending' ? 'Super Admin is reviewing your request and Exness setup.' : (context.application_admin_notes || 'Application reviewed.')}</Text></View> : null}
    {context?.can_apply_partner ? <View style={styles.card}>
      <TextInput style={styles.input} placeholder="Exness registered email" placeholderTextColor={C.muted} keyboardType="email-address" autoCapitalize="none" value={form.exness_registered_email} onChangeText={value => setForm({ ...form, exness_registered_email: value })} />
      <TextInput style={styles.input} placeholder="Promotion channel (WhatsApp, YouTube, etc.)" placeholderTextColor={C.muted} value={form.promotion_channel} onChangeText={value => setForm({ ...form, promotion_channel: value })} />
      <TextInput style={styles.input} placeholder="Estimated clients per month (optional)" placeholderTextColor={C.muted} keyboardType="number-pad" value={form.estimated_clients} onChangeText={value => setForm({ ...form, estimated_clients: value.replace(/[^0-9]/g, '') })} />
      <TextInput style={[styles.input, styles.textarea]} placeholder="How will you promote KTS?" placeholderTextColor={C.muted} multiline value={form.motivation} onChangeText={value => setForm({ ...form, motivation: value })} />
      <TouchableOpacity style={styles.button} disabled={submitting} onPress={submit}><Text style={styles.buttonText}>{submitting ? 'SUBMITTING...' : 'APPLY AS KTS PARTNER'}</Text></TouchableOpacity>
    </View> : !status ? <View style={styles.card}><Text style={styles.statusTitle}>NOT ELIGIBLE</Text><Text style={styles.subtitle}>Users assigned through a company partner cannot apply to become another KTS Partner.</Text></View> : null}
  </ScrollView>;
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingTop: 54, paddingBottom: 132 },
  center: { flex: 1, backgroundColor: C.bg, justifyContent: 'center' },
  back: { color: C.gold, fontSize: 17, marginBottom: 20 },
  title: {
    color: '#F0F2F4',
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: C.muted,
    marginTop: 8,
    fontSize: 13,
    lineHeight: 21,
  },
  card: {
    marginTop: 22,
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 20,
  },
  statusTitle: { color: C.gold, fontWeight: '600', letterSpacing: 0.3 },
  input: {
    color: C.white,
    borderRadius: 11,
    paddingHorizontal: 14,
    minHeight: 52,
    marginBottom: 12,
    borderColor: '#303940',
    borderWidth: 0,
    backgroundColor: '#0F1419',
  },
  textarea: { height: 110, textAlignVertical: 'top', paddingTop: 14 },
  button: { backgroundColor: C.gold, borderRadius: 12, padding: 15, alignItems: 'center' },
  buttonText: {
    color: '#0B0D10',
    fontWeight: '500',
  },
});
