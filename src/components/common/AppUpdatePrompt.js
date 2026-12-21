import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, Modal, StyleSheet, Text, TouchableOpacity, View } from '../../theme/native';
import Icon from '../../theme/Icon';
import { checkForAppUpdate, dismissAppUpdate, openAppUpdate, UPDATE_REMINDER_DELAY } from '../../services/appUpdates';

const CHECK_INTERVAL = 60 * 60 * 1000;

export const AppUpdatePrompt = ({ enabled = true }) => {
  const [update, setUpdate] = useState(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState('');
  const lastCheck = useRef(null);
  const checking = useRef(false);
  const mounted = useRef(false);
  const handled = useRef(new Map());

  useEffect(() => {
    if (!enabled) { setUpdate(null); return undefined; }
    mounted.current = true;
    let active = true;
    const check = async () => {
      if (!active || AppState.currentState !== 'active' || checking.current ||
          (lastCheck.current !== null && Date.now() - lastCheck.current < CHECK_INTERVAL)) { return; }
      checking.current = true;
      lastCheck.current = Date.now();
      try {
        const available = await checkForAppUpdate();
        const handledAt = available ? handled.current.get(available.versionCode) : undefined;
        if (active && available && (handledAt === undefined || Date.now() - handledAt >= UPDATE_REMINDER_DELAY)) {
          setUpdate(available); setError('');
        }
      } finally { checking.current = false; }
    };
    const timer = setTimeout(check, 1500);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') { check(); }
    });
    return () => { active = false; mounted.current = false; clearTimeout(timer); subscription.remove(); };
  }, [enabled]);

  const later = useCallback(() => {
    if (!update || opening) { return; }
    handled.current.set(update.versionCode, Date.now());
    dismissAppUpdate(update.versionCode);
    setUpdate(null); setError('');
  }, [update, opening]);

  const open = async () => {
    if (opening || !update) { return; }
    setOpening(true); setError('');
    try {
      const opened = await openAppUpdate();
      if (opened) {
        handled.current.set(update.versionCode, Date.now());
        await dismissAppUpdate(update.versionCode);
        if (mounted.current) { setUpdate(null); }
      } else if (mounted.current) { setError('Unable to open Google Play. Please try again.'); }
    } finally { if (mounted.current) { setOpening(false); } }
  };

  return <Modal visible={enabled && Boolean(update)} transparent animationType="fade" onRequestClose={later}>
    <View style={styles.backdrop}>
      <View style={styles.card} accessibilityViewIsModal>
        <View style={styles.topRow}><Image source={require('../../../assets/kts-app-icon.png')} style={styles.logo} /><View style={styles.badge}><Icon name="download-outline" size={14} color="#D8B459" /><Text style={styles.badgeText}>NEW UPDATE</Text></View></View>
        <Text style={styles.title}>A better KTS Markets{ '\n' }is ready</Text>
        <Text style={styles.description}>A new version is available on Google Play. Update to get the latest features, improvements and fixes.</Text>
        <View style={styles.info}><Icon name="shield-check-outline" size={19} color="#D8B459" /><Text style={styles.infoText}>Update securely through Google Play</Text></View>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Update KTS Markets on Google Play" disabled={opening} onPress={open} style={styles.primary}>{opening ? <ActivityIndicator color="#0B0D10" /> : <><Text style={styles.primaryText}>Update now</Text><Icon name="arrow-top-right" size={19} color="#0B0D10" /></>}</TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" disabled={opening} onPress={later} style={styles.later}><Text style={styles.laterText}>Later</Text></TouchableOpacity>
      </View>
    </View>
  </Modal>;
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 400, borderRadius: 24, padding: 24, backgroundColor: '#15191D', borderWidth: 1, borderColor: '#30312A' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 26 }, logo: { width: 56, height: 56, borderRadius: 14 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 9, borderRadius: 20, backgroundColor: '#29271B' }, badgeText: { color: '#D8B459', fontSize: 9, letterSpacing: 1, fontWeight: '700' },
  title: { color: '#F0F2F4', fontSize: 26, fontWeight: '600', letterSpacing: -0.5, lineHeight: 34 }, description: { color: '#9AA4AF', fontSize: 14, lineHeight: 23, marginTop: 12 },
  info: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 22, paddingVertical: 15, borderTopWidth: 1, borderTopColor: '#242A30' }, infoText: { flex: 1, color: '#9AA4AF', fontSize: 12, lineHeight: 18 },
  primary: { marginTop: 12, minHeight: 52, backgroundColor: '#D8B459', borderRadius: 13, flexDirection: 'row', gap: 10, justifyContent: 'center', alignItems: 'center' }, primaryText: { color: '#0B0D10', fontSize: 15, fontWeight: '600' },
  later: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 }, laterText: { color: '#9AA4AF', fontSize: 14 }, error: { color: '#F06470', fontSize: 12, lineHeight: 18, marginTop: 8 },
});
