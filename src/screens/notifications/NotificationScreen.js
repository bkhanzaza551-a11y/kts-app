import React, { useEffect, useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  RefreshControl, 
  TouchableOpacity, 
  ActivityIndicator,
  StatusBar
} from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../theme/Icon';
import { 
  fetchNotifications, 
  fetchUnreadCount, 
  markNotificationAsRead, 
  markAllNotificationsAsRead 
} from '../../store/notificationSlice';
import { formatRelativeTime } from '../../utils/formatters';
import { useContentInsets } from '../../hooks/useContentInsets';
import { triggerHaptic } from '../../utils/haptics';

const TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'SIGNALS', label: 'Signals' },
  { id: 'BOTS', label: 'MT5 Bots' },
  { id: 'SYSTEM', label: 'System' },
];

const PALETTE = {
  background: '#0B0D10',
  surface: '#14181C',
  surfaceUnread: '#1A1E22',
  border: '#272C31',
  text: '#F2F3F4',
  muted: '#A1A7AD',
  subtle: '#727A83',
  gold: '#D8B459',
  green: '#36B889',
  red: '#E46B71',
};

export const NotificationScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { items = [], isLoading, unreadCount } = useSelector((s) => s.notifications);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');
  const insets = useContentInsets();

  const hasUnread = items.some(i => !i.is_read) || unreadCount > 0;

  useEffect(() => {
    dispatch(fetchNotifications());
    dispatch(fetchUnreadCount());
  }, [dispatch]);

  const onRefresh = async () => {
    setRefreshing(true);
    triggerHaptic('light');
    await Promise.all([
      dispatch(fetchNotifications()),
      dispatch(fetchUnreadCount()),
    ]);
    setRefreshing(false);
  };

  const handleMarkAllRead = () => {
    triggerHaptic('success');
    dispatch(markAllNotificationsAsRead());
  };

  const handlePressItem = (item) => {
    triggerHaptic('light');
    if (!item.is_read) {
      dispatch(markNotificationAsRead(item.id));
    }
    if (item.signal_id) {
      navigation.getParent()?.navigate('Markets', {
        screen: 'SignalDetail',
        params: { signalId: item.signal_id },
      });
      return;
    }
    navigation.navigate('NewsDetail', { news: item });
  };

  // Helper to categorize and format notification display
  const parseNotificationMeta = (item) => {
    const rawTitle = item.title || 'Notification';
    const rawBody = item.body || '';
    const combined = `${rawTitle} ${rawBody}`.toLowerCase();

    // Clean duplicate leading emojis from title
    const cleanTitle = rawTitle.replace(/^[\s\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}❌✅‼️⚠️🔔]+/gu, '').trim() || rawTitle;

    let category = 'SYSTEM';
    let icon = 'bell-outline';
    let iconColor = PALETTE.muted;
    let badgeText = 'SYSTEM';
    let badgeColor = PALETTE.muted;

    if (combined.includes('win') || combined.includes('tp hit') || combined.includes('take profit')) {
      category = 'SIGNALS';
      icon = 'trending-up';
      iconColor = PALETTE.green;
      badgeText = 'WIN';
      badgeColor = PALETTE.green;
    } else if (combined.includes('loss') || combined.includes('sl hit') || combined.includes('stop loss')) {
      category = 'SIGNALS';
      icon = 'trending-down';
      iconColor = PALETTE.red;
      badgeText = 'LOSS';
      badgeColor = PALETTE.red;
    } else if (combined.includes('signal') || combined.includes('buy') || combined.includes('sell')) {
      category = 'SIGNALS';
      icon = 'chart-timeline-variant';
      iconColor = PALETTE.gold;
      badgeText = 'SIGNAL';
      badgeColor = PALETTE.gold;
    } else if (combined.includes('bot') || combined.includes('ea') || combined.includes('mt5')) {
      category = 'BOTS';
      icon = 'robot';
      iconColor = '#3B82F6';
      badgeText = 'MT5 BOT';
      badgeColor = '#3B82F6';
    } else if (item.type === 'warning' || combined.includes('alert') || combined.includes('warning')) {
      category = 'SYSTEM';
      icon = 'alert-circle-outline';
      iconColor = '#FF9800';
      badgeText = 'ALERT';
      badgeColor = '#FF9800';
    }

    return { cleanTitle, category, icon, iconColor, badgeText, badgeColor };
  };

  const filteredItems = useMemo(() => {
    if (activeTab === 'ALL') return items;
    return items.filter(item => {
      const { category } = parseNotificationMeta(item);
      return category === activeTab;
    });
  }, [items, activeTab]);

  const renderItem = ({ item }) => {
    const isUnread = !item.is_read;
    const { cleanTitle, icon, iconColor, badgeText, badgeColor } = parseNotificationMeta(item);

    return (
      <TouchableOpacity 
        style={[styles.card, isUnread && styles.cardUnread]} 
        activeOpacity={0.72}
        onPress={() => handlePressItem(item)}
      >
        <View style={styles.iconTile}>
          <Icon name={icon} size={21} color={iconColor} />
        </View>
        <View style={styles.cardContent}>
          <View style={styles.cardMeta}>
            <Text style={[styles.categoryText, { color: badgeColor }]}>{badgeText}</Text>
            <Text style={styles.cardTime}>{formatRelativeTime(item.created_at)}</Text>
          </View>
          <Text style={[styles.cardTitle, isUnread && styles.cardTitleUnread]} numberOfLines={1}>
            {cleanTitle}
          </Text>
          <Text style={styles.cardBody} numberOfLines={2}>{item.body}</Text>
        </View>
        <View style={styles.cardTrailing}>
          {isUnread && <View style={styles.unreadDot} />}
          <Icon name="chevron-right" size={19} color={PALETTE.subtle} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={PALETTE.background} />
      
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <View style={styles.topBarRow}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Icon name="arrow-left" size={23} color={PALETTE.text} />
          </TouchableOpacity>

          <View style={styles.titleContainer}>
            <Text style={styles.topBarTitle}>Notifications</Text>
            {unreadCount > 0 && (
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </View>

          {hasUnread ? (
            <TouchableOpacity 
              style={styles.markAllButton}
              onPress={handleMarkAllRead}
              activeOpacity={0.7}
            >
              <Icon name="check-all" size={17} color={PALETTE.gold} style={styles.markAllIcon} />
              <Text style={styles.markAllText}>Mark all read</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.emptyHeaderSpacer} />
          )}
        </View>

        <View style={styles.tabBar}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabButton, isActive && styles.tabButtonActive]}
                onPress={() => {
                  triggerHaptic('selection');
                  setActiveTab(tab.id);
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {isLoading && !refreshing && items.length === 0 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color={PALETTE.gold} />
          <Text style={styles.loadingText}>Fetching updates...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item, index) => String(item.id || `notification-${index}`)}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={filteredItems.length > 0 ? (
            <View style={styles.listHeader}>
              <Text style={styles.listHeaderTitle}>Recent activity</Text>
              <Text style={styles.listHeaderCount}>{filteredItems.length}</Text>
            </View>
          ) : null}
          showsVerticalScrollIndicator={false}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh} 
              tintColor={PALETTE.gold}
              colors={[PALETTE.gold]}
            />
          }
          ListEmptyComponent={
            <View style={styles.centerContainer}>
              <View style={styles.emptyIconCircle}>
                <Icon name="bell-outline" size={30} color={PALETTE.muted} />
              </View>
              <Text style={styles.emptyTitle}>No Notifications</Text>
              <Text style={styles.emptySubtitle}>
                {activeTab === 'ALL' 
                  ? "You're all caught up! New trade signals and updates will appear here." 
                  : `No ${TABS.find(t => t.id === activeTab)?.label} notifications yet.`}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PALETTE.background,
  },
  topBar: {
    backgroundColor: PALETTE.background,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
    paddingHorizontal: 20,
  },
  topBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    marginBottom: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginLeft: 8,
  },
  topBarTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: PALETTE.text,
    letterSpacing: -0.4,
  },
  countBadge: {
    backgroundColor: PALETTE.gold,
    borderRadius: 11,
    minWidth: 21,
    height: 21,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    marginLeft: 8,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: PALETTE.background,
  },
  markAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    paddingLeft: 8,
  },
  markAllIcon: { marginRight: 4 },
  markAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: PALETTE.gold,
  },
  emptyHeaderSpacer: { width: 40 },
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 45,
    paddingHorizontal: 6,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomColor: PALETTE.gold,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: PALETTE.muted,
  },
  tabLabelActive: {
    color: PALETTE.text,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    flexGrow: 1,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 22,
    paddingBottom: 13,
  },
  listHeaderTitle: {
    color: PALETTE.muted,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  listHeaderCount: {
    color: PALETTE.subtle,
    fontSize: 12,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: PALETTE.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 15,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  cardUnread: {
    backgroundColor: PALETTE.surfaceUnread,
    borderColor: '#373633',
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#22272B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardContent: {
    flex: 1,
    minWidth: 0,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginRight: 8,
  },
  cardTime: {
    fontSize: 11,
    color: PALETTE.subtle,
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: PALETTE.gold,
    marginBottom: 15,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#D2D6D9',
    marginBottom: 3,
  },
  cardTitleUnread: {
    color: PALETTE.text,
    fontWeight: '600',
  },
  cardBody: {
    fontSize: 12,
    color: PALETTE.muted,
    lineHeight: 17,
  },
  cardTrailing: {
    width: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 9,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  loadingText: {
    fontSize: 13,
    color: PALETTE.muted,
    marginTop: 12,
  },
  emptyIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: PALETTE.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: PALETTE.text,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: PALETTE.muted,
    textAlign: 'center',
    lineHeight: 19,
  },
});
