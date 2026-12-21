import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from '../../theme/native';
import Icon from '../../theme/Icon';
import { useContentInsets } from '../../hooks/useContentInsets';
import { ChatAvatar } from '../../components/common/ChatAvatar';

export const CommunityProfileScreen = ({ route, navigation }) => {
  const { member = {}, roomName } = route.params || {};
  const insets = useContentInsets();
  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityLabel="Back to chat"><Icon name="arrow-left" size={23} color="#F0F2F4" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Community profile</Text>
        <View style={styles.back} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120 }]}>
        <View style={styles.profileCard}>
          <ChatAvatar name={member.name} avatar={member.avatar} size={76} />
          <View style={styles.nameRow}><Text style={styles.name}>{member.name || 'User'}</Text>{member.is_verified ? <Icon name="check-decagram" size={17} color="#D8B459" /> : null}</View>
          {member.badge ? <View style={styles.badge}><Text style={styles.badgeText}>{member.badge}</Text></View> : null}
          <Text style={styles.memberLabel}>KTS Markets community</Text>
        </View>
        <View style={styles.roomCard}>
          <Icon name="forum-outline" size={21} color="#D8B459" />
          <View style={styles.roomCopy}><Text style={styles.label}>Chat room</Text><Text style={styles.roomName}>{roomName || 'Community chat'}</Text></View>
        </View>
        <TouchableOpacity style={styles.returnButton} onPress={() => navigation.goBack()}><Text style={styles.returnText}>Back to conversation</Text><Icon name="arrow-right" size={17} color="#D8B459" /></TouchableOpacity>
      </ScrollView>
    </View>
  );
};
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0D10' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 14 },
  back: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { color: '#F0F2F4', fontSize: 14, fontWeight: '500' },
  content: { padding: 20 },
  profileCard: { alignItems: 'center', backgroundColor: '#15191D', borderRadius: 20, borderWidth: 1, borderColor: '#283038', paddingVertical: 30, paddingHorizontal: 18 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 18 },
  name: { color: '#F0F2F4', fontSize: 21, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
  badge: { marginTop: 10, backgroundColor: '#302A1E', borderRadius: 5, paddingVertical: 4, paddingHorizontal: 8 },
  badgeText: { color: '#D8B459', fontSize: 10, fontWeight: '500' },
  memberLabel: { color: '#85919C', fontSize: 11, marginTop: 10 },
  roomCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, borderRadius: 12, backgroundColor: '#15191D', padding: 16 },
  roomCopy: { flex: 1 },
  label: { color: '#85919C', fontSize: 10, marginBottom: 5 },
  roomName: { color: '#E1E7EB', fontSize: 13 },
  returnButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9, marginTop: 24, paddingVertical: 12 },
  returnText: { color: '#D8B459', fontSize: 12, fontWeight: '500' },
});
