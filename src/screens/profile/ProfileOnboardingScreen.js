import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Linking,
  Animated,
  Dimensions,
  PermissionsAndroid,
} from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../theme/Icon';
import { useContentInsets } from '../../hooks/useContentInsets';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { COLORS } from '../../theme/darkTheme';
import { SPACING } from '../../theme/spacing';
import { triggerHaptic } from '../../utils/haptics';
import { setUser } from '../../store/authSlice';
import { storage } from '../../utils/storage';
import client from '../../api/client';
import {
  COUNTRY_DATA,
  COUNTRIES,
  formatInternationalPhone,
  getCitiesForCountry,
  getCountryDialCode,
  stripCountryDialCode,
} from '../../constants/locationData';

const { width } = Dimensions.get('window');

const BROKERS = ['Exness', 'OctaFX', 'XM Global', 'IC Markets', 'FBS', 'FXTM', 'Deriv', 'HF Markets', 'Other Broker'];

const DEMO_SERVERS = {
  'Exness': ['Exness-MT5Trial', 'Exness-MT5Trial2', 'Exness-MT5Trial3'],
  'OctaFX': ['OctaFX-Demo', 'OctaFX-Real'],
  'XM Global': ['XMGlobal-MT5', 'XMGlobal-Demo'],
  'IC Markets': ['ICMarketsSC-Demo', 'ICMarkets-Demo01'],
  'Other Broker': ['Custom Server 1', 'Custom Server 2'],
};

export const ProfileOnboardingScreen = ({ navigation }) => {
  const insets = useContentInsets();
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);

  // Stepper State (1: Personal, 2: Demo Account, 3: Real Account)
  const [currentStep, setCurrentStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Step 1: Personal Details State
  const [avatarUri, setAvatarUri] = useState(null);
  const [avatarBase64, setAvatarBase64] = useState(null);
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('Pakistan');
  const [countryCode, setCountryCode] = useState('+92');
  const [city, setCity] = useState('');
  const [gender, setGender] = useState('male');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');

  // Step 2: Demo Account State
  const [brokerName, setBrokerName] = useState('Exness');
  const [demoAccountId, setDemoAccountId] = useState('');
  const [demoAccountServer, setDemoAccountServer] = useState('Exness-MT5Trial');
  const [demoAccountEmail, setDemoAccountEmail] = useState('');
  const [exnessLink, setExnessLink] = useState('https://www.exness.com/register/');

  // Step 3: Real Account State
  const [realAccountId, setRealAccountId] = useState('');
  const [realAccountServer, setRealAccountServer] = useState('Exness-MT5Real');
  const [realAccountEmail, setRealAccountEmail] = useState('');

  // Dropdown Picker Modal State
  const [pickerConfig, setPickerConfig] = useState({ visible: false, type: '', data: [] });
  const [searchQuery, setSearchQuery] = useState('');

  // Animation for progress bar
  const progressAnim = useRef(new Animated.Value(0.33)).current;

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      const userCountry = user.country || 'Pakistan';
      setCountry(userCountry);
      setCountryCode(getCountryDialCode(userCountry) || '+92');
      setCity(user.city || '');
      setGender(user.gender || 'male');

      const rawPhone = stripCountryDialCode(user.phone, userCountry);
      const rawWhatsapp = stripCountryDialCode(user.whatsapp, userCountry);
      setPhone(rawPhone);
      setWhatsapp(rawWhatsapp || rawPhone);

      setBrokerName(user.broker_name || 'Exness');
      setDemoAccountId((user.demo_account_id || '').replace(/[^0-9]/g, ''));
      setDemoAccountServer(user.demo_account_server || 'Exness-MT5Trial');
      setRealAccountId((user.real_account_id || '').replace(/[^0-9]/g, ''));
      setRealAccountServer(user.real_account_server || 'Exness-MT5Real');
      if (user.avatar) {
        setAvatarUri(user.avatar);
      }
    }
    fetchInstructions();
  }, [user]);

  const fetchInstructions = async () => {
    try {
      const res = await client.get('/referral/context');
      if (res.data?.data?.exness_referral_link) {
        setExnessLink(res.data.data.exness_referral_link);
      }
    } catch (e) {}
  };

  const updateProgress = (step) => {
    Animated.timing(progressAnim, {
      toValue: step === 1 ? 0.33 : step === 2 ? 0.66 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  // Avatar Selection Handlers
  const handleLaunchCamera = async () => {
    setShowPhotoPicker(false);
    triggerHaptic('light');
    try {
      if (Platform.OS === 'android') {
        const permission = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
          title: 'Camera Permission',
          message: 'KTS Markets needs camera access only when you choose to take a profile photo.',
          buttonPositive: 'Allow',
          buttonNegative: 'Not Now',
        });

        if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
          if (permission === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
            Alert.alert('Camera Permission Blocked', 'Enable camera access from app settings to take a profile photo.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
            ]);
          }
          return;
        }
      }

      const result = await launchCamera({
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 800,
        maxHeight: 800,
        includeBase64: true,
      });
      if (result.didCancel) return;
      if (result.errorCode) {
        Alert.alert('Camera Error', result.errorMessage || 'Could not open the camera.');
        return;
      }
      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (!asset.base64) {
          Alert.alert('Photo Error', 'The selected photo could not be processed. Please try another image.');
          return;
        }
        setAvatarUri(asset.uri);
        setAvatarBase64(`data:${asset.type || 'image/jpeg'};base64,${asset.base64}`);
        triggerHaptic('success');
      }
    } catch (err) {
      Alert.alert('Camera Error', 'Could not access camera. Please check app permissions.');
    }
  };

  const handleLaunchGallery = async () => {
    setShowPhotoPicker(false);
    triggerHaptic('light');
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 800,
        maxHeight: 800,
        includeBase64: true,
      });
      if (result.didCancel) return;
      if (result.errorCode) {
        Alert.alert('Gallery Error', result.errorMessage || 'Could not open the photo gallery.');
        return;
      }
      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (!asset.base64) {
          Alert.alert('Photo Error', 'The selected photo could not be processed. Please try another image.');
          return;
        }
        setAvatarUri(asset.uri);
        setAvatarBase64(`data:${asset.type || 'image/jpeg'};base64,${asset.base64}`);
        triggerHaptic('success');
      }
    } catch (err) {
      Alert.alert('Gallery Error', 'Could not access gallery. Please check app permissions.');
    }
  };

  const handleRemovePhoto = () => {
    setShowPhotoPicker(false);
    setAvatarUri(null);
    setAvatarBase64(null);
    triggerHaptic('light');
  };

  // Step Validation & Navigation
  const handleNextStep = () => {
    triggerHaptic('light');
    if (currentStep === 1) {
      if (!name.trim()) {
        Alert.alert('Name Required', 'Please enter your full name to proceed.');
        return;
      }
      if (!country.trim()) {
        Alert.alert('Country Required', 'Please select your country.');
        return;
      }
      if (!phone.trim()) {
        Alert.alert('Phone Required', 'Please enter your phone number so we can verify your trading account.');
        return;
      }
      if (phone.replace(/\D/g, '').length < 7) {
        Alert.alert('Invalid Phone', 'Please enter a valid phone number.');
        return;
      }
      setCurrentStep(2);
      updateProgress(2);
    } else if (currentStep === 2) {
      if (!demoAccountId.trim()) {
        Alert.alert(
          'Demo Account Required',
          'Please enter your MT5 Demo Account Number to proceed. You can create a free account using the link above.',
          [
            { text: 'Enter Account', style: 'cancel' },
            { text: 'Skip Demo', onPress: () => { setCurrentStep(3); updateProgress(3); } },
          ]
        );
        return;
      }
      setCurrentStep(3);
      updateProgress(3);
    }
  };

  const handlePrevStep = () => {
    triggerHaptic('light');
    if (currentStep > 1) {
      const newStep = currentStep - 1;
      setCurrentStep(newStep);
      updateProgress(newStep);
    }
  };

  // Submit Profile & Finalize Onboarding
  const handleCompleteProfile = async (skipReal = false) => {
    if (saving) return;
    triggerHaptic('light');
    setSaving(true);
    try {
      const cleanPhone = formatInternationalPhone(country, phone);
      const cleanWhatsapp = formatInternationalPhone(country, whatsapp) || cleanPhone;

      const payload = {
        name: name.trim(),
        phone: cleanPhone,
        whatsapp: cleanWhatsapp,
        gender: gender,
        country: country.trim(),
        city: city.trim(),
        broker_name: brokerName,
        demo_account_id: demoAccountId.trim(),
        demo_account_server: demoAccountServer.trim(),
        is_profile_completed: true,
      };

      if (!skipReal && realAccountId.trim()) {
        payload.real_account_id = realAccountId.trim();
        payload.real_account_server = realAccountServer.trim();
      }

      if (avatarBase64) {
        payload.avatar = avatarBase64;
      }

      const res = await client.put('/profile', payload);
      const updatedUser = res.data?.data?.user;

      if (updatedUser) {
        dispatch(setUser(updatedUser));
        await storage.setUser(updatedUser);
      }

      triggerHaptic('success');
      setShowSuccessModal(true);
    } catch (e) {
      triggerHaptic('heavy');
      const errMessage = e.response?.data?.message || e.message || 'Failed to update profile. Please try again.';
      Alert.alert('Submission Notice', errMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleFinishOnboarding = () => {
    setShowSuccessModal(false);
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  // Dropdown Picker Handlers
  const openCountryPicker = () => {
    triggerHaptic('light');
    setSearchQuery('');
    setPickerConfig({ visible: true, type: 'country', data: COUNTRIES });
  };

  const openCityPicker = () => {
    if (!country) {
      Alert.alert('Select Country', 'Please select a country first to choose a city.');
      return;
    }
    triggerHaptic('light');
    setSearchQuery('');
    const cityList = getCitiesForCountry(country);
    setPickerConfig({ visible: true, type: 'city', data: cityList });
  };

  const openBrokerPicker = () => {
    triggerHaptic('light');
    setSearchQuery('');
    setPickerConfig({ visible: true, type: 'broker', data: BROKERS });
  };

  const handleSelectOption = (item) => {
    triggerHaptic('light');
    if (pickerConfig.type === 'country') {
      const countryChanged = item !== country;
      setCountry(item);
      const code = getCountryDialCode(item);
      setCountryCode(code);
      setCity('');
      if (countryChanged) {
        setPhone('');
        setWhatsapp('');
      }
    } else if (pickerConfig.type === 'city') {
      setCity(item);
    } else if (pickerConfig.type === 'broker') {
      setBrokerName(item);
      if (DEMO_SERVERS[item]) {
        setDemoAccountServer(DEMO_SERVERS[item][0]);
      }
    }
    setPickerConfig({ visible: false, type: '', data: [] });
  };

  const filteredDropdownData = useMemo(() => {
    if (!searchQuery.trim()) return pickerConfig.data;
    return pickerConfig.data.filter((i) => i.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [searchQuery, pickerConfig.data]);

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        
        {/* Header & Navigation Bar */}
        <View style={[styles.navbar, { paddingTop: insets.top + 10 }]}>
          {currentStep > 1 ? (
            <TouchableOpacity style={styles.navBtn} onPress={handlePrevStep}>
              <Icon name="arrow-left" size={24} color={COLORS.white} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.navBtn} onPress={() => navigation.goBack()}>
              <Icon name="close" size={24} color={COLORS.grey} />
            </TouchableOpacity>
          )}

          <View style={styles.navCenter}>
            <Text style={styles.navTitle}>Setup Account</Text>
            <Text style={styles.navStepText}>Step {currentStep} of 3</Text>
          </View>

          <View style={{ width: 36 }} />
        </View>

        {/* Stepper Progress Indicator */}
        <View style={styles.stepperContainer}>
          <View style={styles.stepsRow}>
            {/* Step 1 */}
            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, currentStep >= 1 && styles.stepCircleActive]}>
                {currentStep > 1 ? (
                  <Icon name="check" size={16} color="#0B0D10" />
                ) : (
                  <Text style={[styles.stepNumber, currentStep >= 1 && styles.stepNumberActive]}>1</Text>
                )}
              </View>
              <Text style={[styles.stepLabel, currentStep >= 1 && styles.stepLabelActive]}>Personal</Text>
            </View>

            <View style={[styles.stepDivider, currentStep >= 2 && styles.stepDividerActive]} />

            {/* Step 2 */}
            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, currentStep >= 2 && styles.stepCircleActive]}>
                {currentStep > 2 ? (
                  <Icon name="check" size={16} color="#0B0D10" />
                ) : (
                  <Text style={[styles.stepNumber, currentStep >= 2 && styles.stepNumberActive]}>2</Text>
                )}
              </View>
              <Text style={[styles.stepLabel, currentStep >= 2 && styles.stepLabelActive]}>Demo MT5</Text>
            </View>

            <View style={[styles.stepDivider, currentStep >= 3 && styles.stepDividerActive]} />

            {/* Step 3 */}
            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, currentStep >= 3 && styles.stepCircleActive]}>
                <Text style={[styles.stepNumber, currentStep >= 3 && styles.stepNumberActive]}>3</Text>
              </View>
              <Text style={[styles.stepLabel, currentStep >= 3 && styles.stepLabelActive]}>Real MT5</Text>
            </View>
          </View>

          {/* Animated Progress Bar */}
          <View style={styles.progressBarTrack}>
            <Animated.View
              style={[
                styles.progressBarFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
        </View>

        {/* Form Body Content */}
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 115 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* STEP 1: PERSONAL DETAILS & AVATAR */}
          {currentStep === 1 && (
            <View style={styles.stepContent}>
              
              {/* Avatar Section */}
              <View style={styles.avatarSection}>
                <TouchableOpacity
                  style={styles.avatarContainer}
                  activeOpacity={0.8}
                  onPress={() => setShowPhotoPicker(true)}
                >
                  {avatarUri ? (
                    <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.avatarLetter}>
                        {name ? name.charAt(0).toUpperCase() : 'K'}
                      </Text>
                    </View>
                  )}
                  <View style={styles.cameraBadge}>
                    <Icon name="camera" size={16} color="#0B0D10" />
                  </View>
                </TouchableOpacity>
                <Text style={styles.avatarHint}>Tap to upload Profile Picture</Text>
              </View>

              {/* Personal Details Card */}
              <View style={styles.card}>
                <Text style={styles.cardHeading}>Personal Information</Text>

                {/* 1. Full Name */}
                <View style={styles.field}>
                  <Text style={styles.label}>Full Name *</Text>
                  <View style={styles.inputWrapper}>
                    <Icon name="account-outline" size={20} color={COLORS.grey} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      value={name}
                      onChangeText={setName}
                      placeholder="e.g. John Doe"
                      placeholderTextColor="#555"
                      autoCapitalize="words"
                    />
                  </View>
                </View>

                {/* 2. Email Address */}
                <View style={styles.field}>
                  <Text style={styles.label}>Email Address</Text>
                  <View style={[styles.inputWrapper, styles.inputDisabled]}>
                    <Icon name="email-outline" size={20} color={COLORS.grey} style={styles.inputIcon} />
                    <TextInput
                      style={[styles.input, { color: '#888' }]}
                      value={email}
                      editable={false}
                      placeholder="user@example.com"
                      placeholderTextColor="#555"
                    />
                    <Icon name="lock" size={16} color="#555" />
                  </View>
                </View>

                {/* 3. Country & 4. City Dropdowns */}
                <View style={styles.rowFields}>
                  <View style={[styles.field, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.label}>Country *</Text>
                    <TouchableOpacity style={styles.dropdownBtn} activeOpacity={0.7} onPress={openCountryPicker}>
                      <Icon name="earth" size={18} color={country ? COLORS.gold : COLORS.grey} style={styles.inputIcon} />
                      <Text style={[styles.dropdownBtnText, !country && { color: '#555' }]} numberOfLines={1}>
                        {country || 'Select'}
                      </Text>
                      <Icon name="chevron-down" size={18} color={COLORS.grey} />
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.field, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.label}>City (Optional)</Text>
                    <TouchableOpacity style={styles.dropdownBtn} activeOpacity={0.7} onPress={openCityPicker}>
                      <Icon name="city-variant-outline" size={18} color={city ? COLORS.white : COLORS.grey} style={styles.inputIcon} />
                      <Text style={[styles.dropdownBtnText, !city && { color: '#555' }]} numberOfLines={1}>
                        {city || 'Select'}
                      </Text>
                      <Icon name="chevron-down" size={18} color={COLORS.grey} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* 5. Gender Selector */}
                <View style={styles.field}>
                  <Text style={styles.label}>Gender</Text>
                  <View style={styles.genderRow}>
                    {[
                      { id: 'male', label: 'Male', icon: 'gender-male' },
                      { id: 'female', label: 'Female', icon: 'gender-female' },
                      { id: 'other', label: 'Other', icon: 'account-question-outline' },
                    ].map((g) => (
                      <TouchableOpacity
                        key={g.id}
                        style={[styles.genderCard, gender === g.id && styles.genderCardActive]}
                        activeOpacity={0.7}
                        onPress={() => {
                          triggerHaptic('light');
                          setGender(g.id);
                        }}
                      >
                        <Icon
                          name={g.icon}
                          size={20}
                          color={gender === g.id ? '#0B0D10' : COLORS.grey}
                        />
                        <Text style={[styles.genderLabel, gender === g.id && styles.genderLabelActive]}>
                          {g.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* 6. Phone Number */}
                <View style={styles.field}>
                  <Text style={styles.label}>Phone Number *</Text>
                  <View style={styles.inputWrapper}>
                    <View style={styles.countryCodeBadge}>
                      <Text style={styles.countryCodeText}>{countryCode}</Text>
                    </View>
                    <TextInput
                      style={styles.input}
                      value={phone}
                      onChangeText={(val) => {
                        const num = val.replace(/[^0-9]/g, '');
                        setPhone(num);
                        if (!whatsapp) setWhatsapp(num);
                      }}
                      placeholder="3001234567"
                      placeholderTextColor="#555"
                      keyboardType="numeric"
                      maxLength={15}
                    />
                  </View>
                </View>

                {/* 7. WhatsApp Number */}
                <View style={styles.field}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>WhatsApp Number</Text>
                    {phone && whatsapp !== phone && (
                      <TouchableOpacity onPress={() => setWhatsapp(phone)}>
                        <Text style={styles.sameAsPhone}>Same as Phone</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.countryCodeBadge, { borderColor: 'rgba(37, 211, 102, 0.3)' }]}>
                      <Text style={[styles.countryCodeText, { color: '#25D366' }]}>{countryCode}</Text>
                    </View>
                    <TextInput
                      style={styles.input}
                      value={whatsapp}
                      onChangeText={(val) => setWhatsapp(val.replace(/[^0-9]/g, ''))}
                      placeholder="3001234567"
                      placeholderTextColor="#555"
                      keyboardType="numeric"
                      maxLength={15}
                    />
                  </View>
                </View>
              </View>

              {/* Continue to Step 2 Button */}
              <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={handleNextStep}>
                <Text style={styles.primaryBtnText}>Continue to Step 2 (Demo Account)</Text>
                <Icon name="arrow-right" size={20} color="#0B0D10" />
              </TouchableOpacity>
            </View>
          )}

          {/* STEP 2: DEMO MT5 ACCOUNT & VISUAL GUIDE */}
          {currentStep === 2 && (
            <View style={styles.stepContent}>
              
              {/* Exness Banner & Partner Link */}
              <View style={styles.guideCard}>
                <View style={styles.guideHeader}>
                  <View style={styles.guideIconWrapper}>
                    <Icon name="robot" size={24} color={COLORS.gold} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.guideTitle}>Link MT5 Demo Account</Text>
                    <Text style={styles.guideSubtitle}>Strictly required to test our automated AI Bots in a virtual demo environment.</Text>
                  </View>
                </View>

                {/* Exness Partner CTA */}
                <TouchableOpacity
                  style={styles.exnessBtn}
                  activeOpacity={0.8}
                  onPress={() => {
                    triggerHaptic('light');
                    Linking.openURL(exnessLink);
                  }}
                >
                  <Icon name="open-in-new" size={18} color="#0B0D10" />
                  <Text style={styles.exnessBtnText}>Open Free Exness Demo Account</Text>
                </TouchableOpacity>

                {/* 3-Step Guide Timeline */}
                <View style={styles.timeline}>
                  {[
                    { step: '1', title: 'Register on Exness', desc: 'Click the button above to create a free broker account.' },
                    { step: '2', title: 'Create MT5 Demo Account', desc: 'In your broker dashboard, select Open Demo MT5 Account.' },
                    { step: '3', title: 'Copy MT5 Account Number', desc: 'Enter your Demo MT5 account number & server below.' },
                  ].map((item, idx) => (
                    <View key={idx} style={styles.timelineRow}>
                      <View style={styles.timelineIndicator}>
                        <View style={styles.timelineNumBg}>
                          <Text style={styles.timelineNumText}>{item.step}</Text>
                        </View>
                        {idx !== 2 && <View style={styles.timelineLine} />}
                      </View>
                      <View style={styles.timelineContent}>
                        <Text style={styles.timelineTitle}>{item.title}</Text>
                        <Text style={styles.timelineDesc}>{item.desc}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              {/* Demo Account Form */}
              <View style={styles.card}>
                <Text style={styles.cardHeading}>Demo Account Credentials</Text>

                {/* Broker Selection */}
                <View style={styles.field}>
                  <Text style={styles.label}>Broker Name</Text>
                  <TouchableOpacity style={styles.dropdownBtn} activeOpacity={0.7} onPress={openBrokerPicker}>
                    <Icon name="bank" size={18} color={COLORS.gold} style={styles.inputIcon} />
                    <Text style={styles.dropdownBtnText}>{brokerName}</Text>
                    <Icon name="chevron-down" size={18} color={COLORS.grey} />
                  </TouchableOpacity>
                </View>

                {/* Demo MT5 Account Number */}
                <View style={styles.field}>
                  <Text style={styles.label}>Demo Account Number *</Text>
                  <View style={styles.inputWrapper}>
                    <Icon name="pound" size={20} color={COLORS.grey} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      value={demoAccountId}
                      onChangeText={(val) => setDemoAccountId(val.replace(/[^0-9]/g, ''))}
                      placeholder="e.g. 50293847"
                      placeholderTextColor="#555"
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                {/* Demo MT5 Server */}
                <View style={styles.field}>
                  <Text style={styles.label}>Demo Server Name</Text>
                  <View style={styles.inputWrapper}>
                    <Icon name="server-network" size={20} color={COLORS.grey} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      value={demoAccountServer}
                      onChangeText={setDemoAccountServer}
                      placeholder="e.g. Exness-MT5Trial"
                      placeholderTextColor="#555"
                    />
                  </View>
                </View>
              </View>

              {/* Navigation Actions */}
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.8} onPress={handlePrevStep}>
                  <Icon name="arrow-left" size={20} color={COLORS.white} />
                  <Text style={styles.secondaryBtnText}>Back</Text>
                </TouchableOpacity>

                <TouchableOpacity style={[styles.primaryBtn, { flex: 2 }]} activeOpacity={0.8} onPress={handleNextStep}>
                  <Text style={styles.primaryBtnText}>Continue to Step 3</Text>
                  <Icon name="arrow-right" size={20} color="#0B0D10" />
                </TouchableOpacity>
              </View>

            </View>
          )}

          {/* STEP 3: REAL MT5 ACCOUNT SETUP */}
          {currentStep === 3 && (
            <View style={styles.stepContent}>
              
              <View style={styles.card}>
                <Text style={styles.cardHeading}>Real MT5 Credentials</Text>

                {/* Real MT5 Account Number */}
                <View style={styles.field}>
                  <Text style={styles.label}>Real Account Number (Optional)</Text>
                  <View style={styles.inputWrapper}>
                    <Icon name="pound" size={20} color={COLORS.grey} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      value={realAccountId}
                      onChangeText={(val) => setRealAccountId(val.replace(/[^0-9]/g, ''))}
                      placeholder="e.g. 313133131"
                      placeholderTextColor="#555"
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                {/* Real MT5 Server */}
                <View style={styles.field}>
                  <Text style={styles.label}>Real Server Name</Text>
                  <View style={styles.inputWrapper}>
                    <Icon name="server-network" size={20} color={COLORS.grey} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      value={realAccountServer}
                      onChangeText={setRealAccountServer}
                      placeholder="e.g. Exness-MT5Real"
                      placeholderTextColor="#555"
                    />
                  </View>
                </View>

                {/* Real Email */}
                <View style={styles.field}>
                  <Text style={styles.label}>Real Account Email (Optional)</Text>
                  <View style={styles.inputWrapper}>
                    <Icon name="email-outline" size={20} color={COLORS.grey} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      value={realAccountEmail}
                      onChangeText={setRealAccountEmail}
                      placeholder="Email registered with broker"
                      placeholderTextColor="#555"
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>
                </View>
              </View>

              {/* Action Buttons: Skip vs Complete */}
              <TouchableOpacity
                style={styles.primaryBtn}
                activeOpacity={0.8}
                disabled={saving}
                onPress={() => handleCompleteProfile(false)}
              >
                {saving ? (
                  <ActivityIndicator color="#0B0D10" size="small" />
                ) : (
                  <>
                    <Text style={styles.primaryBtnText}>Complete Profile & Finish</Text>
                    <Icon name="check-circle" size={20} color="#0B0D10" />
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.skipOutlineBtn}
                activeOpacity={0.8}
                disabled={saving}
                onPress={() => handleCompleteProfile(true)}
              >
                <Text style={styles.skipOutlineBtnText}>Skip Real Account for Now</Text>
              </TouchableOpacity>

            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>

      {/* PHOTO PICKER BOTTOM SHEET MODAL */}
      <Modal visible={showPhotoPicker} transparent animationType="fade" onRequestClose={() => setShowPhotoPicker(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalDismissArea} activeOpacity={1} onPress={() => setShowPhotoPicker(false)} />
          <View style={[styles.photoSheet, { paddingBottom: insets.bottom > 0 ? insets.bottom + 10 : 25 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.photoSheetTitle}>Select Profile Picture</Text>
            
            <TouchableOpacity style={styles.photoSheetOption} onPress={handleLaunchCamera}>
              <View style={[styles.photoOptionIcon, { backgroundColor: 'rgba(216,180,89, 0.15)' }]}>
                <Icon name="camera" size={22} color={COLORS.gold} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.photoOptionText}>Take Photo (Camera)</Text>
                <Text style={styles.photoOptionSub}>Capture a new photo with camera</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.photoSheetOption} onPress={handleLaunchGallery}>
              <View style={[styles.photoOptionIcon, { backgroundColor: 'rgba(33, 150, 243, 0.15)' }]}>
                <Icon name="image-multiple" size={22} color="#2196F3" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.photoOptionText}>Choose from Gallery</Text>
                <Text style={styles.photoOptionSub}>Pick an existing photo from gallery</Text>
              </View>
            </TouchableOpacity>

            {avatarUri && (
              <TouchableOpacity style={styles.photoSheetOption} onPress={handleRemovePhoto}>
                <View style={[styles.photoOptionIcon, { backgroundColor: 'rgba(255, 68, 68, 0.15)' }]}>
                  <Icon name="trash-can-outline" size={22} color="#FF4444" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.photoOptionText, { color: '#FF4444' }]}>Remove Current Photo</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      {/* SEARCHABLE COUNTRY / CITY / BROKER PICKER MODAL */}
      <Modal
        visible={pickerConfig.visible}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerConfig({ visible: false, type: '', data: [] })}
      >
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <TouchableOpacity
            style={styles.modalDismissArea}
            activeOpacity={1}
            onPress={() => setPickerConfig({ visible: false, type: '', data: [] })}
          />
          <View style={[styles.bottomSheet, { paddingBottom: insets.bottom > 0 ? insets.bottom : 20 }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                Select {pickerConfig.type === 'country' ? 'Country' : pickerConfig.type === 'city' ? 'City' : 'Broker'}
              </Text>
              <TouchableOpacity onPress={() => setPickerConfig({ visible: false, type: '', data: [] })}>
                <Icon name="close-circle" size={26} color={COLORS.grey} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchWrapper}>
              <Icon name="magnify" size={22} color={COLORS.grey} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder={`Search ${pickerConfig.type}...`}
                placeholderTextColor="#666"
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCorrect={false}
              />
            </View>

            <FlatList
              data={filteredDropdownData}
              keyExtractor={(item, idx) => item + idx}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isSelected =
                  pickerConfig.type === 'country' ? country === item :
                  pickerConfig.type === 'city' ? city === item : brokerName === item;

                const flag = pickerConfig.type === 'country' ? COUNTRY_DATA[item]?.flag : null;

                return (
                  <TouchableOpacity
                    style={styles.sheetItem}
                    activeOpacity={0.7}
                    onPress={() => handleSelectOption(item)}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {flag && <Text style={{ fontSize: 20, marginRight: 10 }}>{flag}</Text>}
                      <Text style={[styles.sheetItemText, isSelected && styles.sheetItemTextActive]}>
                        {item}
                      </Text>
                    </View>
                    {isSelected && <Icon name="check-circle" size={22} color={COLORS.gold} />}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptySearch}>
                  <Text style={styles.emptySearchText}>No matches found</Text>
                </View>
              }
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* CELEBRATORY SUCCESS MODAL */}
      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.successModalOverlay}>
          <View style={styles.successModalCard}>
            <View style={styles.successBadge}>
              <Icon name="check-decagram" size={48} color="#D8B459" />
            </View>
            <Text style={styles.successTitle}>Profile Setup Completed! 🎉</Text>
            <Text style={styles.successMessage}>
              Your profile and MT5 trading accounts have been successfully saved. You now have full access to KTS AI Bots and automated signals!
            </Text>

            <TouchableOpacity
              style={styles.successBtn}
              activeOpacity={0.85}
              onPress={handleFinishOnboarding}
            >
              <Text style={styles.successBtnText}>Go to Dashboard</Text>
              <Icon name="rocket-launch" size={20} color="#0B0D10" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0D10' },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.screen,
    borderBottomColor: '#283038',
    backgroundColor: '#0B0D10',
    borderBottomWidth: 0,
    paddingBottom: 16,
  },
  navBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  navCenter: { alignItems: 'center' },
  navTitle: { fontSize: 16, fontWeight: '600', color: '#F0F2F4', letterSpacing: 0 },
  navStepText: { fontSize: 12, color: COLORS.gold, fontWeight: '700', marginTop: 2 },
  stepperContainer: {
    paddingHorizontal: SPACING.screen,
    paddingTop: 12,
    borderBottomColor: '#283038',
    backgroundColor: '#0B0D10',
    borderBottomWidth: 0,
    paddingBottom: 20,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  stepItem: { alignItems: 'center', minWidth: 60 },
  stepCircle: {
    backgroundColor: '#283038',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#2A2E35',
    marginBottom: 4,
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  stepCircleActive: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
  stepNumber: { fontSize: 13, color: '#888', fontWeight: '600' },
  stepNumberActive: { color: '#0B0D10' },
  stepLabel: { color: '#888', fontWeight: '600', fontSize: 10 },
  stepLabelActive: { color: COLORS.gold, fontWeight: '700' },
  stepDivider: {
    flex: 1,
    height: 2,
    backgroundColor: '#283038',
    marginHorizontal: 8,
    marginTop: -16,
  },
  stepDividerActive: { backgroundColor: COLORS.gold },
  progressBarTrack: {
    backgroundColor: '#283038',
    borderRadius: 1.5,
    overflow: 'hidden',
    height: 2,
  },
  progressBarFill: { height: '100%', backgroundColor: COLORS.gold },
  scrollContent: { padding: SPACING.screen },
  stepContent: { gap: 16 },
  avatarSection: { alignItems: 'center', marginVertical: 10 },
  avatarContainer: {
    position: 'relative',
    backgroundColor: '#283038',
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 1,
    borderColor: '#454030',
  },
  avatarImage: { width: '100%', height: '100%', borderRadius: 35 },
  avatarPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { color: COLORS.gold, fontSize: 27, fontWeight: '600' },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#15191D',
  },
  avatarHint: { fontSize: 12, color: COLORS.grey, marginTop: 8, fontWeight: '500' },
  card: {
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 16,
  },
  cardHeading: {
    color: COLORS.white,
    marginBottom: 16,
    fontSize: 14,
    fontWeight: '500',
  },
  field: { marginBottom: 16 },
  label: {
    marginBottom: 8,
    color: '#87939D',
    textTransform: 'none',
    letterSpacing: 0,
    fontSize: 11,
    fontWeight: '400',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sameAsPhone: { fontSize: 11, color: COLORS.gold, fontWeight: '700' },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    minHeight: 48,
    borderColor: '#303940',
    borderWidth: 0,
    backgroundColor: '#0F1418',
    borderRadius: 10,
  },
  inputDisabled: { opacity: 0.6 },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: COLORS.white, fontWeight: '500' },
  countryCodeBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(216,180,89, 0.1)',
    borderRadius: 6,
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(216,180,89, 0.25)',
  },
  countryCodeText: { fontSize: 13, color: COLORS.gold, fontWeight: '700' },
  rowFields: { flexDirection: 'row' },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderColor: '#283038',
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderWidth: 0,
    backgroundColor: '#0F1418',
    borderRadius: 10,
  },
  dropdownBtnText: { flex: 1, fontSize: 14, color: COLORS.white, fontWeight: '500' },
  genderRow: { flexDirection: 'row', gap: 10 },
  genderCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0B0D10',
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#283038',
    gap: 6,
  },
  genderCardActive: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
  genderLabel: { fontSize: 13, color: COLORS.grey, fontWeight: '600' },
  genderLabelActive: { color: '#0B0D10', fontWeight: '600' },
  guideCard: {
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 16,
  },
  guideHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  guideIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(216,180,89, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(216,180,89, 0.2)',
  },
  guideTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '500',
  },
  guideSubtitle: { fontSize: 12, color: COLORS.grey, marginTop: 2, lineHeight: 16 },
  exnessBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.gold,
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
    marginBottom: 18,
  },
  exnessBtnText: { fontSize: 13, color: '#0B0D10', fontWeight: '600' },
  timeline: { gap: 12 },
  timelineRow: { flexDirection: 'row', gap: 12 },
  timelineIndicator: { alignItems: 'center', width: 24 },
  timelineNumBg: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(216,180,89, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  timelineNumText: { fontSize: 11, color: COLORS.gold, fontWeight: '600' },
  timelineLine: { width: 2, flex: 1, backgroundColor: '#283038', marginVertical: 4 },
  timelineContent: { flex: 1 },
  timelineTitle: { fontSize: 13, color: COLORS.white, fontWeight: '700' },
  timelineDesc: { fontSize: 11, color: COLORS.grey, marginTop: 2, lineHeight: 16 },
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.gold,
    paddingVertical: 15,
    borderRadius: 14,
    gap: 8,
  },
  primaryBtnText: { fontSize: 14, color: '#0B0D10', fontWeight: '600', letterSpacing: 0.3 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#283038',
    borderRadius: 14,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: '#2A2E35',
    gap: 6,
  },
  secondaryBtnText: { fontSize: 13, color: COLORS.white, fontWeight: '700' },
  skipOutlineBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 14,
    marginTop: 10,
    borderWidth: 1.5,
    borderColor: '#2A2E35',
    backgroundColor: '#15191D',
  },
  skipOutlineBtnText: { fontSize: 13, color: COLORS.grey, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalDismissArea: { flex: 1 },
  photoSheet: {
    backgroundColor: '#15191D',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#283038',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#333',
    alignSelf: 'center',
    marginBottom: 16,
  },
  photoSheetTitle: {
    fontSize: 18,
    color: COLORS.white,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 20,
  },
  photoSheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1A1E24',
    gap: 14,
  },
  photoOptionIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoOptionText: { fontSize: 15, color: COLORS.white, fontWeight: '700' },
  photoOptionSub: { fontSize: 11, color: COLORS.grey, marginTop: 2 },
  bottomSheet: {
    backgroundColor: '#15191D',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    minHeight: '50%',
    padding: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sheetTitle: { fontSize: 18, color: COLORS.white, fontWeight: '600' },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B0D10',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#283038',
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.white,
    fontWeight: '500',
  },
  sheetItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#1A1E24',
  },
  sheetItemText: { fontSize: 15, color: COLORS.grey, fontWeight: '500' },
  sheetItemTextActive: { color: COLORS.gold, fontWeight: '600' },
  emptySearch: { alignItems: 'center', paddingVertical: 30 },
  emptySearchText: { color: '#666', fontSize: 14, marginTop: 8 },
  successModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successModalCard: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
    shadowColor: '#D8B459',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowRadius: 16,
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 24,
  },
  successBadge: {
    backgroundColor: 'rgba(216,180,89, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(216,180,89, 0.3)',
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  successTitle: {
    fontSize: 20,
    color: '#F0F2F4',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
  },
  successMessage: {
    fontSize: 13,
    color: '#87939D',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  successBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D8B459',
    paddingVertical: 15,
    borderRadius: 14,
    shadowColor: '#D8B459',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    shadowOpacity: 0,
    elevation: 0,
  },
  successBtnText: {
    fontSize: 15,
    color: '#0B0D10',
    fontWeight: '600',
    letterSpacing: 0.4,
    marginRight: 6,
  },
});
