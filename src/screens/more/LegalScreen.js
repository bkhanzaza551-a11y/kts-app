import { PageIntro } from '../../components/common/PageIntro';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from '../../theme/native';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING } from '../../theme/spacing';
import { RiskDisclaimer } from '../../components/common/RiskDisclaimer';
import client from '../../api/client';

export const LegalScreen = ({ route }) => {
  const { slug } = route.params || {};
  const targetSlug = slug || 'privacy-policy';
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchPage = async () => {
      try {
        const res = await client.get(`/legal/${targetSlug}`);
        if (isMounted) setContent(res.data.data);
      } catch (e) {
        if (isMounted) {
          setContent({
            title: targetSlug === 'terms-conditions' ? 'Terms & Conditions' : 'Privacy Policy',
            content: 'Official legal documentation for KTS Markets. For complete details, visit our website or contact support.',
          });
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchPage();
    return () => { isMounted = false; };
  }, [targetSlug]);

  const stripHtml = (html) => {
    if (!html) return '';
    return html
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<(?:br\b[^>]*|\/(?:p|h[1-6]|li|div))>/gi, '\n\n')
      .replace(/<[^>]+>/g, '')
      .replace(/\n\s*\n/g, '\n\n')
      .trim();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.gold} />
      </View>
    );
  }

  const cleanBody = content?.content ? stripHtml(content.content) : 'No content available.';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <PageIntro eyebrow="KTS MARKETS / LEGAL" title={content?.title || 'Legal document'} icon="file-document-outline" />
      <Text style={styles.body}>{cleanBody}</Text>
      <RiskDisclaimer style={{ marginTop: 30 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  content: {
    padding: 22,
    paddingBottom: 132,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...TYPOGRAPHY.h2,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '600',
    color: '#F0F2F4',
    letterSpacing: -0.4,
    marginBottom: 24,
  },
  body: {
    ...TYPOGRAPHY.body1,
    fontSize: 13,
    lineHeight: 24,
    color: '#A7B2BC',
  },
});
