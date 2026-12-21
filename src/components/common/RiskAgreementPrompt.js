import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from '../../theme/native';
import Icon from '../../theme/Icon';
import { acceptRiskAgreement, getRiskAgreementStatus } from '../../api/riskAgreement';

export const RiskAgreementPrompt = ({ enabled = true }) => {
  const [agreement, setAgreement] = useState(null);
  const [required, setRequired] = useState(false);
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(true);

  const loadStatus = useCallback(async () => {
    if (!enabled) { return; }
    setLoading(true);
    setError('');
    try {
      const status = await getRiskAgreementStatus();
      if (!mounted.current) { return; }
      setAgreement(status.agreement || null);
      setRequired(Boolean(status.required && status.agreement));
      setChecked(false);
    } catch (e) {
      if (mounted.current) { setError(e.message || 'Unable to load the agreement. Please try again.'); }
    } finally {
      if (mounted.current) { setLoading(false); }
    }
  }, [enabled]);

  useEffect(() => {
    mounted.current = true;
    if (enabled) { loadStatus(); } else {
      setAgreement(null);
      setRequired(false);
      setChecked(false);
      setError('');
    }
    return () => { mounted.current = false; };
  }, [enabled, loadStatus]);

  const confirm = async () => {
    if (!agreement || !checked || submitting) { return; }
    setSubmitting(true);
    setError('');
    try {
      await acceptRiskAgreement(agreement);
      if (mounted.current) {
        setRequired(false);
        setAgreement(null);
        setChecked(false);
      }
    } catch (e) {
      if (mounted.current) { setError(e.message || 'Confirmation failed. Please try again.'); }
    } finally {
      if (mounted.current) { setSubmitting(false); }
    }
  };

  const visible = enabled && (loading || required || Boolean(error));
  const paragraphs = agreement?.content?.split(/\n\s*\n/).filter(Boolean) || [];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => {}} statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.handle} />
          {loading && !agreement ? (
            <View style={styles.loading}>
              <View style={styles.iconCircle}><Icon name="shield-check-outline" size={34} color="#E0B83F" /></View>
              <ActivityIndicator color="#E0B83F" size="large" />
              <Text style={styles.loadingText}>Loading your security agreement…</Text>
            </View>
          ) : agreement ? (
            <>
              <View style={styles.header}>
                <View style={styles.iconCircle}><Icon name="shield-check-outline" size={30} color="#E0B83F" /></View>
                <View style={styles.headerText}>
                  <View style={styles.requiredBadge}><Text style={styles.requiredText}>REQUIRED CONFIRMATION</Text></View>
                  <Text style={styles.title}>{agreement.title}</Text>
                  <Text style={styles.version}>Agreement version {agreement.version}</Text>
                </View>
              </View>
              <Text style={styles.summary}>{agreement.summary}</Text>
              <ScrollView style={styles.contentScroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator>
                {paragraphs.map((paragraph, index) => (
                  <View key={`${index}-${paragraph.slice(0, 12)}`} style={styles.point}>
                    <View style={styles.dot} />
                    <Text style={styles.pointText}>{paragraph}</Text>
                  </View>
                ))}
              </ScrollView>
              <TouchableOpacity
                testID="risk-agreement-checkbox"
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                activeOpacity={0.8}
                onPress={() => setChecked(value => !value)}
                style={[styles.checkRow, checked && styles.checkRowActive]}
              >
                <View style={[styles.checkbox, checked && styles.checkboxActive]}>
                  {checked ? <Icon name="check" size={18} color="#0B0E11" /> : null}
                </View>
                <Text style={styles.checkLabel}>{agreement.checkbox_label}</Text>
              </TouchableOpacity>
              {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Confirm Risk Management Agreement"
                disabled={!checked || submitting}
                onPress={confirm}
                style={[styles.confirm, (!checked || submitting) && styles.confirmDisabled]}
              >
                {submitting ? <ActivityIndicator color="#0B0E11" /> : <>
                  <Text style={styles.confirmText}>I understand & agree</Text>
                  <Icon name="arrow-right" size={20} color="#0B0E11" />
                </>}
              </TouchableOpacity>
              <Text style={styles.evidence}><Icon name="lock-outline" size={12} color="#7F8993" /> Your confirmation is securely time-stamped and recorded.</Text>
            </>
          ) : (
            <View style={styles.loading}>
              <View style={styles.iconCircle}><Icon name="wifi-alert" size={32} color="#F06470" /></View>
              <Text style={styles.title}>Agreement unavailable</Text>
              <Text accessibilityRole="alert" style={styles.retryMessage}>{error}</Text>
              <TouchableOpacity accessibilityRole="button" onPress={loadStatus} style={styles.retry}><Text style={styles.retryText}>Try again</Text></TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(2,4,7,0.82)', justifyContent: 'flex-end' },
  sheet: { width: '100%', maxHeight: '94%', backgroundColor: '#12171D', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderBottomWidth: 0, borderColor: '#34362D', paddingHorizontal: 22, paddingTop: 10, paddingBottom: 20 },
  handle: { alignSelf: 'center', width: 42, height: 4, borderRadius: 4, backgroundColor: '#3A424B', marginBottom: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headerText: { flex: 1 },
  iconCircle: { width: 54, height: 54, borderRadius: 18, backgroundColor: '#2A281A', borderWidth: 1, borderColor: '#4B4220', alignItems: 'center', justifyContent: 'center' },
  requiredBadge: { alignSelf: 'flex-start', backgroundColor: '#302B18', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 4, marginBottom: 5 },
  requiredText: { color: '#E0B83F', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  title: { color: '#F5F7F8', fontSize: 21, lineHeight: 27, fontWeight: '700' },
  version: { color: '#7F8993', fontSize: 11, marginTop: 3 },
  summary: { color: '#AEB6BE', fontSize: 13, lineHeight: 20, marginTop: 16, marginBottom: 12 },
  contentScroll: { flexShrink: 1, borderRadius: 16, backgroundColor: '#0D1116', borderWidth: 1, borderColor: '#252C33' },
  content: { padding: 15, gap: 13 },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#E0B83F', marginTop: 7 },
  pointText: { flex: 1, color: '#B7C0C8', fontSize: 12, lineHeight: 19 },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, marginTop: 14, borderRadius: 15, backgroundColor: '#191F25', borderWidth: 1, borderColor: '#303840' },
  checkRowActive: { backgroundColor: '#282617', borderColor: '#6F5E22' },
  checkbox: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: '#69737D', alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { backgroundColor: '#E0B83F', borderColor: '#E0B83F' },
  checkLabel: { flex: 1, color: '#D8DDE2', fontSize: 12, lineHeight: 18, fontWeight: '500' },
  confirm: { minHeight: 52, borderRadius: 14, backgroundColor: '#E0B83F', marginTop: 13, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' },
  confirmDisabled: { backgroundColor: '#353A3F', opacity: 0.75 },
  confirmText: { color: '#0B0E11', fontSize: 15, fontWeight: '800' },
  evidence: { textAlign: 'center', color: '#7F8993', fontSize: 10, lineHeight: 15, marginTop: 10 },
  error: { color: '#F06470', fontSize: 11, lineHeight: 16, marginTop: 9, textAlign: 'center' },
  loading: { alignItems: 'center', paddingVertical: 38, gap: 16 },
  loadingText: { color: '#AEB6BE', fontSize: 13 },
  retryMessage: { color: '#AEB6BE', fontSize: 13, lineHeight: 20, textAlign: 'center' },
  retry: { minWidth: 140, minHeight: 46, borderRadius: 13, backgroundColor: '#E0B83F', alignItems: 'center', justifyContent: 'center' },
  retryText: { color: '#0B0E11', fontWeight: '800' },
});
