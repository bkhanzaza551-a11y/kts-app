import { PageIntro } from '../../components/common/PageIntro';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, ActivityIndicator, TouchableOpacity } from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import { COLORS } from '../../theme/darkTheme';
import { fetchNotificationSettings, toggleNotificationSetting, toggleAllCategory } from '../../store/notificationSettingsSlice';
import Icon from '../../theme/Icon';
import { triggerHaptic } from '../../utils/haptics';
import { useContentInsets } from '../../hooks/useContentInsets';

const CATEGORY_NAMES = {
  signals: 'Signals', bots: 'MT5 Bots', payments: 'Payments', chat: 'Chat',
  education: 'Education', system: 'System', security: 'Security', demo: 'Demo Account',
};

const CATEGORY_ICONS = {
  signals: 'chart-line', bots: 'robot', payments: 'credit-card', chat: 'chat',
  education: 'school', system: 'cog', security: 'shield', demo: 'clipboard-text',
};

export const NotificationSettingsScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { settings, grouped, isLoading, error } = useSelector((s) => s.notificationSettings);
  const insets = useContentInsets();
  const [expandedCategory, setExpandedCategory] = useState(null);

  useEffect(() => {
    dispatch(fetchNotificationSettings());
  }, [dispatch]);

  const handleToggle = (slug) => {
    triggerHaptic('light');
    dispatch(toggleNotificationSetting(slug));
  };

  const handleToggleCategory = (category, value) => {
    triggerHaptic('light');
    dispatch(toggleAllCategory({ category, isEnabled: value }));
  };

  if (isLoading && !settings.length) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={COLORS.gold} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 8 }}>
          <Icon name="arrow-left" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notification Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <PageIntro eyebrow="YOUR PREFERENCES" title="Choose what reaches you" description="Manage alerts for your trading tools, community and account." />
        {error ? (
          <View style={styles.errorCard}>
            <Icon name="alert-circle-outline" size={20} color={COLORS.red} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => dispatch(fetchNotificationSettings())}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        {Object.keys(grouped || {}).map((category) => {
          const categorySettings = grouped[category] || [];
          if (!Array.isArray(categorySettings)) return null;
          const enabledCount = categorySettings.filter(s => s.is_enabled).length;
          const allEnabled = enabledCount === categorySettings.length;

          return (
            <View key={category} style={styles.categoryCard}>
              <View style={styles.categoryHeader}>
                <TouchableOpacity style={styles.categoryTitleRow} onPress={() => setExpandedCategory(expandedCategory === category ? null : category)} accessibilityRole="button" accessibilityState={{ expanded: expandedCategory === category }}>
                  <Icon name={CATEGORY_ICONS[category] || 'bell'} size={21} color="#A6B0B9" />
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text style={styles.categoryName}>{CATEGORY_NAMES[category] || category}</Text>
                    <Text style={styles.categorySub}>{enabledCount} of {categorySettings.length} enabled</Text>
                  </View>
                  <Icon name={expandedCategory === category ? 'chevron-up' : 'chevron-down'} size={18} color="#71808A" />
                </TouchableOpacity>
                <Switch
                  style={styles.settingSwitch}
                  value={allEnabled}
                  onValueChange={(val) => handleToggleCategory(category, val)}
                  trackColor={{ false: '#333', true: 'rgba(216,180,89, 0.5)' }}
                  thumbColor={allEnabled ? COLORS.gold : '#888'}
                />
              </View>

              {expandedCategory === category && <View style={styles.settingItems}>
                {categorySettings.map(setting => (
                  <View key={setting.slug || setting.id} style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                      <Text style={styles.settingName}>{setting.name}</Text>
                      {setting.description ? <Text style={styles.settingDesc}>{setting.description}</Text> : null}
                    </View>
                    <Switch
                  style={styles.settingSwitch}
                      value={setting.is_enabled}
                      onValueChange={() => handleToggle(setting.slug)}
                      trackColor={{ false: '#333', true: 'rgba(216,180,89,0.35)' }}
                      thumbColor={setting.is_enabled ? COLORS.gold : '#87939D'}
                    />
                  </View>
                ))}
              </View>}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0D10' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderBottomColor: '#283038',
    backgroundColor: '#0B0D10',
    borderBottomWidth: 0,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#F0F2F4', letterSpacing: 0 },
  content: {
    padding: 20,
    paddingBottom: 132,
  },

  categoryCard: {
    overflow: 'hidden',
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    marginBottom: 10,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomColor: '#283038',
    backgroundColor: 'transparent',
    padding: 15,
    borderBottomWidth: 0,
    minHeight: 74,
  },
  categoryTitleRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  categoryName: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '500',
  },
  categorySub: {
    lineHeight: 17,
    fontSize: 10,
    color: '#75838E',
    marginTop: 4,
  },

  settingItems: {
    padding: 16,
    paddingTop: 0,
    paddingBottom: 0,
    borderTopWidth: 0.5,
    borderTopColor: '#283039',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    marginBottom: 0,
    minHeight: 56,
  },
  settingInfo: { flex: 1, paddingRight: 16 },
  settingName: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '400',
  },
  settingDesc: {
    fontSize: 10,
    lineHeight: 17,
    color: '#778692',
    marginTop: 5,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(246,70,93,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(246,70,93,0.3)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: { flex: 1, color: '#FF9AA8', fontSize: 12 },
  retryText: { color: COLORS.gold, fontSize: 12, fontWeight: '600' },
  settingSwitch: {
    transform: [
      {
        scale: 0.85,
      },
    ],
  },
});
