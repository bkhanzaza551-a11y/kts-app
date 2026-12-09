import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { logout } from '../../store/authSlice';
import { triggerHaptic } from '../../utils/haptics';
import { findAvatarPresetFromUrl } from '../../constants/avatarPresets';

const { width } = Dimensions.get('window');
const MENU_WIDTH = Math.min(width * 0.66, 300);

const MENU_ITEMS = [
  { icon: 'account-circle-outline', title: 'My Profile', screen: 'Profile' },
  { icon: 'compass-outline', title: 'Feature Guider Tour', isTour: true },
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
  const localAvatar = findAvatarPresetFromUrl(user?.avatar);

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
  const closeAnimatedStyle = { top: insets.top + 26, opacity: fadeAnim };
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

      <Animated.View
        style={[styles.closeButtonWrap, closeAnimatedStyle]}
      >
        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close side menu"
        >
          <Icon name="close" size={32} color="#FFFFFF" />
        </TouchableOpacity>
      </Animated.View>

      <Animated.View
        style={[styles.menuContainer, menuAnimatedStyle]}
      >
        <TouchableOpacity
          style={[styles.profileHeader, { paddingTop: insets.top + 22 }]}
          activeOpacity={0.8}
          onPress={() => navigateToMoreScreen('Profile')}
          accessibilityRole="button"
          accessibilityLabel="See profile"
        >
          <View style={styles.avatar}>
            {localAvatar || user?.avatar ? (
              <Image source={localAvatar?.source || { uri: user.avatar }} style={styles.avatarImage} />
            ) : (
              <Icon name="account" size={30} color="#111111" />
            )}
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName} numberOfLines={1}>
              {(user?.name || 'KTS Trader').toUpperCase()}
            </Text>
            <Text style={styles.profileLink}>See profile</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.menuBody}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.menuScrollContent}
          >
            {MENU_ITEMS.map((item) => (
              <TouchableOpacity
                key={item.title}
                style={styles.menuItem}
                activeOpacity={0.65}
                onPress={() => handlePress(item)}
                accessibilityRole="button"
                accessibilityLabel={item.title}
              >
                <Icon name={item.icon} size={23} color="#111111" style={styles.menuIcon} />
                <Text style={styles.menuText}>{item.title}</Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={[styles.menuItem, styles.logoutItem]}
              activeOpacity={0.65}
              onPress={handleLogout}
              accessibilityRole="button"
              accessibilityLabel="Log out"
            >
              <Icon name="logout" size={23} color="#D92D20" style={styles.menuIcon} />
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>

            <Text style={[styles.appVersion, versionInsetStyle]}>KTS Markets v1.0.12</Text>
          </ScrollView>
        </View>
      </Animated.View>
    </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  closeButtonWrap: {
    position: 'absolute',
    left: MENU_WIDTH + 18,
    zIndex: 1001,
  },
  closeButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuContainer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: MENU_WIDTH,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 8, height: 0 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 24,
  },
  profileHeader: {
    minHeight: 150,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#000000',
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#F2F2EA',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 54,
    height: 54,
    borderRadius: 27,
  },
  profileInfo: {
    flex: 1,
    marginLeft: 14,
    paddingBottom: 4,
  },
  profileName: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  profileLink: {
    marginTop: 5,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
    color: '#BDBDBD',
  },
  menuBody: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  menuScrollContent: {
    flexGrow: 1,
  },
  menuItem: {
    minHeight: 56,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D9D9D9',
    backgroundColor: '#FFFFFF',
  },
  menuIcon: {
    width: 28,
    marginRight: 14,
  },
  menuText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    color: '#292929',
    fontWeight: '700',
  },
  logoutItem: {
    marginTop: 'auto',
  },
  logoutText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    color: '#D92D20',
    fontWeight: '700',
  },
  appVersion: {
    paddingTop: 16,
    color: '#8A8A8A',
    fontSize: 11,
    textAlign: 'center',
    backgroundColor: '#FFFFFF',
  },
});
