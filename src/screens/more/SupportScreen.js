import { PageIntro } from '../../components/common/PageIntro';
import React, { useState, useLayoutEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert, ActivityIndicator } from '../../theme/native';
import { useDispatch } from 'react-redux';
import { COLORS } from '../../theme/darkTheme';
import Icon from '../../theme/Icon';
import { useContentInsets } from '../../hooks/useContentInsets';
import { triggerHaptic } from '../../utils/haptics';
import { createSupportTicket, loadSupportTickets } from '../../store/supportChatSlice';

const FAQ_ITEMS = [
  { q: "How do I connect my MT5 account?", a: "Go to the Bots menu, select MT5 Bots, and submit your broker account ID to receive your account-compiled bot file." },
  { q: "What is the recommended balance for the KTS10 Bot?", a: "The minimum recommended balance to run the KTS10 Bot safely is $500, with optimal performance seen above $1000." },
  { q: "How are the Market Signals delivered?", a: "Market Signals are delivered in real-time via instant push notifications and also available in the 'Markets' tab." },
  { q: "How do I reset or change my account password?", a: "You can change your password directly from the Profile section or use 'Forgot Password' on the login screen to receive an email OTP." }
];

export const SupportScreen = ({ navigation }) => {
  const insets = useContentInsets();
  const dispatch = useDispatch();
  const [isCreatingTicket, setIsCreatingTicket] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState(null);

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const handleContact = async (type) => {
    triggerHaptic('light');
    const url = type === 'whatsapp'
      ? 'https://wa.me/447441444444'
      : 'mailto:support@ktsmarkets.com';
    try {
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert('Unable to Open', `Could not open ${type === 'whatsapp' ? 'WhatsApp' : 'your email app'}.`);
    }
  };

  const handleCreateTicket = async () => {
    triggerHaptic('light');
    setIsCreatingTicket(true);
    try {
      const ticketPage = await dispatch(loadSupportTickets()).unwrap();
      const tickets = Array.isArray(ticketPage) ? ticketPage : ticketPage?.data || [];
      const openTicket = tickets.find((ticket) => ['open', 'pending'].includes(ticket.status));
      if (openTicket) {
        navigation.navigate('SupportChat', { ticketId: openTicket.id });
        return;
      }

      const ticket = await dispatch(createSupportTicket({
        subject: 'Mobile App Support Request',
        description: 'User opened a support conversation from the Help & Support screen.',
        source: 'manual',
      })).unwrap();
      navigation.navigate('SupportChat', { ticketId: ticket.id });
    } catch (e) {
      Alert.alert('Could Not Start Chat', typeof e === 'string' ? e : e?.message || 'Please check your connection and try again.');
    } finally {
      setIsCreatingTicket(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help & Support</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        <PageIntro eyebrow="KTS SUPPORT" title="How can we help?" description="Get help with your account, trading tools or app setup." icon="lifebuoy" />
        {/* Submit Ticket */}
        <TouchableOpacity
          style={styles.ticketBtn}
          onPress={handleCreateTicket}
          disabled={isCreatingTicket}
        >
          {isCreatingTicket ? (
            <ActivityIndicator size="small" color="#0B0D10" />
          ) : (
            <>
              <Icon name="ticket-confirmation-outline" size={20} color="#0B0D10" />
              <Text style={styles.ticketBtnText}>Open Support Chat</Text>
            </>
          )}
        </TouchableOpacity>
        <View style={styles.contactHeading}><Text style={styles.contactHeadingText}>Or reach us directly</Text><View style={styles.contactHeadingLine} /></View>
        {/* Contact Methods */}
        <View style={styles.contactSection}>

          
          <View style={styles.contactCards}>
            <TouchableOpacity style={styles.contactCard} onPress={() => handleContact('whatsapp')}>
              <View style={styles.iconBox}>
                <Icon name="whatsapp" size={23} color="#D8B459" />
              </View>
              <View style={styles.contactCopy}><Text style={styles.contactLabel}>WhatsApp</Text>
              <Text style={styles.contactValue}>Message us</Text></View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.contactCard} onPress={() => handleContact('email')}>
              <View style={styles.iconBox}>
                <Icon name="email-outline" size={23} color="#D8B459" />
              </View>
              <View style={styles.contactCopy}><Text style={styles.contactLabel}>Email</Text>
              <Text style={styles.contactValue}>Send an email</Text></View>
            </TouchableOpacity>
          </View>
        </View>

        {/* FAQ Section */}
        <View style={styles.faqSection}>
          <Text style={styles.sectionTitle}>Common questions</Text>
          
          {FAQ_ITEMS.map((item, index) => (
            <TouchableOpacity key={item.q} style={styles.faqCard} onPress={() => setExpandedFaq(expandedFaq === index ? null : index)} accessibilityRole="button" accessibilityState={{ expanded: expandedFaq === index }}>
              <View style={styles.faqQ}>
                <Icon name="help-circle-outline" size={20} color={COLORS.gold} />
                <Text style={styles.faqQText}>{item.q}</Text>
                <Icon name={expandedFaq === index ? 'chevron-up' : 'chevron-down'} size={18} color="#87939D" />
              </View>
              {expandedFaq === index && <Text style={styles.faqAText}>{item.a}</Text>}
            </TouchableOpacity>
          ))}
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

  sectionTitle: {
    color: COLORS.white,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '500',
    marginBottom: 8,
  },
  sectionSub: { fontSize: 13, marginBottom: 20, color: '#87939D', lineHeight: 21 },

  contactSection: {
    marginBottom: 30,
  },
  contactCards: {
    flexDirection: 'row',
    gap: 10,
  },
  contactCard: {
    flex: 1,
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 27,
    height: 32,
    backgroundColor: 'transparent',
    borderRadius: 0,
    marginBottom: 0,
  },
  contactLabel: {
    color: COLORS.white,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 9,
    lineHeight: 15,
    color: '#7D8A95',
  },

  faqSection: {
    marginBottom: 16,
  },
  faqCard: {
    padding: 16,
    borderColor: '#283038',
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderBottomColor: '#283038',
    borderRadius: 0,
    paddingHorizontal: 0,
    marginBottom: 0,
    paddingVertical: 16,
    borderBottomWidth: 0.5,
  },
  faqQ: {
    flexDirection: 'row',
    marginBottom: 0,
    gap: 10,
    alignItems: 'center',
  },
  faqQText: {
    flex: 1,
    color: COLORS.white,
    fontSize: 12,
    lineHeight: 20,
    fontWeight: '400',
  },
  faqAText: {
    fontSize: 12,
    lineHeight: 21,
    paddingLeft: 30,
    marginTop: 12,
    color: '#87949F',
  },

  ticketBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 15,
    borderRadius: 10,
    backgroundColor: '#CDB16C',
  },
  ticketBtnText: {
    color: '#0B0D10',
    fontSize: 13,
    fontWeight: '500',
  },
  contactCopy: {
    flex: 1,
  },
  contactHeadingLine: {
    height: 0.5,
    backgroundColor: '#293139',
    flex: 1,
  },
  contactHeadingText: {
    fontSize: 10,
    color: '#6F7C88',
  },
  contactHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 26,
    marginBottom: 16,
  },
});
