import { PageIntro } from '../../components/common/PageIntro';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, TouchableOpacity, Linking } from '../../theme/native';
import { useSelector } from 'react-redux';
import Icon from '../../theme/Icon';
import { useContentInsets } from '../../hooks/useContentInsets';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { triggerHaptic } from '../../utils/haptics';
import client from '../../api/client';

export const DemoAccountScreen = ({ navigation }) => {
  const insets = useContentInsets();
  const [guideExpanded, setGuideExpanded] = useState(false);
  const { user } = useSelector(s => s.auth);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [depositAmount, setDepositAmount] = useState('10000');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
const [instructions, setInstructions] = useState(null);
  const demoPrefillApplied = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const instructionsReq = Promise.all([
      client.get('/demo-account/instructions'),
      client.get('/referral/context'),
    ])
      .then(([instructionsResponse, referralResponse]) => {
        if (!cancelled) setInstructions({
          ...instructionsResponse.data.data,
          referral_link: referralResponse.data?.data?.exness_referral_link,
          manager_name: referralResponse.data?.data?.assignment?.manager_name,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setInstructions({
          title: "How to Create Demo Account",
          steps: [
            { title: "Register on Exness", description: "Go to exness.com/register and create a free account." },
            { title: "Verify Your Account", description: "Verify your email address and phone number for full access." },
            { title: "Open Demo Account", description: "Go to Accounts → Open Account → Select Demo Account." },
            { title: "Choose Account Type", description: "Select Standard or Pro account. Set leverage to 1:2000." },
            { title: "Copy Account Number", description: "Your account number is shown in the Exness dashboard." }
          ]
        });
      });

    client.get('/bot')
      .then(r => {
        if (cancelled || demoPrefillApplied.current) return;
        demoPrefillApplied.current = true;
        const data = r.data?.data;
        if (data) {
          setAccountNumber(data.demo_account || '');
          setEmail(data.demo_email || '');
          setPhone(data.demo_phone || '');
          setDepositAmount(String(data.demo_deposit ?? '10000'));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

    const handleSubmit = async () => {
    // Validations
    let newErrors = {};
    triggerHaptic('light');

    if (!accountNumber) {
      newErrors.accountNumber = 'Account Number is required';
    } else if (!/^\d{5,15}$/.test(accountNumber)) {
      newErrors.accountNumber = 'Must be 5 to 15 digits';
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Invalid email format';
    }

    if (phone && !/^\+?[0-9]{8,15}$/.test(phone)) {
      newErrors.phone = 'Invalid phone number';
    }

    if (depositAmount && (isNaN(depositAmount) || Number(depositAmount) < 100)) {
      newErrors.depositAmount = 'Minimum deposit is 100';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      triggerHaptic('error');
      return;
    }
    setErrors({});
    setLoading(true);

    try {
      await client.post('/demo-account/request', {
        exness_account_number: accountNumber,
        account_environment: 'demo',
        account_server: 'Exness-MT5Trial',
        account_type: 'standard',
        deposit_amount: depositAmount,
        demo_email: email,
        demo_phone: phone,
        user_notes: notes,
      });
      triggerHaptic('success');
      Alert.alert('Success', 'Your demo account request has been submitted!', [
        { text: 'Awesome', onPress: () => navigation.goBack() }
      ]);
    } catch (e) { 
      Alert.alert('Submission Error', e.message || "Failed to submit request."); 
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView 
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 115 }]}
        showsVerticalScrollIndicator={false}
      >
        
        <PageIntro eyebrow="PRACTICE & PREPARE" title="Your practice account" description="Connect your Exness demo account to get started with KTS." icon="monitor-dashboard" />
        <View style={styles.setupSteps}>
          <View style={styles.setupStep}><Text style={styles.setupNumber}>01</Text><Text style={styles.setupText}>Create account</Text></View>
          <View style={styles.setupDivider} />
          <View style={styles.setupStep}><Text style={styles.setupNumber}>02</Text><Text style={styles.setupText}>Submit details</Text></View>
        </View>

        {/* Instructions Block */}
        {instructions && (
          <View style={[styles.card, styles.guideCard]}>
            <TouchableOpacity style={[styles.cardHeader, { marginBottom: guideExpanded ? 20 : 0 }]} onPress={() => setGuideExpanded(value => !value)} accessibilityRole="button" accessibilityState={{ expanded: guideExpanded }}>
              <Icon name="information-outline" size={20} color="#D8B459" />
              <Text style={[styles.cardTitle, { flex: 1 }]}>{instructions.title}</Text>
              <Icon name={guideExpanded ? 'chevron-up' : 'chevron-down'} size={20} color="#87939D" />
            </TouchableOpacity>
            {guideExpanded && <>

            <TouchableOpacity 
              style={styles.exnessBtn} 
              onPress={() => {
                const link = instructions.referral_link || 'https://www.exness.com';
                Linking.openURL(link);
              }}
            >
              <Icon name="link-variant" size={20} color="#CDB16C" />
              <Text style={styles.exnessBtnText}>Open Exness Account</Text>
            </TouchableOpacity>
            {instructions.manager_name ? <Text style={styles.assignmentText}>Assigned manager: {instructions.manager_name} · Link locked</Text> : null}
            
            <View style={styles.timeline}>
              {instructions.steps?.map((step, i) => (
                <View key={i} style={styles.stepRow}>
                  <View style={styles.stepIndicator}>
                    <View style={styles.stepNumBg}>
                      <Text style={styles.stepNumText}>{i + 1}</Text>
                    </View>
                    {i !== instructions.steps.length - 1 && <View style={styles.stepLine} />}
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    <Text style={styles.stepDesc}>{step.description}</Text>
                  </View>
                </View>
              ))}
            </View>
            </>}
          </View>
        )}

        {/* Form Block */}
        <View style={styles.formSection}>
          <Text style={styles.sectionTitle}>Account details</Text>
          <View style={styles.card}>
            <Input 
                label="Exness Account Number *" 
              value={accountNumber} 
              onChangeText={(t) => setAccountNumber(t.replace(/[^0-9]/g, ''))} 
              placeholder="e.g. 12345678" 
              keyboardType="number-pad"
              icon="card-account-details-outline" 
            
                error={errors.accountNumber}
                maxLength={15}
              />
            <Input 
                label="Demo Email (Optional)" 
              value={email} 
              onChangeText={setEmail} 
              placeholder="Email used on Exness" 
              keyboardType="email-address" 
              icon="email-outline" 
            
                error={errors.email}
                autoCapitalize="none"
              />
            <Input 
                label="Phone Number (Optional)" 
              value={phone} 
              onChangeText={(t) => setPhone(t.replace(/[^0-9+ ]/g, ''))} 
              placeholder="Your phone number" 
              keyboardType="phone-pad" 
              icon="phone-outline" 
            
                error={errors.phone}
                maxLength={15}
              />
            <Input 
                label="Deposit Amount" 
              value={depositAmount} 
              onChangeText={(t) => setDepositAmount(t.replace(/[^0-9]/g, ''))} 
              placeholder="e.g. 10000" 
              keyboardType="number-pad" 
              icon="cash-multiple" 
            
                error={errors.depositAmount}
                maxLength={9}
              />
            <Input 
              label="Additional Notes (Optional)" 
              value={notes} 
              onChangeText={setNotes} 
              placeholder="Any requirements..." 
              icon="note-text-outline" 
            />
            
            <View style={styles.btnWrapper}>
              <Button title="Submit Request" onPress={handleSubmit} loading={loading} />
            </View>
          </View>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0D10' },
  content: {
    padding: 20,
  },

  header: { alignItems: 'flex-start', marginVertical: 14, marginBottom: 26, paddingHorizontal: 0 },
  iconWrapper: {
    backgroundColor: 'rgba(216,180,89, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'rgba(216,180,89, 0.2)',
    width: 42,
    height: 42,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 0,
  },
  title: {
    marginBottom: 8,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '600',
    color: '#F0F2F4',
    letterSpacing: -0.4,
  },
  subtitle: { fontSize: 13, lineHeight: 21, textAlign: 'left', color: '#87939D' },

  card: {
    borderColor: '#283038',
    borderRadius: 18,
    shadowOpacity: 0,
    elevation: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
    padding: 0,
    marginBottom: 20,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 },
  cardTitle: {
    color: '#F0F2F4',
    marginLeft: 0,
    fontSize: 12,
    fontWeight: '500',
  },
  exnessBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    gap: 8,
    shadowColor: '#D8B459',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowRadius: 4,
    marginHorizontal: 0,
    shadowOpacity: 0,
    elevation: 0,
    borderRadius: 12,
    backgroundColor: '#252B31',
    paddingVertical: 12,
  },
  exnessBtnText: {
    fontWeight: '600',
    letterSpacing: 0,
    color: '#CDB16C',
    fontSize: 12,
  },
  assignmentText: {
    color: '#D8B459',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: -8,
    marginBottom: 14,
  },
  timeline: { paddingLeft: 4, paddingHorizontal: 0 },
  stepRow: { flexDirection: 'row', minHeight: 60 },
  stepIndicator: { alignItems: 'center', marginRight: 16 },
  stepNumBg: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    backgroundColor: '#292820',
  },
  stepNumText: { fontSize: 12, color: '#D8B459', fontWeight: '600' },
  stepLine: { width: 2, flex: 1, backgroundColor: '#283038', marginVertical: -4, zIndex: 1 },

  stepContent: { flex: 1, paddingBottom: 20, paddingTop: 2 },
  stepTitle: {
    color: '#FFF',
    marginBottom: 4,
    fontWeight: '500',
    fontSize: 13,
  },
  stepDesc: {
    color: '#A0A0A0',
    fontSize: 12,
    lineHeight: 20,
  },

  formSection: {
    marginTop: 0,
  },
  sectionTitle: {
    color: '#FFF',
    paddingLeft: 0,
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 20,
  },
  btnWrapper: {
    marginTop: 8,
  },
  guideCard: {
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 15,
    marginBottom: 28,
  },
  setupDivider: {
    width: 28,
    height: 0.5,
    backgroundColor: '#36404A',
    marginHorizontal: 16,
  },
  setupText: {
    color: '#8A97A2',
    fontSize: 10,
  },
  setupNumber: {
    color: '#CDB16C',
    fontSize: 10,
    fontWeight: '500',
  },
  setupStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  setupSteps: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
    paddingHorizontal: 4,
  },
});
