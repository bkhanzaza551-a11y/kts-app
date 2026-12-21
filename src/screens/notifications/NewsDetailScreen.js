import React, { useLayoutEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';
import Icon from '../../theme/Icon';
import { useContentInsets } from '../../hooks/useContentInsets';
import { formatRelativeTime } from '../../utils/formatters';

export const NewsDetailScreen = ({ route, navigation }) => {
  const { news = {} } = route.params || {};
  const insets = useContentInsets();

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const getIconAndColor = (type) => {
    switch (type) {
      case 'success': return { icon: 'check-circle', color: '#00C853' };
      case 'warning': return { icon: 'alert', color: '#FF9800' };
      case 'danger': return { icon: 'alert-circle', color: '#FF4444' };
      default: return { icon: 'information', color: '#2196F3' };
    }
  };

  const theme = getIconAndColor(news?.type);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Update Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        <View style={styles.heroCard}>
          <View style={[styles.iconBox, { backgroundColor: `${theme.color}20` }]}>
            <Icon name={theme.icon} size={36} color={theme.color} />
          </View>
          <Text style={styles.title}>{news.title}</Text>
          <View style={styles.metaRow}>
            <Icon name="clock-outline" size={14} color="#888" />
            <Text style={styles.date}>{new Date(news.created_at).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} at {new Date(news.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</Text>
          </View>
        </View>

        <View style={styles.bodyCard}>
          <Text style={styles.bodyText}>{news.body}</Text>
        </View>
        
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
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#F0F2F4', letterSpacing: 0 },
  content: {
    padding: 20,
    paddingBottom: 132,
  },

  heroCard: { marginBottom: 24, alignItems: 'flex-start', marginTop: 16 },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    width: 34,
    height: 34,
    borderRadius: 10,
  },
  title: {
    marginBottom: 12,
    color: '#F0F2F4',
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '600',
    letterSpacing: -0.4,
    textAlign: 'left',
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  date: { fontSize: 13, color: '#888', fontWeight: '500' },

  bodyCard: {
    borderRadius: 20,
    borderColor: '#283038',
    backgroundColor: 'transparent',
    borderWidth: 0,
    padding: 0,
  },
  bodyText: {
    letterSpacing: 0,
    fontSize: 13,
    lineHeight: 24,
    color: '#A7B2BC',
  },
});
