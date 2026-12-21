import { TourTarget } from '../../components/common/InteractiveTourGuide';
﻿import React, { useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, StatusBar, TextInput, ActivityIndicator } from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../theme/Icon';
const COLORS = { gold: '#D8B459', white: '#F0F2F4' };
import { fetchRooms } from '../../store/chatSlice';
import { formatRelativeTime } from '../../utils/formatters';
import { useContentInsets } from '../../hooks/useContentInsets';
import { triggerHaptic } from '../../utils/haptics';
import { AnimatedScreen } from '../../components/common/AnimatedScreen';

export const ChatRoomListScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { rooms, isLoadingRooms } = useSelector(s => s.chat);
  const [refreshing, setRefreshing] = React.useState(false);
  const insets = useContentInsets();
  const [searchQuery, setSearchQuery] = React.useState('');
  const visibleRooms = (rooms || []).filter(room => `${room.name || ''} ${room.description || ''}`.toLowerCase().includes(searchQuery.trim().toLowerCase()));

  useEffect(() => {
    dispatch(fetchRooms());
  }, [dispatch]);

  const onRefresh = async () => {
    setRefreshing(true);
    triggerHaptic('light');
    await dispatch(fetchRooms());
    setRefreshing(false);
  };

  const getRoomStyle = (name) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('vip')) return { icon: 'crown', color: COLORS.gold, bg: 'rgba(255, 215, 0, 0.1)' };
    if (lowerName.includes('analysis') || lowerName.includes('market')) return { icon: 'chart-box', color: '#A2ADB7', bg: '#252B31' };
    if (lowerName.includes('help') || lowerName.includes('beginner')) return { icon: 'lifebuoy', color: '#36B889', bg: '#1C2E28' };
    return { icon: 'forum', color: COLORS.gold, bg: '#2D291F' };
  };

  const renderRoom = ({ item }) => {
    const roomStyle = getRoomStyle(item.name);
    const hasUnread = Number(item.unread_count) > 0;

    return (
      <TouchableOpacity
        style={styles.roomRow}
        activeOpacity={0.7}
        onPress={() => {
          triggerHaptic('light');
          navigation.navigate('ChatMessages', { roomSlug: item.slug, roomName: item.name });
        }}
      >
        <View style={[styles.avatarCircle, { backgroundColor: roomStyle.bg }]}>
          <Icon name={roomStyle.icon} size={24} color={roomStyle.color} />
        </View>

        <View style={styles.roomContent}>
          <View style={styles.roomHeader}>
            <Text style={styles.roomName} numberOfLines={1}>{item.name}</Text>
            {item.last_message && (
              <Text style={[styles.timeText, hasUnread && { color: COLORS.gold, fontWeight: '700' }]}>
                {formatRelativeTime(item.last_message.created_at)}
              </Text>
            )}
          </View>

          <View style={styles.messagePreviewRow}>
            <Text style={[styles.messagePreview, hasUnread && { color: '#FFF' }]} numberOfLines={1}>
              {item.last_message ? item.last_message.message : item.description}
            </Text>

            {hasUnread && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>{item.unread_count || 1}</Text>
              </View>
            )}
          </View>
        </View>
        <Icon name="chevron-right" size={18} color="#65717A" style={styles.roomChevron} />
      </TouchableOpacity>
    );
  };

  return (
    <AnimatedScreen style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0B0D10" />

      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headingRow}>
          <View>
            <Text style={styles.eyebrow}>KTS COMMUNITY</Text>
            <Text style={styles.headerTitle}>Chats</Text>
          </View>
          <View style={styles.headerIcon}><Icon name="forum-outline" size={23} color={COLORS.gold} /></View>
        </View>
        <Text style={styles.headerSubtitle}>Connect, discuss and share market ideas.</Text>
        <TourTarget id="chat-search" style={styles.searchBar}>
          <Icon name="magnify" size={20} color="#7F8A94" />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search rooms"
            placeholderTextColor="#6F7A84"
            selectionColor={COLORS.gold}
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Search chat rooms"
          />
          {searchQuery ? <TouchableOpacity onPress={() => setSearchQuery('')} accessibilityLabel="Clear search"><Icon name="close-circle" size={18} color="#7F8A94" /></TouchableOpacity> : null}
        </TourTarget>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Your rooms</Text>
          <Text style={styles.roomCount}>{visibleRooms.length} {visibleRooms.length === 1 ? 'room' : 'rooms'}</Text>
        </View>
      </View>

      <FlatList
        data={visibleRooms}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderRoom}
        contentContainerStyle={[styles.listContainer, { paddingBottom: insets.bottom + 115 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.gold} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            {isLoadingRooms ? <ActivityIndicator color={COLORS.gold} /> : <Icon name={searchQuery ? "magnify" : "forum-outline"} size={32} color="#69757F" />}
            <Text style={styles.emptyTitle}>{isLoadingRooms ? 'Loading rooms' : searchQuery ? 'No matching rooms' : 'No rooms available'}</Text>
            <Text style={styles.emptyText}>{searchQuery ? 'Try a different name or clear your search.' : 'Community rooms will appear here.'}</Text>
          </View>
        }
      />
    </AnimatedScreen>
  );
};

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080A0C' },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#12161A',
    backgroundColor: '#080A0C'
  },
  headerTitle: { fontSize: 28, color: COLORS.white, fontWeight: '800', letterSpacing: 0.5 },
  headerSubtitle: { fontSize: 13, color: '#8A939E', marginTop: 4 },

  liveBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 68, 68, 0.1)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, gap: 4, borderWidth: 1, borderColor: 'rgba(255,68,68,0.2)' },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FF4444' },
  liveText: { fontSize: 9, color: '#FF4444', fontWeight: '800', letterSpacing: 1 },

  searchBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#13171B', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#1E2329' },

  listContainer: { paddingVertical: 8, paddingBottom: 40 },

  roomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    backgroundColor: '#080A0C'
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27, // Perfect circle
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#1A1E24'
  },

  roomContent: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#12161A',
    paddingBottom: 16,
    justifyContent: 'center'
  },
  roomHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  roomName: { fontSize: 16, color: COLORS.white, fontWeight: '700' },
  timeText: { fontSize: 12, color: '#8A939E', fontWeight: '500' },

  messagePreviewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  messagePreview: { flex: 1, fontSize: 14, color: '#8A939E', paddingRight: 12 },

  unreadBadge: { backgroundColor: COLORS.gold, minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  unreadText: { fontSize: 11, color: '#0B0E11', fontWeight: '800' },

  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyTitle: { fontSize: 18, color: COLORS.white, fontWeight: '700', marginTop: 16 },
  emptyText: { fontSize: 14, color: '#8A939E', marginTop: 8, textAlign: 'center' }
});


const styles = StyleSheet.create({
  ...baseStyles,
  container: { flex: 1, backgroundColor: '#0B0D10' },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { color: '#D8B459', fontSize: 9, fontWeight: '600', letterSpacing: 1.6, marginBottom: 5 },
  headerTitle: { color: '#F0F2F4', fontSize: 28, fontWeight: '600', letterSpacing: -0.7 },
  headerIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: '#24231D', alignItems: 'center', justifyContent: 'center' },
  headerSubtitle: { color: '#85909A', fontSize: 12, marginTop: 9 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#171B1F', borderWidth: 1, borderColor: '#282E34', borderRadius: 11, paddingHorizontal: 13, marginTop: 22, height: 44 },
  searchInput: { flex: 1, color: '#F0F2F4', fontSize: 12, paddingVertical: 0 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 25 },
  sectionTitle: { color: '#F0F2F4', fontSize: 14, fontWeight: '600' },
  roomCount: { color: '#75818B', fontSize: 10 },
  listContainer: { paddingHorizontal: 20, paddingTop: 6, flexGrow: 1 },
  roomRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#15191D', borderWidth: 1, borderColor: '#272E34', borderRadius: 15, padding: 14, marginBottom: 10 },
  avatarCircle: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  roomContent: { flex: 1, justifyContent: 'center' },
  roomHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, gap: 8 },
  roomName: { flex: 1, color: '#F0F2F4', fontSize: 14, fontWeight: '600' },
  timeText: { color: '#75818B', fontSize: 9 },
  messagePreview: { flex: 1, color: '#8A959E', fontSize: 11, paddingRight: 8 },
  unreadBadge: { backgroundColor: '#D8B459', minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  unreadText: { color: '#0B0D10', fontSize: 9, fontWeight: '600' },
  roomChevron: { marginLeft: 8 },
  emptyTitle: { color: '#D9DFE3', fontSize: 15, fontWeight: '500', marginTop: 13 },
  emptyText: { color: '#75818B', fontSize: 11, marginTop: 7, textAlign: 'center' },
});
