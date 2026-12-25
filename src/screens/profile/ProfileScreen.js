import React, { useCallback, useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image, ActivityIndicator, RefreshControl } from '../../theme/native';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../theme/Icon';
import { logout, loadProfile, accountDeleted } from '../../store/authSlice';
import { useContentInsets } from '../../hooks/useContentInsets';
import { authApi } from '../../api/auth';
import { RiskDisclaimer } from '../../components/common/RiskDisclaimer';
import { CurrencySwitcher } from '../../components/common/CurrencySwitcher';
import { triggerHaptic } from '../../utils/haptics';
import { storage } from '../../utils/storage';
import { referralApi } from '../../api/referrals';

const COLORS = {
  bg: '#0B0D10',
  card: '#15191D',
  cardSecondary: '#14181E',
  border: '#283038',
  gold: '#D8B459',
  goldMuted: 'rgba(216,180,89, 0.1)',
  white: '#F0F2F4',
  grey: '#87939D',
  greyDark: '#74818C',
  red: '#EF4444',
  green: '#10B981',
};

export const ProfileScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);
  const insets = useContentInsets();
  const [isDeleting, setIsDeleting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [partnerContext, setPartnerContext] = useState(null);

  const loadPartnerContext = useCallback(async () => {
    try {
      const response = await referralApi.getContext();
      setPartnerContext(response.data?.data || null);
    } catch (_) {
      // Keep Profile usable if the optional partner context cannot be loaded.
      setPartnerContext(null);
    }
  }, []);

  useEffect(() => {
    dispatch(loadProfile());
  }, [dispatch]);

  useFocusEffect(useCallback(() => {
    loadPartnerContext();
  }, [loadPartnerContext]));

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([dispatch(loadProfile()), loadPartnerContext()]);
    setRefreshing(false);
  };

  const partnerStatus = partnerContext?.application_status;
  const partnerProgramVisible = Boolean(partnerContext?.can_apply_partner || partnerStatus);
  const partnerCta = partnerStatus === 'pending'
    ? { title: 'Partner Application Pending', subtitle: 'Your request is under Super Admin review', icon: 'clock-outline' }
    : partnerStatus === 'approved'
      ? { title: 'Partner Program Approved', subtitle: 'Partner Mode will activate automatically', icon: 'check-decagram-outline' }
      : partnerStatus === 'rejected'
        ? { title: 'Reapply for Partner Program', subtitle: 'Review the admin note and submit again', icon: 'account-reactivate-outline' }
        : { title: 'Apply for Partner Program', subtitle: 'Become an approved KTS referral partner', icon: 'account-multiple-plus-outline' };

  const displayName = user?.name?.trim() 
    ? user.name 
    : (user?.email ? user.email.split('@')[0] : 'KTS Trader');

  const initials = (displayName.charAt(0) || 'K').toUpperCase();

  // Dynamic Badge Calculation (Assigned by SuperAdmin / Admin)
  const isVerifiedUser = Boolean(user?.is_verified);
  const badgeTitle = user?.chat_badge || user?.badge || (isVerifiedUser ? 'VERIFIED TRADER' : null);
  const badgeColorKey = user?.badge_color || 'warning';

  const getBadgeTheme = (colorKey) => {
    switch (colorKey) {
      case 'success':
        return { bg: 'rgba(0, 200, 83, 0.12)', border: 'rgba(0, 200, 83, 0.3)', text: '#00C853', icon: 'check-decagram' };
      case 'primary':
        return { bg: 'rgba(56, 189, 248, 0.12)', border: 'rgba(56, 189, 248, 0.3)', text: '#38BDF8', icon: 'shield-check' };
      case 'danger':
        return { bg: 'rgba(239, 68, 68, 0.12)', border: 'rgba(239, 68, 68, 0.3)', text: '#EF4444', icon: 'fire' };
      case 'info':
        return { bg: 'rgba(6, 182, 212, 0.12)', border: 'rgba(6, 182, 212, 0.3)', text: '#06B6D4', icon: 'lightning-bolt' };
      case 'secondary':
        return { bg: 'rgba(148, 163, 184, 0.12)', border: 'rgba(148, 163, 184, 0.3)', text: '#87939D', icon: 'account-badge' };
      case 'warning':
      default:
        return { bg: 'rgba(216,180,89, 0.1)', border: 'rgba(216,180,89, 0.25)', text: '#D8B459', icon: 'crown' };
    }
  };

  const badgeTheme = getBadgeTheme(badgeColorKey);

  const handleLogout = () => {
    triggerHaptic('light');
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out of your account?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Sign Out", 
          style: "destructive",
          onPress: () => {
            triggerHaptic('light');
            dispatch(logout());
          }
        }
      ]
    );
  };

  const handleDeleteAccount = () => {
    triggerHaptic('light');
    Alert.alert(
      "Delete Account Permanently",
      "Are you sure you want to permanently delete your account? All your personal data, bot configs, and app history will be permanently erased. This action CANNOT be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Yes, Delete Account", 
          style: "destructive",
          onPress: async () => {
            try {
              setIsDeleting(true);
              await authApi.deleteAccount();
              await storage.clearAuth();
              dispatch(accountDeleted());
              Alert.alert("Account Deleted", "Your account and associated data have been permanently removed.");
            } catch (err) {
              setIsDeleting(false);
              Alert.alert("Deletion Failed", err?.message || "Failed to delete account. Please try again or contact support.");
            }
          }
        }
      ]
    );
  };

  const sections = [
    {
      title: 'Account & Security',
      items: [
        {
          icon: 'gift-outline',
          label: 'Trading Rewards',
          subtitle: 'Real account rewards and withdrawals',
          screen: 'TradingReward',
          color: '#D8B459',
        },
        { 
          icon: 'account-circle', 
          label: 'Edit Profile Details', 
          subtitle: 'Name, phone & location settings',
          screen: 'EditProfile', 
          color: '#D8B459'
        },
        { 
          icon: 'lock-reset', 
          label: 'Change Password', 
          subtitle: 'Update your account login password',
          screen: 'ChangePassword', 
          color: '#38BDF8' 
        },
        ...(user?.has_security_code ? [{
          icon: 'shield-key-outline',
          label: 'Change Security Code',
          subtitle: 'Update your 8-character security code',
          screen: 'ChangeSecurityCode',
          color: '#A78BFA',
        }] : []),
        { 
          icon: 'badge-account-horizontal-outline', 
          label: 'Complete Profile Setup', 
          subtitle: '3-step trader onboarding',
          screen: 'ProfileOnboarding', 
          color: '#F59E0B' 
        },
      ]
    },
    {
      title: 'App Preferences',
      items: [
        { 
          icon: 'bell-ring-outline', 
          label: 'Notification Alerts', 
          subtitle: 'Push signals & market updates',
          screen: 'NotificationSettings', 
          color: '#A78BFA' 
        },
      ]
    },
    {
      title: 'Support & Legal',
      items: [
        { 
          icon: 'headset', 
          label: 'Help & Trader Support', 
          subtitle: 'Support tickets, contact options & FAQs',
          screen: 'Support', 
          color: '#FB923C' 
        },
        { 
          icon: 'shield-check-outline', 
          label: 'Privacy Policy', 
          subtitle: 'Data protection & compliance',
          screen: 'Legal', 
          params: { slug: 'privacy-policy' }, 
          color: '#87939D'
        },
        { 
          icon: 'file-document-outline', 
          label: 'Terms & Conditions', 
          subtitle: 'User agreement & trading risk rules',
          screen: 'Legal', 
          params: { slug: 'terms-conditions' }, 
          color: '#87939D'
        },
      ]
    }
  ];

  const detailSections = sections.map(section => ({
    ...section,
    items: section.items.filter(item => !['EditProfile', 'ChangePassword'].includes(item.screen)),
  })).filter(section => section.items.length);

  const handleNav = (item) => {
    triggerHaptic('light');
    if (item.screen) {
      navigation.navigate(item.screen, item.params);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header Bar */}
      <View style={[styles.navHeader, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()} 
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Icon name="arrow-left" size={22} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.navTitle}>My Profile</Text>
        <View style={styles.headerRight}>
          <CurrencySwitcher compact={true} />
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 115 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#D8B459" colors={['#D8B459']} />}
      >
        {/* User Hero Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatarGlow} />
            <View style={styles.avatar}>
              {user?.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{initials}</Text>
              )}
            </View>
            {isVerifiedUser && (
              <View style={styles.verifiedBadge}>
                <Icon name="check-decagram" size={18} color="#00C853" />
              </View>
            )}
          </View>

          <View style={styles.userInfo}>
            <Text style={styles.accountEyebrow}>PERSONAL ACCOUNT</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.userName} numberOfLines={1}>{displayName}</Text>
              {isVerifiedUser && (
                <Icon name="check-decagram" size={16} color="#00C853" style={{ marginLeft: 6 }} />
              )}
            </View>
            <View style={styles.emailRow}>
              <Icon name="email-outline" size={13} color={COLORS.greyDark} />
              <Text style={styles.userEmail} numberOfLines={1}>{user?.email || 'user@ktsmarkets.com'}</Text>
            </View>

            <View style={styles.tagsRow}>
              {Boolean(badgeTitle) && (
                <View style={[styles.tierBadge, { backgroundColor: badgeTheme.bg, borderColor: badgeTheme.border }]}>
                  <Icon name={badgeTheme.icon} size={12} color={badgeTheme.text} />
                  <Text style={[styles.tierText, { color: badgeTheme.text }]}>{badgeTitle}</Text>
                </View>
              )}
              {user?.city && (
                <View style={styles.locationBadge}>
                  <Icon name="map-marker-outline" size={12} color={COLORS.grey} />
                  <Text style={styles.locationText}>{user.city}{user.country ? `, ${user.country}` : ''}</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <View style={styles.profileActions}>
          <TouchableOpacity style={styles.profileAction} onPress={() => handleNav({ screen: 'EditProfile' })}><Icon name="account-edit-outline" size={17} color="#CDB16C" /><Text style={styles.profileActionText}>Edit profile</Text></TouchableOpacity>
          <TouchableOpacity style={styles.profileAction} onPress={() => handleNav({ screen: 'ChangePassword' })}><Icon name="shield-lock-outline" size={17} color="#A5AFB8" /><Text style={styles.profileActionText}>Security</Text></TouchableOpacity>
        </View>

        {partnerProgramVisible && (
          <TouchableOpacity
            style={styles.partnerCard}
            activeOpacity={0.82}
            onPress={() => {
              triggerHaptic('light');
              navigation.navigate('PartnerApplication');
            }}
          >
            <View style={styles.partnerIcon}>
              <Icon name={partnerCta.icon} size={25} color={COLORS.gold} />
            </View>
            <View style={styles.partnerTextContainer}>
              <Text style={styles.partnerTitle}>{partnerCta.title}</Text>
              <Text style={styles.partnerSubtitle}>{partnerCta.subtitle}</Text>
            </View>
            <Icon name="chevron-right" size={23} color={COLORS.gold} />
          </TouchableOpacity>
        )}

        {/* Menu Sections */}
        {detailSections.map((section, sIndex) => (
          <View key={sIndex} style={styles.sectionWrapper}>
            <Text style={styles.sectionHeader}>{section.title}</Text>
            <View style={styles.cardGroup}>
              {section.items.map((item, itemIndex) => (
                <TouchableOpacity 
                  key={itemIndex} 
                  style={[
                    styles.menuRow, 
                    itemIndex !== section.items.length - 1 && styles.borderBottom
                  ]} 
                  activeOpacity={0.7}
                  onPress={() => handleNav(item)}
                >
                  <View style={[styles.iconWrapper, { backgroundColor: 'transparent', borderColor: 'transparent' }]}>
                    <Icon name={item.icon} size={20} color="#A9B0B7" />
                  </View>
                  <View style={styles.menuTextContainer}>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                    {item.subtitle ? (
                      <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                    ) : null}
                  </View>
                  <Icon name="chevron-right" size={20} color="#475569" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Sign Out Button */}
        <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.8} onPress={handleLogout}>
          <Icon name="logout-variant" size={20} color={COLORS.red} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>

        {/* Delete Account (Google Play Required) */}
        <TouchableOpacity 
          style={styles.deleteBtn} 
          activeOpacity={0.8} 
          onPress={handleDeleteAccount}
          disabled={isDeleting}
        >
          {isDeleting ? (
            <ActivityIndicator size="small" color="#EF4444" />
          ) : (
            <>
              <Icon name="delete-outline" size={16} color="#EF4444" />
              <Text style={styles.deleteText}>Delete Account & Data</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Version Footer */}
        <Text style={styles.versionText}>KTS Markets • Version 1.0.20</Text>

        {/* Risk Disclaimer */}
        <RiskDisclaimer compact style={{ marginTop: 16 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderColor: COLORS.border,
    backgroundColor: '#0B0D10',
    borderBottomWidth: 0,
    paddingBottom: 16,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: COLORS.border,
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  navTitle: { fontSize: 16, fontWeight: '600', color: '#F0F2F4', letterSpacing: 0 },
  headerRight: {
    minWidth: 36,
    alignItems: 'flex-end',
  },

  content: { padding: 20 },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowRadius: 8,
    borderColor: '#283038',
    borderRadius: 18,
    backgroundColor: 'transparent',
    borderWidth: 0,
    padding: 4,
    paddingVertical: 12,
    marginBottom: 20,
    shadowOpacity: 0,
    elevation: 0,
  },
  partnerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginTop: -8,
    marginBottom: 22,
    backgroundColor: '#15191D',
    borderColor: '#283038',
    borderWidth: 1,
    borderRadius: 18,
    shadowOpacity: 0,
    elevation: 0,
    padding: 16,
  },
  partnerIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(216,180,89, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(216,180,89, 0.25)',
    marginRight: 12,
  },
  partnerTextContainer: {
    flex: 1,
  },
  partnerTitle: { color: COLORS.white, fontSize: 15, marginBottom: 3, fontWeight: '600' },
  partnerSubtitle: {
    color: COLORS.grey,
    fontSize: 11,
    lineHeight: 16,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatarGlow: {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderRadius: 36,
    backgroundColor: 'transparent',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: '#454030',
    backgroundColor: '#292820',
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
  },
  avatarImage: {
    width: 58,
    height: 58,
    borderRadius: 29,
  },
  avatarText: {
    color: COLORS.gold,
    fontWeight: '600',
    fontSize: 22,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#0B0D10',
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#283038',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    color: COLORS.white,
    marginBottom: 3,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '600',
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 0,
    marginTop: 5,
  },
  userEmail: { fontWeight: '500', fontSize: 11, color: '#87939D', flexShrink: 1 },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(216,180,89, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(216,180,89, 0.3)',
    gap: 4,
  },
  tierText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.gold,
    letterSpacing: 0.5,
  },
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161B22',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  locationText: {
    fontSize: 10,
    color: COLORS.grey,
    fontWeight: '500',
  },

  sectionWrapper: {
    marginBottom: 20,
  },
  sectionHeader: {
    paddingHorizontal: 4,
    fontWeight: '500',
    textTransform: 'none',
    letterSpacing: 0,
    fontSize: 11,
    color: '#7D8A95',
    marginBottom: 11,
  },
  cardGroup: {
    overflow: 'hidden',
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    paddingHorizontal: 15,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
  borderBottom: {
    borderBottomWidth: 0.5,
    borderBottomColor: '#262D34',
  },
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 0,
    backgroundColor: 'transparent',
    width: 22,
    height: 26,
    marginRight: 13,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuLabel: {
    color: COLORS.white,
    marginBottom: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  menuSubtitle: {
    fontWeight: '400',
    color: '#87939D',
    fontSize: 10,
    lineHeight: 17,
  },

  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    gap: 8,
    marginTop: 8,
    marginBottom: 14,
    borderWidth: 0,
    backgroundColor: '#14191E',
    borderRadius: 12,
  },
  logoutText: { fontSize: 14, color: COLORS.red, fontWeight: '500' },

  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 6,
    alignSelf: 'center',
    marginBottom: 8,
  },
  deleteText: {
    color: '#EF4444',
    fontSize: 10,
    fontWeight: '400',
  },

  versionText: {
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
    fontWeight: '500',
    marginTop: 4,
  },
  profileActionText: {
    fontSize: 11,
    color: '#D8E0E7',
    fontWeight: '500',
  },
  profileAction: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#1A2026',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  profileActions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 30,
  },
  accountEyebrow: {
    color: '#CDB16C',
    fontSize: 8,
    letterSpacing: 1.2,
    marginBottom: 7,
  },
});
