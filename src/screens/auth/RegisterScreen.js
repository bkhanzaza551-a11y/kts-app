import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, Animated, Easing, ImageBackground, Alert, Linking } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { COLORS } from '../../theme/colors';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING, RADIUS } from '../../theme/spacing';
import { Button } from '../../components/auth/Button';
import { Input } from '../../components/auth/Input';
import { register, googleLogin, clearError } from '../../store/authSlice';
import { validateName, validateEmail, validatePassword, validateConfirmPassword } from '../../utils/validators';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import '../../config/google';
import { storage } from '../../utils/storage';
import { normalizeReferralCode } from '../../utils/referralCode';
import { referralApi } from '../../api/referrals';

export const RegisterScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [referralCode, setReferralCode] = useState('');
  const [referralLocked, setReferralLocked] = useState(false);
  const [referralManager, setReferralManager] = useState('');
  const dispatch = useDispatch();
  const { isLoading, error, isEmailVerificationPending, pendingEmail } = useSelector(s => s.auth);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true })
    ]).start();
  }, [fadeAnim, slideAnim]);

  useEffect(() => {
    storage.getPendingReferralCode().then(code => {
      if (code) {
        setReferralCode(code);
        setReferralLocked(true);
        referralApi.validateCode(code).then(response => {
          setReferralManager(response.data?.data?.manager_name || 'KTS Partner');
        }).catch(() => {
          setReferralManager('');
          setErrors(current => ({ ...current, referralCode: 'Invalid or inactive referral code' }));
        });
      }
    });
  }, []);

  const verifyReferralCode = async (value = referralCode) => {
    const code = normalizeReferralCode(value);
    if (!code) { setReferralManager(''); return true; }
    try {
      const response = await referralApi.validateCode(code);
      setReferralManager(response.data?.data?.manager_name || 'KTS Partner');
      setErrors(current => ({ ...current, referralCode: null }));
      return true;
    } catch (_) {
      setReferralManager('');
      setErrors(current => ({ ...current, referralCode: 'Invalid or inactive referral code' }));
      return false;
    }
  };

  useEffect(() => {
    if (isEmailVerificationPending && pendingEmail) {
      navigation.replace('OtpVerification', { emailVerification: true, email: pendingEmail });
    }
  }, [isEmailVerificationPending, pendingEmail, navigation]);

  const handleRegister = async () => {
    if (!agree) {
      setErrors({ agree: 'You must agree to the Terms & Conditions' });
      return;
    }
    const errs = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validateConfirmPassword(password, confirm),
    };
    if (Object.values(errs).some(Boolean)) { setErrors(errs); return; }
    if (!(await verifyReferralCode())) return;
    setErrors({});
    dispatch(register({ name, email, password, password_confirmation: confirm, referral_code: normalizeReferralCode(referralCode) || undefined }));
  };

  const handleGoogleLogin = async () => {
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      const idToken = response?.data?.idToken || response?.idToken;

      if (!idToken) {
        throw new Error('Google did not return a valid identity token.');
      }

      if (!(await verifyReferralCode())) return;
      dispatch(googleLogin({ id_token: idToken, referral_code: normalizeReferralCode(referralCode) || undefined }));
    } catch (err) {
      if (err?.code !== '-5' && err?.code !== 'SIGN_IN_CANCELLED' && err?.code !== '12501') {
        const errorMsg = err?.message || 'Unable to sign in with Google. Please try again.';
        Alert.alert('Google Login', errorMsg);
      }
    }
  };

  const openLegalPage = (path) => {
    Linking.openURL(`https://kts-backend.vercel.app/${path}`).catch(() => {
      Alert.alert('Unable to Open', 'Please check your internet connection and try again.');
    });
  };

  return (
    <ImageBackground source={require('../../../assets/images/signup_bg.png')} style={styles.background} resizeMode="stretch">
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        
        {/* Custom Header with Back Button and Logo */}
        <View style={styles.topNav}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Icon name="arrow-left" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.logoCenter}>
            <Text style={styles.logoTitle}>KTS</Text>
            <Text style={styles.logoSub}>MARKETS</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <Text style={styles.title}>Create <Text style={{ color: COLORS.primary }}>Account</Text></Text>
            <Text style={styles.subtitle}>Join KTS Markets and start trading smarter</Text>
          </Animated.View>

          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
            {error && (
              <View style={styles.errorBox}>
                <Icon name="alert-circle-outline" size={20} color={COLORS.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <View style={styles.form}>
              <Input 
                label="Full Name" 
                value={name} 
                onChangeText={setName} 
                error={errors.name} 
                icon="account-outline" 
              />
              <Input 
                label="Email Address" 
                value={email} 
                onChangeText={setEmail} 
                keyboardType="email-address" 
                error={errors.email} 
                icon="email-outline" 
              />
              <Input 
                label="Password" 
                value={password} 
                onChangeText={setPassword} 
                secureTextEntry 
                error={errors.password} 
                icon="lock-outline" 
              />
              <Input
                label="Referral Code (Optional)"
                value={referralCode}
                onChangeText={(value) => !referralLocked && setReferralCode(normalizeReferralCode(value))}
                onBlur={() => verifyReferralCode()}
                editable={!referralLocked}
                error={errors.referralCode}
                icon="account-group-outline"
              />
              {referralManager ? <Text style={styles.referralManager}>Referred by: {referralManager} · Assignment will be locked</Text> : null}
              <Input 
                label="Confirm Password" 
                value={confirm} 
                onChangeText={setConfirm} 
                secureTextEntry 
                error={errors.confirm} 
                icon="lock-outline" 
              />

              <TouchableOpacity style={styles.checkboxContainer} onPress={() => {setAgree(!agree); setErrors({})}} activeOpacity={0.8}>
                <View style={[styles.checkbox, agree && styles.checkboxChecked]}>
                  {agree && <Icon name="check" size={14} color={COLORS.black} />}
                </View>
                <Text style={styles.checkboxText}>
                  I agree to the <Text style={styles.highlight} onPress={() => openLegalPage('terms-conditions')}>Terms & Conditions</Text> and <Text style={styles.highlight} onPress={() => openLegalPage('privacy-policy')}>Privacy Policy</Text>
                </Text>
              </TouchableOpacity>
              {errors.agree && <Text style={styles.errorTextSmall}>{errors.agree}</Text>}

              <Button title="CREATE ACCOUNT" onPress={handleRegister} loading={isLoading} style={styles.submitBtn} rightIcon="arrow-right" />
            </View>

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR SIGN UP WITH</Text>
              <View style={styles.dividerLine} />
            </View>

            <Button 
              title="Continue with Google" 
              variant="social" 
              icon={<Icon name="google" size={20} color={COLORS.white} />} 
              onPress={handleGoogleLogin} 
            />

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <Text style={styles.link}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  background: { flex: 1, width: '100%', height: '100%' },
  referralManager: { color: COLORS.primary, fontSize: 12, fontWeight: '700', marginTop: -10, marginBottom: 16 },
  container: { flex: 1 },
  topNav: { flexDirection: 'row', alignItems: 'center', paddingTop: 50, paddingHorizontal: SPACING.screen, zIndex: 10 },
  backBtn: { padding: 4, position: 'absolute', left: SPACING.screen, top: 50, zIndex: 20 },
  logoCenter: { flex: 1, alignItems: 'center' },
  logoTitle: { fontSize: 24, fontWeight: '900', color: COLORS.primary, fontStyle: 'italic', letterSpacing: 1 },
  logoSub: { fontSize: 10, color: COLORS.white, fontWeight: '600', letterSpacing: 1 },
  
  scroll: { flexGrow: 1, padding: SPACING.screen, paddingBottom: 40, paddingTop: 20 },
  header: { marginBottom: 30 },
  title: { fontSize: 32, color: COLORS.white, fontWeight: '700', letterSpacing: 0.5 },
  subtitle: { ...TYPOGRAPHY.body2, color: "#CCCCCC", marginTop: 8 },
  form: { backgroundColor: 'transparent' },
  errorBox: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.sellMuted, 
    borderRadius: RADIUS.sm, padding: SPACING.md, marginBottom: SPACING.lg, 
    borderWidth: 1, borderColor: COLORS.error + '40', gap: 8 
  },
  errorText: { ...TYPOGRAPHY.body3, color: COLORS.error, flex: 1 },
  errorTextSmall: { ...TYPOGRAPHY.caption, color: COLORS.error, marginTop: -10, marginBottom: 10, marginLeft: 4 },
  
  checkboxContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.lg, marginTop: -8 },
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 1, borderColor: '#555', alignItems: 'center', justifyContent: 'center', marginRight: 12, backgroundColor: 'rgba(20,20,20,0.8)' },
  checkboxChecked: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  checkboxText: { flex: 1, fontSize: 13, color: "#CCCCCC" },
  highlight: { color: COLORS.primary, fontWeight: '500' },
  
  submitBtn: { marginBottom: SPACING.xl },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xl },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#333333' },
  dividerText: { color: COLORS.textMuted, paddingHorizontal: 12, fontSize: 12, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 40 },
  footerText: { ...TYPOGRAPHY.body2, color: "#CCCCCC" },
  link: { ...TYPOGRAPHY.body2, color: COLORS.primary, fontWeight: '700' },
});
