import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from '../../theme/native';
import Icon from '../../theme/Icon';

export const NoticeState = ({ title, message, icon = 'information-outline', actionLabel, onAction }) => (
  <View style={styles.panel}>
    <View style={styles.icon}><Icon name={icon} size={23} color="#CDB16C" /></View>
    <Text style={styles.title}>{title}</Text>
    {message ? <Text style={styles.message}>{message}</Text> : null}
    {actionLabel && onAction ? <TouchableOpacity style={styles.action} onPress={onAction} accessibilityRole="button"><Text style={styles.actionText}>{actionLabel}</Text><Icon name="refresh" size={15} color="#CDB16C" /></TouchableOpacity> : null}
  </View>
);
const styles = StyleSheet.create({
  panel: { backgroundColor: '#14191E', borderRadius: 14, padding: 22, marginVertical: 8 },
  icon: { width: 40, height: 40, borderRadius: 11, backgroundColor: '#25271F', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  title: { color: '#E8EDF2', fontSize: 16, lineHeight: 23, fontWeight: '500' },
  message: { color: '#8797A3', fontSize: 12, lineHeight: 21, marginTop: 9 },
  action: { alignSelf: 'flex-start', minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#232B32', borderRadius: 8, paddingHorizontal: 14, marginTop: 22 },
  actionText: { color: '#CDB16C', fontSize: 12, fontWeight: '500' },
});
