import { useAppTheme } from '../../context/ThemeContext';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch } from '../../theme/native';
import Icon from '../../theme/Icon';
import { useDispatch, useSelector } from 'react-redux';
import { CurrencySwitcher } from '../../components/common/CurrencySwitcher';
import { useContentInsets } from '../../hooks/useContentInsets';
import { triggerHaptic } from '../../utils/haptics';
import { toggleHaptic } from '../../store/appSettingsSlice';
import { AnimatedScreen } from '../../components/common/AnimatedScreen';
import { InteractiveTourGuide } from '../../components/common/InteractiveTourGuide';
import { ChatAvatar } from '../../components/common/ChatAvatar';
import { referralApi } from '../../api/referrals';

const COLORS = {
  bg: '#0B0D10',
  card: '#12161A',
  border: '#1E2329',
  gold: '#D8B459',
  white: '#F0F2F4',
  grey: '#A0A0A0',
  greyDark: '#444444'
};

export const MoreScreen = ({ navigation }) => {
  const insets = useContentInsets();
  const { preference: themeMode, setMode: setThemeMode } = useAppTheme();
  const user = useSelector(state => state.auth.user);
  const dispatch = useDispatch();
  const [showTour, setShowTour] = useState(false);
  const [partnerProgramVisible, setPartnerProgramVisible] = useState(false);
  const hapticEnabled = useSelector(state => state.appSettings?.hapticEnabled ?? true);

  useEffect(() => {
    referralApi.getContext().then(response => {
      const data = response.data?.data;
      setPartnerProgramVisible(Boolean(data?.can_apply_partner || data?.application_status));
    }).catch(() => setPartnerProgramVisible(false));
  }, []);

  const sections = [
    {
      title: 'Trading & Automation',
      items: [
        { icon: 'chart-timeline-variant', iconColor: '#00C853', label: 'Market Signals', screen: 'Markets', isTab: true },
        { icon: 'robot-outline', iconColor: '#FFD700', label: 'AI Trading Bots', screen: 'Bots', isTab: true },
      ]
    },
    {
      title: 'Learning & Practice',
      items: [
        { icon: 'compass-outline', iconColor: '#FFD700', label: 'App walkthrough', isTour: true },
        { icon: 'school-outline', iconColor: '#2196F3', label: 'Trading Academy', screen: 'Education' },
        { icon: 'monitor-dashboard', iconColor: '#00BCD4', label: 'Demo Account', screen: 'Demo' },
      ]
    },
    {
      title: 'Billing Records',
      items: [
        { icon: 'history', iconColor: '#9E9E9E', label: 'Payment History', screen: 'PaymentHistory' },
      ]
    },
    {
      title: 'Account & Settings',
      items: [
        { icon: 'key-outline', iconColor: '#D8B459', label: 'Investor Details', screen: 'PartnerInvestorAccounts' },
        { icon: 'account-circle-outline', iconColor: '#9C27B0', label: 'My Profile', screen: 'Profile' },
        ...(partnerProgramVisible ? [{ icon: 'account-multiple-plus-outline', iconColor: '#FFD700', label: 'KTS Partner Program', screen: 'PartnerApplication' }] : []),
        { icon: 'bell-outline', iconColor: '#FF9800', label: 'Notification Settings', screen: 'NotificationSettings' },
        { icon: 'vibrate', iconColor: '#E91E63', label: 'Haptic Feedback', isToggle: true },
      ]
        },
    {
      title: 'Support & Legal',
      items: [
        { icon: 'help-circle-outline', iconColor: '#4CAF50', label: 'Help Center', screen: 'Support' },
        { icon: 'shield-check-outline', iconColor: '#607D8B', label: 'Privacy Policy', screen: 'Legal', params: { slug: 'privacy-policy' } },
        { icon: 'file-certificate-outline', iconColor: '#00BCD4', label: 'Terms & Conditions', screen: 'Legal', params: { slug: 'terms-conditions' } },
      ]
    }
  ];

  const shortcuts = [...sections[0].items, ...sections[1].items.filter(item => !item.isTour)];
  const shortcutDescriptions = {
    Markets: 'Setups & trade levels', Bots: 'MT5 automation',
    Education: 'Courses & video lessons', Demo: 'Practice & account setup',
  };
  const menuSections = sections.map(section => ({ ...section, items: section.items.filter(item => !shortcuts.includes(item)) })).filter(section => section.items.length);

  const handleNav = (item) => {
    triggerHaptic('light');
    if (item.isTour) {
      setShowTour(true);
      return;
    }
    if (item.isToggle) {
      dispatch(toggleHaptic());
      return;
    }

    if (item.isTab) {
      navigation.navigate(item.screen);
    } else {
      navigation.navigate(item.screen, item.params);
    }
  };

  return (
    <AnimatedScreen style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 115 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View><Text style={styles.eyebrow}>KTS MARKETS</Text><Text style={styles.headerTitle}>Your workspace</Text></View>
          <Icon name="view-grid-outline" size={20} color="#6F7982" />
        </View>

        <TouchableOpacity style={styles.profileCard} onPress={() => navigation.navigate('Profile')}>
          <ChatAvatar name={user?.name} avatar={user?.avatar} size={46} />
          <View style={styles.profileCopy}><Text style={styles.profileName} numberOfLines={1}>{user?.name || 'Your account'}</Text><Text style={styles.profileHint}>Account & profile settings</Text></View>
          <Icon name="chevron-right" size={19} color="#84909A" />
        </TouchableOpacity>
        <View style={styles.topWidget}>
          <View style={styles.currencyCopy}><Icon name="currency-usd" size={19} color={COLORS.gold} /><Text style={styles.currencyLabel}>Display currency</Text></View>
          <CurrencySwitcher compact />
        </View>

        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <View style={styles.themePanel}>
            <Text style={styles.themeDescription}>System follows your phone's appearance</Text>
            <View style={styles.themeChoices}>{[{mode:'system',label:'System',icon:'theme-light-dark'},{mode:'light',label:'Light',icon:'white-balance-sunny'},{mode:'dark',label:'Dark',icon:'weather-night'}].map(option=><TouchableOpacity key={option.mode} accessibilityRole="radio" accessibilityState={{selected:themeMode===option.mode}} accessibilityLabel={option.label+' theme'} onPress={()=>setThemeMode(option.mode)} style={[styles.themeChoice,themeMode===option.mode&&styles.themeChoiceSelected]}><Icon name={option.icon} size={18} color={themeMode===option.mode?'#D8B459':'#87939D'}/><Text style={[styles.themeChoiceText,themeMode===option.mode&&styles.themeChoiceTextSelected]}>{option.label}</Text></TouchableOpacity>)}</View>
          </View>
        </View>

        <View style={styles.shortcutGrid}>
          {shortcuts.map(item => <TouchableOpacity key={item.screen} style={styles.shortcutCard} onPress={() => handleNav(item)} activeOpacity={0.75}>
            <View style={styles.shortcutTop}><Icon name={item.icon} size={22} color="#CDB16C" /><Icon name="arrow-top-right" size={16} color="#64717C" /></View>
            <Text style={styles.shortcutTitle}>{item.label}</Text>
            <Text style={styles.shortcutDescription}>{shortcutDescriptions[item.screen]}</Text>
          </TouchableOpacity>)}
        </View>
        {menuSections.map((section, si) => (
          <View key={si} style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.cardGroup}>
              {section.items.map((item, ii) => (
                <TouchableOpacity
                  key={ii}
                  style={[styles.menuRow, ii !== section.items.length - 1 && styles.borderBottom]}
                  activeOpacity={item.isToggle ? 1 : 0.7}
                  onPress={() => handleNav(item)}
                >
                  <View style={styles.iconWrapper}>
                    <Icon name={item.icon} size={19} color="#9DA7B0" />
                  </View>
                  <Text style={styles.menuLabel}>{item.label}</Text>

                  {item.isToggle ? (
                    <Switch
                      trackColor={{ false: '#1E2329', true: '#776339' }}
                      thumbColor={hapticEnabled ? COLORS.gold : '#A0A0A0'}
                      ios_backgroundColor="#1E2329"
                      onValueChange={() => {
                        triggerHaptic('light');
                        dispatch(toggleHaptic());
                      }}
                      value={hapticEnabled}
                    />
                  ) : (
                    <Icon name="chevron-right" size={18} color="#73808A" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <Text style={styles.version}>KTS Markets v1.0.13</Text>
      </ScrollView>

      <InteractiveTourGuide
        visible={showTour}
        onClose={() => setShowTour(false)}
        onNavigateFeature={(screen, params) => {
          if (params) navigation.navigate(screen, params);
          else navigation.navigate(screen);
        }}
      />
    </AnimatedScreen>
  );
};

const styles = StyleSheet.create({
  themePanel:{backgroundColor:'#15191D',borderRadius:16,padding:16},themeDescription:{color:'#87939D',fontSize:12,marginBottom:14},themeChoices:{flexDirection:'row',gap:10},themeChoice:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingVertical:14,borderRadius:12,borderWidth:1,borderColor:'#303940'},themeChoiceSelected:{backgroundColor:'#302D23',borderColor:'#D8B459'},themeChoiceText:{color:'#A0A0A0',fontSize:13,fontWeight:'500'},themeChoiceTextSelected:{color:'#D8B459'},
  container: { flex: 1, backgroundColor: '#0B0D10' },
  content: { paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 26 },
  eyebrow: { color: '#CDB16C', fontSize: 9, letterSpacing: 1.6, marginBottom: 9 },
  headerTitle: { color: '#F1F3F5', fontSize: 26, fontWeight: '600', letterSpacing: -0.7 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#171B20', borderRadius: 16, padding: 16, marginBottom: 12 },
  profileCopy: { flex: 1 },
  profileName: { color: '#F1F3F5', fontSize: 15, fontWeight: '600' },
  profileHint: { color: '#89949E', fontSize: 11, marginTop: 5 },
  topWidget: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 3, paddingVertical: 7, marginBottom: 22 },
  currencyCopy: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  currencyLabel: { color: '#89949E', fontSize: 12 },
  shortcutGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 28 },
  shortcutCard: { width: '48%', flexGrow: 1, backgroundColor: '#15191E', padding: 16, borderRadius: 14, minHeight: 123 },
  shortcutTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  shortcutTitle: { color: '#E8ECF0', fontSize: 13, lineHeight: 19, fontWeight: '500' },
  shortcutDescription: { color: '#79858F', fontSize: 10, lineHeight: 16, marginTop: 4 },
  sectionContainer: { marginBottom: 26 },
  sectionTitle: { color: '#727E89', fontSize: 10, fontWeight: '500', marginBottom: 10, paddingHorizontal: 2 },
  cardGroup: { backgroundColor: '#12161A', borderRadius: 14, paddingHorizontal: 14 },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, minHeight: 54 },
  iconWrapper: { width: 23, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  menuLabel: { flex: 1, color: '#DDE3E9', fontSize: 12, fontWeight: '500' },
  borderBottom: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#262D34' },
  version: { color: '#56636E', fontSize: 9, textAlign: 'center', marginTop: 8 },
});
