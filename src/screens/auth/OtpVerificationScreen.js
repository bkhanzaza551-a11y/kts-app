import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, SafeAreaView } from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../theme/Icon';
import { Button } from '../../components/common/Button';
import {
  verifyOtp,
  verifyEmailOtp,
  resendEmailOtp,
  clearError,
  clearEmailVerification,
  cancelLoginOtp,
} from '../../store/authSlice';

export const OtpVerificationScreen = ({ navigation, route }) => {
  const isEmailVerification = route?.params?.emailVerification || false;
  const verificationEmail = route?.params?.email || '';

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [localError, setLocalError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const inputs = useRef([]);
  const dispatch = useDispatch();
  const { isLoading, error, pendingEmail, user } = useSelector(s => s.auth);

  const userEmail = verificationEmail || pendingEmail || user?.email || '';

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleChange = (text, index) => {
    const numericText = text.replace(/\D/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = numericText;
    setOtp(newOtp);
    setLocalError('');
    dispatch(clearError());
    if (numericText && index < 5) inputs.current[index + 1]?.focus();
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleVerify = () => {
    const code = otp.join('');
    if (!/^\d{6}$/.test(code)) {
      setLocalError('Enter the complete 6-digit verification code.');
      return;
    }
    if (isEmailVerification) {
      dispatch(verifyEmailOtp({ email: userEmail, otp: code }));
    } else {
      dispatch(verifyOtp({ email: userEmail, otp: code }));
    }
  };

  const handleBack = () => {
    dispatch(clearError());
    dispatch(isEmailVerification ? clearEmailVerification() : cancelLoginOtp());
    navigation.goBack();
  };

  const handleResend = async () => {
    if (!isEmailVerification || !userEmail || resendCooldown > 0 || isLoading) return;
    setLocalError('');
    dispatch(clearError());
    const result = await dispatch(resendEmailOtp({ email: userEmail }));
    if (result.meta.requestStatus === 'fulfilled') {
      setOtp(['', '', '', '', '', '']);
      setResendCooldown(30);
      inputs.current[0]?.focus();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.keyboardView} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        
        {/* Top Navigation */}
        <View style={styles.topNav}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn} hitSlop={{top:15, bottom:15, left:15, right:15}}>
            <Icon name="arrow-left" size={24} color="#F0F2F4" />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Minimal Icon */}
          <View style={styles.iconContainer}>
            <Icon name={isEmailVerification ? "email-fast-outline" : "shield-check-outline"} size={36} color="#D8B459" />
          </View>

          <Text style={styles.title}>{isEmailVerification ? 'Verify your email' : 'Verification Code'}</Text>
          
          <Text style={styles.subtitle}>
            Enter the 6-digit code we sent to{'\n'}
            <Text style={styles.highlight}>{userEmail || 'your email'}</Text>
          </Text>

          {(localError || error) && (
            <View style={styles.errorBox}>
              <Icon name="alert-circle-outline" size={18} color="#FF4444" />
              <Text style={styles.errorText}>{localError || error}</Text>
            </View>
          )}

          <View style={styles.otpRow}>
            {otp.map((digit, i) => (
              <TextInput
                key={i}
                ref={(ref) => { inputs.current[i] = ref; }}
                style={[
                  styles.otpInput,
                  focusedIndex === i && styles.otpInputFocused,
                  digit && styles.otpInputFilled
                ]}
                value={digit}
                onChangeText={(t) => handleChange(t, i)}
                onKeyPress={(e) => handleKeyPress(e, i)}
                onFocus={() => setFocusedIndex(i)}
                onBlur={() => setFocusedIndex(-1)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                placeholder="-"
                placeholderTextColor="#555555"
              />
            ))}
          </View>

          <Button
            title="VERIFY CODE"
            onPress={handleVerify}
            loading={isLoading}
            disabled={otp.join('').length !== 6}
            rightIcon="arrow-right"
            style={styles.verifyBtn}
          />

          <View style={styles.resendContainer}>
            <Text style={styles.resendText}>Didn't receive the code? </Text>
            {isEmailVerification ? (
              <TouchableOpacity disabled={resendCooldown > 0 || isLoading} onPress={handleResend} hitSlop={{top:10, bottom:10, left:10, right:10}}>
                <Text style={[styles.resendLink, resendCooldown > 0 && styles.resendLinkDisabled]}>
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0D10' },
  keyboardView: { flex: 1 },
  topNav: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  iconContainer: {
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderColor: 'rgba(255, 215, 0, 0.2)',
    width: 46,
    height: 46,
    borderRadius: 13,
    borderWidth: 0,
  },
  title: {
    marginBottom: 12,
    color: '#F0F2F4',
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '500',
    letterSpacing: -0.5,
  },
  subtitle: {
    marginBottom: 32,
    fontSize: 12,
    lineHeight: 21,
    color: '#8997A3',
  },
  highlight: { color: '#F0F2F4', fontWeight: '600' },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 68, 68, 0.3)',
    marginBottom: 24,
    gap: 8,
  },
  errorText: { fontSize: 13, color: '#FF4444', flex: 1 },

  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 40 },
  otpInput: {
    borderRadius: 12,
    borderWidth: 1,
    textAlign: 'center',
    color: '#F0F2F4',
    width: 44,
    height: 52,
    backgroundColor: '#15191D',
    borderColor: '#303940',
    fontSize: 22,
    fontWeight: '500',
  },
  otpInputFocused: { borderColor: '#D8B459', backgroundColor: '#1B2127' },
  otpInputFilled: { borderColor: '#70613D', backgroundColor: '#1B2127' },

  verifyBtn: { marginBottom: 24 },
  resendContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  resendText: { fontSize: 14, color: '#A0A0A0' },
  resendLink: { fontSize: 14, color: '#D8B459', fontWeight: '700' },
  resendLinkDisabled: { color: '#666666' },
});
