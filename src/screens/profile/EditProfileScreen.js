import React, { useEffect, useState, useLayoutEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Image,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../theme/Icon';
import { COLORS } from '../../theme/darkTheme';
import { useContentInsets } from '../../hooks/useContentInsets';
import client from '../../api/client';
import { triggerHaptic } from '../../utils/haptics';
import { setUser } from '../../store/authSlice';
import { storage } from '../../utils/storage';
import { AVATAR_PRESETS, findAvatarPreset, findAvatarPresetFromUrl } from '../../constants/avatarPresets';
import {
  COUNTRY_DATA,
  COUNTRIES,
  formatInternationalPhone,
  getCitiesForCountry,
  getCountryDialCode,
  isCityValidForCountry,
  stripCountryDialCode,
} from '../../constants/locationData';

export const EditProfileScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const insets = useContentInsets();

  const [name, setName] = useState('');
  const [country, setCountry] = useState('Pakistan');
  const [countryCode, setCountryCode] = useState('+92');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [demoAccountId, setDemoAccountId] = useState('');
  const [demoAccountServer, setDemoAccountServer] = useState('Exness-MT5Trial');
  const [realAccountId, setRealAccountId] = useState('');
  const [realAccountServer, setRealAccountServer] = useState('Exness-MT5Real');
  const [avatarPreset, setAvatarPreset] = useState(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(user?.avatar || null);
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);

  const [pickerConfig, setPickerConfig] = useState({ visible: false, type: '', data: [] });
  const [searchQuery, setSearchQuery] = useState('');
  const [exnessLink, setExnessLink] = useState('https://www.exness.com/register/');

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const insRes = await client.get('/referral/context');
      if (insRes.data?.data?.exness_referral_link) {
        setExnessLink(insRes.data.data.exness_referral_link);
      }
    } catch (e) {}

    setLoading(true);
    try {
      const res = await client.get('/profile');
      const u = res.data.data.user;
      setName(u.name || '');
      const userCountry = u.country || 'Pakistan';
      setCountry(userCountry);
      setCountryCode(getCountryDialCode(userCountry) || '+92');
      setCity(u.city || '');

      const rawPhone = stripCountryDialCode(u.phone, userCountry);
      const rawWhatsapp = stripCountryDialCode(u.whatsapp, userCountry);
      setPhone(rawPhone);
      setWhatsapp(rawWhatsapp || rawPhone);

      setDemoAccountId((u.demo_account_id || '').replace(/[^0-9]/g, ''));
      setDemoAccountServer(u.demo_account_server || 'Exness-MT5Trial');
      setRealAccountId((u.real_account_id || '').replace(/[^0-9]/g, ''));
      setRealAccountServer(u.real_account_server || 'Exness-MT5Real');
      setAvatarPreviewUrl(u.avatar || null);
      setAvatarPreset(findAvatarPresetFromUrl(u.avatar)?.id || null);
    } catch (e) {
      console.log('Error loading profile');
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Name is required to save your profile.');
      return;
    }
    if (!country || !getCountryDialCode(country)) {
      Alert.alert('Required', 'Please select a valid country.');
      return;
    }
    if (!isCityValidForCountry(country, city)) {
      Alert.alert('Invalid City', 'Please select a city for the chosen country.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      Alert.alert('Invalid Phone', 'Please enter a valid phone number for the chosen country.');
      return;
    }

    setSaving(true);
    triggerHaptic('light');
    try {
      const cleanPhone = formatInternationalPhone(country, phone);
      const cleanWhatsapp = formatInternationalPhone(country, whatsapp) || cleanPhone;

      const res = await client.put('/profile', {
        name: name.trim(),
        phone: cleanPhone,
        whatsapp: cleanWhatsapp,
        country: country.trim(),
        city: city.trim(),
        demo_account_id: demoAccountId.trim(),
        demo_account_server: demoAccountServer.trim(),
        real_account_id: realAccountId.trim(),
        real_account_server: realAccountServer.trim(),
        ...(avatarPreset ? { avatar_preset: avatarPreset } : {}),
      });

      const updatedUser = res.data?.data?.user;
      if (updatedUser) {
        dispatch(setUser(updatedUser));
        await storage.setUser(updatedUser);
      }

      triggerHaptic('success');
      Alert.alert('Success', 'Profile updated successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      triggerHaptic('heavy');
      Alert.alert('Error', e.response?.data?.message || e.message || 'Failed to update profile');
    }
    setSaving(false);
  };

  const openCountryPicker = () => {
    triggerHaptic('light');
    setSearchQuery('');
    setPickerConfig({ visible: true, type: 'country', data: COUNTRIES });
  };

  const openCityPicker = () => {
    if (!country) {
      Alert.alert('Select Country', 'Please select a country first to view its cities.');
      return;
    }
    triggerHaptic('light');
    setSearchQuery('');
    const cityData = getCitiesForCountry(country);
    setPickerConfig({ visible: true, type: 'city', data: cityData });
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
    } else {
      setCity(item);
    }
    setPickerConfig({ visible: false, type: '', data: [] });
  };

  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return pickerConfig.data;
    return pickerConfig.data.filter((item) => item.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [searchQuery, pickerConfig.data]);

  const selectedAvatar = useMemo(() => findAvatarPreset(avatarPreset), [avatarPreset]);

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.gold} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.navbar, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Edit Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Profile Avatar</Text>
          <View style={styles.avatarSection}>
            <View style={styles.avatarPreviewWrap}>
              {selectedAvatar ? (
                <Image source={selectedAvatar.source} style={styles.avatarPreview} />
              ) : avatarPreviewUrl ? (
                <Image source={{ uri: avatarPreviewUrl }} style={styles.avatarPreview} />
              ) : (
                <View style={[styles.avatarPreview, styles.avatarFallback]}>
                  <Icon name="account" size={48} color="#0B0D10" />
                </View>
              )}
            </View>
            <View style={styles.avatarCopy}>
              <Text style={styles.avatarTitle}>{selectedAvatar?.label || 'Choose your look'}</Text>
              <Text style={styles.avatarSubtitle}>Select from 44 profile avatars. Your choice appears across profile and chat.</Text>
              <TouchableOpacity style={styles.avatarChooseBtn} onPress={() => setAvatarModalVisible(true)}>
                <Icon name="image-multiple-outline" size={18} color="#CDB16C" />
                <Text style={styles.avatarChooseText}>Choose Avatar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Personal Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Personal Details</Text>

          {/* Full Name */}
          <View style={styles.field}>
            <Text style={styles.label}>Full Name *</Text>
            <View style={styles.inputWrapper}>
              <Icon name="account-outline" size={20} color={COLORS.grey} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="John Doe"
                placeholderTextColor="#555"
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* Country & City Dropdowns */}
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
              <Text style={styles.label}>City</Text>
              <TouchableOpacity style={styles.dropdownBtn} activeOpacity={0.7} onPress={openCityPicker}>
                <Icon name="city-variant-outline" size={18} color={city ? COLORS.white : COLORS.grey} style={styles.inputIcon} />
                <Text style={[styles.dropdownBtnText, !city && { color: '#555' }]} numberOfLines={1}>
                  {city || 'Select'}
                </Text>
                <Icon name="chevron-down" size={18} color={COLORS.grey} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Phone Number */}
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

          {/* WhatsApp Number */}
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

        {/* Exness Link CTA */}
        <TouchableOpacity
          style={styles.exnessBtn}
          onPress={() => {
            triggerHaptic('light');
            Linking.openURL(exnessLink);
          }}
        >
          <Icon name="link-variant" size={20} color="#CDB16C" />
          <Text style={styles.exnessBtnText}>Create Exness Account (Partner Link)</Text>
        </TouchableOpacity>

        {/* Demo Account */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icon name="robot-outline" size={22} color={COLORS.gold} />
            <Text style={styles.cardTitleLine}>Demo MT5 Account (For Bot Testing)</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Demo Account Number</Text>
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

        {/* Real Account */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icon name="shield-check" size={22} color="#00C853" />
            <Text style={styles.cardTitleLine}>Real MT5 Account (For Live Trading)</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Real Account Number</Text>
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
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving} activeOpacity={0.8}>
          {saving ? <ActivityIndicator color="#0B0D10" /> : <Text style={styles.saveBtnText}>Save Profile</Text>}
        </TouchableOpacity>
      </ScrollView>

      {/* Bottom Sheet Dropdown Modal */}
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
              <Text style={styles.sheetTitle}>Select {pickerConfig.type === 'country' ? 'Country' : 'City'}</Text>
              <TouchableOpacity onPress={() => setPickerConfig({ visible: false, type: '', data: [] })}>
                <Icon name="close-circle" size={26} color={COLORS.grey} />
              </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View style={styles.searchWrapper}>
              <Icon name="magnify" size={22} color={COLORS.grey} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder={`Search ${pickerConfig.type === 'country' ? 'Country' : 'City'}...`}
                placeholderTextColor="#666"
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCorrect={false}
              />
            </View>

            <FlatList
              data={filteredData}
              keyExtractor={(item, idx) => item + idx}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 20 }}
              renderItem={({ item }) => {
                const isSelected = (pickerConfig.type === 'country' ? country : city) === item;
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
                  <Icon name="text-search" size={40} color="#333" />
                  <Text style={styles.emptySearchText}>No results found</Text>
                </View>
              }
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={avatarModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAvatarModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalDismissArea} activeOpacity={1} onPress={() => setAvatarModalVisible(false)} />
          <View style={[styles.avatarSheet, { paddingBottom: insets.bottom > 0 ? insets.bottom : 20 }]}>
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Choose Avatar</Text>
                <Text style={styles.avatarSheetSubtitle}>Tap an avatar to select it</Text>
              </View>
              <TouchableOpacity onPress={() => setAvatarModalVisible(false)}>
                <Icon name="close-circle" size={28} color={COLORS.grey} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={AVATAR_PRESETS}
              numColumns={4}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.avatarGrid}
              renderItem={({ item }) => {
                const isSelected = avatarPreset === item.id;
                return (
                  <TouchableOpacity
                    style={[styles.avatarGridItem, isSelected && styles.avatarGridItemSelected]}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`Select ${item.label} avatar`}
                    onPress={() => {
                      triggerHaptic('light');
                      setAvatarPreset(item.id);
                      setAvatarModalVisible(false);
                    }}
                  >
                    <Image source={item.source} style={styles.avatarGridImage} />
                    {isSelected && (
                      <View style={styles.avatarSelectedBadge}>
                        <Icon name="check" size={14} color="#0B0D10" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              }}
            />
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
    paddingHorizontal: 16,
    borderBottomColor: '#283038',
    zIndex: 10,
    backgroundColor: '#0B0D10',
    borderBottomWidth: 0,
    paddingBottom: 16,
  },
  backBtn: { padding: 4 },
  navTitle: { fontSize: 16, fontWeight: '600', color: '#F0F2F4', letterSpacing: 0 },
  content: {
    padding: 20,
    paddingBottom: 132,
  },

  card: {
    borderColor: '#283038',
    borderRadius: 18,
    shadowOpacity: 0,
    elevation: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
    padding: 0,
    marginBottom: 30,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#252D35',
  },
  cardTitle: {
    color: COLORS.white,
    letterSpacing: 0,
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 18,
  },
  cardTitleLine: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '500',
  },
  avatarSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 16,
  },
  avatarPreviewWrap: {
    borderRadius: 44,
    borderColor: '#454030',
    borderWidth: 0,
    padding: 0,
  },
  avatarPreview: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarFallback: { backgroundColor: COLORS.gold, alignItems: 'center', justifyContent: 'center' },
  avatarCopy: { flex: 1, marginLeft: 16 },
  avatarTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '500',
  },
  avatarSubtitle: { color: COLORS.grey, fontSize: 11, lineHeight: 16, marginTop: 4 },
  avatarChooseBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
    backgroundColor: '#252B31',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 7,
  },
  avatarChooseText: {
    color: '#CDB16C',
    fontSize: 11,
    fontWeight: '500',
  },

  field: { marginBottom: 16 },
  rowFields: { flexDirection: 'row' },
  label: {
    marginBottom: 8,
    textTransform: 'none',
    letterSpacing: 0,
    fontSize: 11,
    color: '#8D99A3',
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
    borderColor: '#303940',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 10,
    minHeight: 48,
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: COLORS.white, fontWeight: '500' },

  countryCodeBadge: {
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 10,
    borderColor: 'rgba(216,180,89, 0.25)',
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: 0,
  },
  countryCodeText: {
    fontSize: 13,
    color: COLORS.gold,
    fontWeight: '700',
  },

  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderColor: '#303940',
    minHeight: 48,
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 10,
  },
  dropdownBtnText: { flex: 1, fontSize: 14, color: COLORS.white, fontWeight: '500' },

  exnessBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
    backgroundColor: '#1C232A',
  },
  exnessBtnText: {
    fontSize: 13,
    color: '#CDB16C',
    fontWeight: '500',
  },

  saveBtn: {
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    marginTop: 8,
    borderRadius: 10,
    paddingVertical: 14,
  },
  saveBtnText: { fontSize: 15, color: '#0B0D10', fontWeight: '600', letterSpacing: 0 },

  /* Bottom Sheet Styles */
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalDismissArea: { flex: 1 },
  bottomSheet: {
    backgroundColor: '#15191D',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    minHeight: '50%',
    padding: 20,
  },
  avatarSheet: {
    backgroundColor: '#15191D',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '72%',
    padding: 20,
  },
  avatarSheetSubtitle: { color: COLORS.grey, fontSize: 12, marginTop: 3 },
  avatarGrid: { paddingTop: 4, paddingBottom: 24 },
  avatarGridItem: {
    width: '23%',
    aspectRatio: 1,
    margin: '1%',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#283038',
    overflow: 'hidden',
  },
  avatarGridItemSelected: { borderColor: COLORS.gold },
  avatarGridImage: { width: '100%', height: '100%' },
  avatarSelectedBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sheetTitle: { color: COLORS.white, fontSize: 18, fontWeight: '600' },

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
});
