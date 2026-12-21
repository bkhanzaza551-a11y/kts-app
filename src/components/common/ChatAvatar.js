import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from '../../theme/native';
import { findAvatarPresetFromUrl } from '../../constants/avatarPresets';

export const ChatAvatar = ({ name, avatar, size = 24 }) => {
  const [failedUri, setFailedUri] = useState(null);
  const preset = findAvatarPresetFromUrl(avatar);
  const uri = typeof avatar === 'string' && avatar.trim()
    ? (/^https?:\/\//i.test(avatar) ? avatar : `https://kts-backend.vercel.app/storage/${avatar.replace(/^\/?storage\//, '').replace(/^\//, '')}`)
    : null;
  const source = preset?.source || (uri && failedUri !== uri ? { uri } : null);
  const initials = (name || 'User').trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  return (
    <View style={[styles.frame, { width: size, height: size, borderRadius: size / 2 }]}>
      {source ? <Image source={source} style={styles.image} onError={() => setFailedUri(uri)} /> : <Text style={[styles.initials, { fontSize: size * 0.35 }]}>{initials}</Text>}
    </View>
  );
};
const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: '#292820', borderWidth: 1, borderColor: '#454030', alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  initials: { color: '#D8B459', fontWeight: '600' },
});
