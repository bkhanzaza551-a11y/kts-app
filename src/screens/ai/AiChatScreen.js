import { TourTarget } from '../../components/common/InteractiveTourGuide';
import { getAiErrorMessage } from '../../utils/aiErrors';
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Keyboard,
  Alert,
} from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import { useContentInsets } from '../../hooks/useContentInsets';
import Icon from '../../theme/Icon';
import { sendMessage, clearChatMessages, loadChatHistory, reportMessage } from '../../store/aiChatSlice';
import { createSupportTicket } from '../../store/supportChatSlice';
import { triggerHaptic } from '../../utils/haptics';

const COLORS = {
  bg: '#080A0C',
  card: '#101317',
  gold: '#D8B459',
  text: '#FFFFFF',
  muted: '#8A939E',
  border: '#1A1E24',
  userBg: '#302D23',
  aiBg: '#13171B',
  glow: 'rgba(255, 215, 0, 0.12)',
};

const TypingIndicator = () => {
  const anim1 = useRef(new Animated.Value(0.3)).current;
  const anim2 = useRef(new Animated.Value(0.3)).current;
  const anim3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulse = (anim, delay) => {
      return Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.3, duration: 400, useNativeDriver: true }),
      ]);
    };
    const loop = Animated.loop(
      Animated.parallel([pulse(anim1, 0), pulse(anim2, 200), pulse(anim3, 400)])
    );
    loop.start();
    return () => loop.stop();
  }, [anim1, anim2, anim3]);

  return (
    <View style={styles.typingContainer}>
      <Animated.View style={[styles.dot, { opacity: anim1 }]} />
      <Animated.View style={[styles.dot, { opacity: anim2 }]} />
      <Animated.View style={[styles.dot, { opacity: anim3 }]} />
    </View>
  );
};

const cleanMobileMessageText = (rawText) => {
  if (!rawText) return '';
  let text = String(rawText);
  // Remove markdown horizontal rules
  text = text.replace(/^[ \t]*[-=_]{3,}[ \t]*$/gm, '');
  // Remove markdown table divider rows
  text = text.replace(/^[ \t]*\|?[ \t]*(:?-+:?[ \t]*\|)+[ \t]*(:?-+:?[ \t]*)?\|?[ \t]*$/gm, '');
  // Transform table rows into clean bullet points
  text = text.replace(/^[ \t]*\|(.+)\|[ \t]*$/gm, (_, p1) => {
    const cols = p1.split('|').map(c => c.trim()).filter(Boolean);
    if (cols.length === 0) return '';
    if (cols.length === 1) return `• ${cols[0]}`;
    if (cols.length === 2) return `• ${cols[0]}: ${cols[1]}`;
    const main = cols[0];
    const type = cols[1] || '';
    const price = cols[2] || '';
    const desc = cols[3] || '';
    let out = `• ${main}`;
    if (price) out += ` (${price})`;
    if (type) out += ` - ${type}`;
    if (desc) out += `\n  ${desc}`;
    return out;
  });
  // Clean markdown headers
  text = text.replace(/^[ \t]*#{1,6}[ \t]*/gm, '');
  // Remove all asterisks (* and **) completely
  text = text.replace(/\*\*/g, '').replace(/\*/g, '');
  // Remove backticks
  text = text.replace(/`/g, '');
  // Normalize extra newlines
  text = text.replace(/\n{3,}/g, '\n\n');
  return text.trim();
};

export default function AiChatScreen({ navigation }) {
  const insets = useContentInsets();
  const [input, setInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const flatListRef = useRef(null);
  const dispatch = useDispatch();

  const { messages, loading, error } = useSelector((s) => s.aiChat);
  const { token, isLoggedIn } = useSelector((s) => s.auth);

  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  useEffect(() => {
    if (isLoggedIn && token) {
      dispatch(loadChatHistory());
    }
  }, [isLoggedIn, token, dispatch]);

  useEffect(() => {
    if (messages.length > 0 || loading) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 120);
    }
  }, [messages.length, loading]);

  const handleSend = (textMsg) => {
    const messageText = typeof textMsg === 'string' ? textMsg : input;
    if (!messageText.trim()) return;

    triggerHaptic('light');
    dispatch(sendMessage({ message: messageText }));
    setInput('');
  };

  const handleReport = (message) => {
    Alert.alert(
      'Report Message',
      'Why are you reporting this message?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Inappropriate Content', onPress: () => submitReport(message, 'inappropriate') },
        { text: 'Misleading Information', onPress: () => submitReport(message, 'misleading') },
        { text: 'Spam', onPress: () => submitReport(message, 'spam') },
        { text: 'Other', onPress: () => submitReport(message, 'other') },
      ]
    );
  };

  const submitReport = async (message, reason) => {
    triggerHaptic('light');
    if (message.id == null) {
      Alert.alert('Report Unavailable', 'This older message cannot be reported because it has no server record.');
      return;
    }

    try {
      await dispatch(reportMessage({ messageId: message.id, reason })).unwrap();
      Alert.alert('Thank You', 'Your report has been submitted and will be reviewed.');
    } catch (reportError) {
      Alert.alert('Report Failed', reportError || 'Unable to submit this report.');
    }
  };

  const handleConnectSupport = async () => {
    triggerHaptic('light');
    const result = await dispatch(createSupportTicket());
    if (result.meta.requestStatus === 'fulfilled') {
      navigation.navigate('SupportChat', { ticketId: result.payload.id });
    } else {
      Alert.alert('Error', 'Failed to create support ticket. Please try again.');
    }
  };

  const renderMessage = ({ item }) => {
    const isUser = item.role === 'user' || item.sender === 'user';
    const rawContent = item.content || item.text || item.message || '';
    const messageContent = isUser ? rawContent : cleanMobileMessageText(rawContent);
    const showSupportButton = item.needs_human_support && !isUser;

    return (
      <View style={[styles.messageWrapper, isUser ? styles.msgRight : styles.msgLeft]}>
        {!isUser && (
          <View style={styles.avatarAI}>
            <Icon name="robot-outline" size={16} color="#FFD700" />
          </View>
        )}
        <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
          <Text style={[styles.bubbleText, isUser ? styles.userText : styles.aiText]}>
            {messageContent}
          </Text>
          {showSupportButton && (
            <TouchableOpacity
              style={styles.connectSupportBtn}
              onPress={handleConnectSupport}
            >
              <Icon name="headset" size={16} color="#000" />
              <Text style={styles.connectSupportText}>Connect with Support</Text>
            </TouchableOpacity>
          )}
          {!isUser && (
            <TouchableOpacity
              style={styles.reportBtn}
              onPress={() => handleReport(item)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Icon name="flag-outline" size={13} color="#666" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const quickPrompts = [
    {
      title: 'Gold analysis',
      subtitle: 'XAUUSD trends & key levels',
      query: 'Analyze XAUUSD market trend and technical outlook',
      icon: 'chart-timeline-variant-shimmer',
      color: '#D8B459',
    },
    {
      title: 'Understand the bot',
      subtitle: 'How KTS automation works',
      query: 'How does KTS10 Bot work and what are its key features?',
      icon: 'robot',
      color: '#00E5FF',
    },
    {
      title: 'Forex outlook',
      subtitle: 'EURUSD & GBPUSD concepts',
      query: 'Provide technical market analysis for EURUSD and GBPUSD',
      icon: 'currency-usd',
      color: '#00E676',
    },
    {
      title: 'Risk management',
      subtitle: 'Position sizing & loss limits',
      query: 'Explain KTS Risk Management and 5% loss control rules',
      icon: 'shield-check',
      color: '#FF9100',
    },
  ];

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.welcomeTopRow}>
        <View style={styles.orbCore}><Icon name="robot-outline" size={25} color={COLORS.gold} /></View>
        <Text style={styles.aiTagText}>KTS MARKETS / ASSISTANT</Text>
      </View>
      <Text style={styles.emptyTitle}>Your trading questions,{'\n'}a clearer perspective.</Text>
      <Text style={styles.emptyText}>Explore market concepts, understand your bot and build your trading knowledge.</Text>
      <Text style={styles.suggestionsLabel}>START A CONVERSATION</Text>

      {/* Suggestion Cards */}
      <View style={styles.chipsContainer}>
        {quickPrompts.map((item, i) => (
          <TouchableOpacity
            key={i}
            style={styles.chip}
            onPress={() => handleSend(item.query)}
            activeOpacity={0.75}
          >
            <View style={styles.chipIconBox}>
              <Icon name={item.icon} size={19} color={COLORS.gold} />
            </View>
            <View style={styles.chipContent}>
              <Text style={styles.chipTitle}>{item.title}</Text>
              <Text style={styles.chipSubtitle}>{item.subtitle}</Text>
            </View>
            <Icon name="arrow-top-right" size={15} color="#7D8892" style={styles.promptArrow} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.iconBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Icon name="arrow-left" size={22} color="#FFF" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={styles.aiBadge}>
            <Icon name="robot-outline" size={18} color="#FFD700" />
          </View>
          <View>
            <Text style={styles.headerTitle}>KTS Assistant</Text>
            <View style={styles.statusRow}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>AI Trading Assistant</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            dispatch(clearChatMessages());
          }}
          style={styles.iconBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Icon name="refresh" size={20} color="#A0A0A0" />
        </TouchableOpacity>
      </View>

      {/* Compliance Disclaimer Sub-bar */}
      <View style={styles.disclaimerBar}>
        <Icon name="shield-alert-outline" size={13} color="#FFD700" />
        <Text style={styles.disclaimerText}>
          AI insights are for education & analysis only. Not financial advice.
        </Text>
      </View>

      {/* Main Chat Area */}
      <View style={styles.chatArea}>
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(_, i) => i.toString()}
          contentContainerStyle={[
            styles.messageList,
            messages.length === 0 && { flexGrow: 1 },
          ]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={!loading ? renderEmptyState : null}
          ListFooterComponent={loading ? <TypingIndicator /> : null}
        />
      </View>

      {/* Input Area */}
      {error ? <Text style={styles.errorText}>{getAiErrorMessage({ message: error })}</Text> : null}

      <View
        style={[
          styles.inputContainer,
          { paddingBottom: keyboardVisible ? 12 : insets.bottom + 102 },
        ]}
      >
        <TourTarget id="ai-composer" style={[styles.inputWrapper, isFocused && styles.inputFocused]}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask KTS Assistant…"
            placeholderTextColor="#64748B"
            multiline
            maxLength={1000}
            editable={!loading}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!input.trim() || loading) && styles.sendBtnDisabled,
            ]}
            onPress={() => handleSend()}
            disabled={loading || !input.trim()}
            activeOpacity={0.8}
          >
            <Icon name="arrow-up" size={18} color="#000" />
          </TouchableOpacity>
        </TourTarget>
      </View>
    </KeyboardAvoidingView>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#080A0C',
    borderBottomWidth: 1,
    borderColor: '#1E2329',
  },
  iconBtn: {
    padding: 6,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginLeft: 8,
  },
  aiBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.25)',
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00C853',
    marginRight: 6,
  },
  statusText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '500',
  },

  disclaimerBar: {
    backgroundColor: 'rgba(255, 215, 0, 0.04)',
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1A1E24',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  disclaimerText: {
    fontSize: 11,
    color: '#8A939E',
    fontWeight: '500',
  },

  chatArea: {
    flex: 1,
  },
  messageList: {
    padding: 16,
    paddingBottom: 8,
  },

  messageWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  msgLeft: {
    justifyContent: 'flex-start',
  },
  msgRight: {
    justifyContent: 'flex-end',
  },

  avatarAI: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#13171B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#2A2E35',
  },
  userBubble: {
    backgroundColor: '#D8B459',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: '#13171B',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#1E2329',
  },

  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 21,
  },
  userText: {
    color: '#000000',
    fontWeight: '600',
  },
  aiText: {
    color: '#F1F5F9',
  },
  reportBtn: {
    alignSelf: 'flex-end',
    marginTop: 4,
    padding: 2,
  },

  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#13171B',
    alignSelf: 'flex-start',
    borderRadius: 14,
    marginLeft: 36,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1E2329',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D8B459',
    marginRight: 5,
  },

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },

  orbWrapper: {
    position: 'relative',
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  orbGlow: {
    position: 'absolute',
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
  },
  orbCore: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#13171B',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },

  aiTagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.25)',
    marginBottom: 10,
    gap: 5,
  },
  aiTagText: {
    color: '#D8B459',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },

  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyText: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 19,
    paddingHorizontal: 16,
  },

  chipsContainer: {
    width: '100%',
    gap: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F1318',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E242C',
  },
  chipIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#161B22',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
  },
  chipContent: {
    flex: 1,
  },
  chipTitle: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  chipSubtitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '400',
  },

  inputContainer: {
    backgroundColor: '#080A0C',
    paddingHorizontal: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#1A1E24',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#13171B',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1E2329',
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 4,
  },
  inputFocused: {
    borderColor: 'rgba(255, 215, 0, 0.4)',
    backgroundColor: '#161A1F',
  },
  input: {
    flex: 1,
    color: '#FFF',
    fontSize: 14,
    maxHeight: 100,
    minHeight: 36,
    paddingTop: Platform.OS === 'ios' ? 8 : 4,
    paddingBottom: Platform.OS === 'ios' ? 8 : 4,
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#D8B459',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sendBtnDisabled: {
    opacity: 0.3,
    backgroundColor: '#475569',
  },

  errorText: {
    color: '#FF4444',
    textAlign: 'center',
    fontSize: 12,
    marginVertical: 4,
    paddingHorizontal: 16,
  },
  connectSupportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D8B459',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginTop: 10,
    gap: 6,
  },
  connectSupportText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '700',
  },
});


const styles = StyleSheet.create({
  ...baseStyles,
  container: { flex: 1, backgroundColor: '#0B0D10' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 13, paddingVertical: 12, backgroundColor: '#111519', borderBottomWidth: 1, borderColor: '#272E34' },
  headerTitle: { color: '#F0F2F4', fontSize: 15, fontWeight: '600' },
  aiBadge: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#2D291F', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  statusDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#D8B459', marginRight: 5 },
  statusText: { color: '#89959F', fontSize: 9 },
  disclaimerBar: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 18, paddingVertical: 8, backgroundColor: '#151716' },
  disclaimerText: { color: '#84909A', fontSize: 9, flex: 1, lineHeight: 13 },
  messageList: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 16 },
  emptyContainer: { paddingTop: 20, paddingBottom: 20 },
  welcomeTopRow: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 24 },
  orbCore: { width: 47, height: 47, borderRadius: 14, backgroundColor: '#2A271F', alignItems: 'center', justifyContent: 'center' },
  aiTagText: { color: '#D8B459', fontSize: 9, fontWeight: '500', letterSpacing: 1.1 },
  emptyTitle: { color: '#F0F2F4', fontSize: 27, lineHeight: 34, fontWeight: '500', letterSpacing: -0.7, marginBottom: 12 },
  emptyText: { color: '#8B98A2', fontSize: 12, lineHeight: 20, marginBottom: 28 },
  suggestionsLabel: { color: '#74818B', fontSize: 9, fontWeight: '500', letterSpacing: 1.1, marginBottom: 12 },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  chip: { width: '48%', minHeight: 128, padding: 13, borderRadius: 14, backgroundColor: '#171C21', borderWidth: 1, borderColor: '#2A323A', justifyContent: 'space-between' },
  chipIconBox: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: '#28271F', marginBottom: 13 },
  chipContent: { flex: 1 },
  chipTitle: { color: '#E5EAEF', fontSize: 12, fontWeight: '600', marginBottom: 5 },
  chipSubtitle: { color: '#85929D', fontSize: 10, lineHeight: 15 },
  promptArrow: { position: 'absolute', top: 17, right: 13 },
  bubble: { maxWidth: '85%', paddingHorizontal: 13, paddingVertical: 11 },
  userBubble: { backgroundColor: '#302D23', borderRadius: 14, borderBottomRightRadius: 4, borderWidth: 1, borderColor: '#494230' },
  userText: { color: '#EFE7D4', fontWeight: '400' },
  aiBubble: { backgroundColor: '#171D22', borderRadius: 14, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#29323A' },
  bubbleText: { fontSize: 13, lineHeight: 21 },
  inputContainer: { backgroundColor: '#111519', paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#293139' },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1B2127', borderRadius: 13, borderWidth: 1, borderColor: '#303940', paddingLeft: 13, paddingRight: 6, paddingVertical: 5 },
  inputFocused: { borderColor: '#857143' },
  input: { flex: 1, color: '#F0F2F4', fontSize: 13, minHeight: 34, maxHeight: 100, paddingVertical: 6 },
  sendBtn: { width: 33, height: 33, borderRadius: 10, backgroundColor: '#D8B459', alignItems: 'center', justifyContent: 'center', marginLeft: 7 },
  sendBtnDisabled: { backgroundColor: '#39434B', opacity: 0.6 },
});
