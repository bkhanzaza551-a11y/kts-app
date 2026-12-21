import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from '../../theme/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../theme/Icon';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { logout } from '../../store/authSlice';
import { triggerHaptic } from '../../utils/haptics';
import { ChatAvatar } from './ChatAvatar';

const { width } = Dimensions.get('window');
const MENU_WIDTH = Math.min(width * 0.82, 340);

const MENU_ITEMS = [
  { icon: 'key-outline', title: 'Investor Details', screen: 'PartnerInvestorAccounts' },
  { icon: 'account-circle-outline', title: 'My Profile', screen: 'Profile' },
  { icon: 'compass-outline', title: 'App walkthrough', isTour: true },
  { icon: 'shield-check-outline', title: 'Security', screen: 'ChangePassword' },
  { icon: 'bell-outline', title: 'Notifications', screen: 'Notifications' },
  { icon: 'cog-outline', title: 'Settings', screen: 'MoreHome' },
  { icon: 'help-circle-outline', title: 'Support & Help', screen: 'Support' },
];

export const SideMenu = ({ isVisible, onClose, onStartTour }) => {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const slideAnim = useRef(new Animated.Value(-MENU_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [shouldRender, setShouldRender] = useState(isVisible);
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (isVisible) {
      setShouldRender(true);
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
      return;
    }

    Animated.parallel([
      Animated.timing(slideAnim, { toValue: -MENU_WIDTH, duration: 250, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) {
        setShouldRender(false);
      }
    });
  }, [isVisible, slideAnim, fadeAnim]);

  if (!shouldRender) {
    return null;
  }

  const backdropAnimatedStyle = { opacity: fadeAnim };
  const topInsetStyle = { paddingTop: insets.top + 12 };
  const menuAnimatedStyle = { transform: [{ translateX: slideAnim }] };
  const versionInsetStyle = { paddingBottom: Math.max(insets.bottom, 16) };

  const navigateToMoreScreen = (screen) => {
    triggerHaptic('light');
    onClose();
    setTimeout(() => {
      navigation.navigate('More', { screen });
    }, 100);
  };

  const handlePress = (item) => {
    if (item.isTour) {
      triggerHaptic('light');
      onClose();
      if (onStartTour) {
        setTimeout(onStartTour, 150);
      }
      return;
    }

    if (item.screen) {
      navigateToMoreScreen(item.screen);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: () => {
            triggerHaptic('light');
            onClose();
            setTimeout(() => {
              dispatch(logout());
            }, 100);
          },
        },
      ],
    );
  };

  return (
    <Modal
      visible={shouldRender}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
    <View style={styles.root} pointerEvents={isVisible ? 'auto' : 'none'}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close side menu"
      >
        <Animated.View style={[styles.backdrop, backdropAnimatedStyle]} />
      </Pressable>

      <Animated.View style={[styles.menuContainer, menuAnimatedStyle]}>
        <View style={[styles.topBar, topInsetStyle]}>
          <View style={styles.brand}>
            <View style={styles.brandMark}><Icon name="chart-timeline-variant" size={18} color="#D8B459" /></View>
            <Text style={styles.brandName}>KTS <Text style={styles.brandAccent}>Markets</Text></Text>
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close side menu">
            <Icon name="close" size={20} color="#98A0A8" />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.profileHeader}
          activeOpacity={0.8}
          onPress={() => navigateToMoreScreen('Profile')}
          accessibilityRole="button"
          accessibilityLabel="See profile"
        >
          <ChatAvatar name={user?.name} avatar={user?.avatar} size={48} />
          <View style={styles.profileInfo}>
            <Text style={styles.profileName} numberOfLines={1}>
              {user?.name || 'KTS Trader'}
            </Text>
            <Text style={styles.profileLink}>Personal account</Text>
          </View>
          <Icon name="chevron-right" size={20} color="#78828A" />
        </TouchableOpacity>

        <View style={styles.menuBody}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.menuScrollContent}
          >
            <Text style={styles.navigationLabel}>Account</Text>
            {MENU_ITEMS.map((item, index) => (
              <React.Fragment key={item.title}>
              {index === 4 && <Text style={[styles.navigationLabel, styles.secondGroup]}>Preferences & support</Text>}
              <TouchableOpacity
                key={item.title}
                style={styles.menuItem}
                activeOpacity={0.65}
                onPress={() => handlePress(item)}
                accessibilityRole="button"
                accessibilityLabel={item.title}
              >
                <View style={styles.menuIconBox}><Icon name={item.icon} size={19} color="#A9B0B7" /></View>
                <Text style={styles.menuText}>{item.title}</Text>
                <Icon name="chevron-right" size={16} color="#687680" />
              </TouchableOpacity>
              </React.Fragment>
            ))}

            <TouchableOpacity
              style={[styles.menuItem, styles.logoutItem]}
              activeOpacity={0.65}
              onPress={handleLogout}
              accessibilityRole="button"
              accessibilityLabel="Log out"
            >
              <Icon name="logout" size={19} color="#E46B71" style={styles.menuIcon} />
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>

            <Text style={[styles.appVersion, versionInsetStyle]}>KTS Markets v1.0.13</Text>
          </ScrollView>
        </View>
      </Animated.View>
    </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, zIndex: 999 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.58)' },
  menuContainer: { position: 'absolute', left: 0, top: 0, bottom: 0, width: MENU_WIDTH, backgroundColor: '#101316', borderTopRightRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden' },
  topBar: { paddingHorizontal: 22, paddingBottom: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center' },
  brandMark: { marginRight: 9 },
  brandName: { fontSize: 15, fontWeight: '700', color: '#F1F2F3', letterSpacing: 0.1 },
  brandAccent: { fontWeight: '400', color: '#D8B459' },
  closeButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  profileHeader: { marginHorizontal: 18, padding: 16, borderRadius: 16, backgroundColor: '#1B2025', flexDirection: 'row', alignItems: 'center' },
  profileInfo: { flex: 1, marginLeft: 12 },
  profileName: { color: '#F1F2F3', fontSize: 16, lineHeight: 22, fontWeight: '600' },
  profileLink: { color: '#929CA5', fontSize: 11, lineHeight: 16, marginTop: 4 },
  menuBody: { flex: 1 },
  menuScrollContent: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 26 },
  navigationLabel: { color: '#68737D', fontSize: 10, fontWeight: '500', letterSpacing: 0.5, marginLeft: 8, marginBottom: 10 },
  secondGroup: { marginTop: 20, paddingTop: 22, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#2A3036' },
  menuItem: { minHeight: 52, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center' },
  menuIconBox: { width: 24, alignItems: 'center', marginRight: 16 },
  menuText: { flex: 1, color: '#D9DEE2', fontSize: 13, fontWeight: '500', lineHeight: 20 },
  logoutItem: { marginTop: 'auto', paddingTop: 20, minHeight: 66 },
  logoutText: { flex: 1, color: '#CB777C', fontSize: 12, fontWeight: '500' },
  menuIcon: { width: 24, marginRight: 16 },
  appVersion: { color: '#515D66', fontSize: 9, paddingTop: 14, textAlign: 'left', paddingLeft: 8 },
});
