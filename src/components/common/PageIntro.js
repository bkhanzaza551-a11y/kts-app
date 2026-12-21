import React from 'react';
import { StyleSheet, Text, View } from '../../theme/native';
import Icon from '../../theme/Icon';

export const PageIntro = ({ eyebrow, title, description, icon, children }) => (
  <View style={styles.container}>
    {(eyebrow || icon) && <View style={styles.kicker}>
      {icon && <Icon name={icon} size={15} color="#CDB16C" />}
      {eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
    </View>}
    <Text style={styles.title}>{title}</Text>
    {description && <Text style={styles.description}>{description}</Text>}
    {children}
  </View>
);

const styles = StyleSheet.create({
  container: { paddingTop: 8, marginBottom: 26 },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 12 },
  eyebrow: { color: '#CDB16C', fontSize: 10, lineHeight: 16, letterSpacing: 1.1, fontWeight: '500' },
  title: { color: '#F1F3F5', fontSize: 25, lineHeight: 32, fontWeight: '600', letterSpacing: -0.6 },
  description: { color: '#8D969F', fontSize: 13, lineHeight: 21, marginTop: 9 },
});
