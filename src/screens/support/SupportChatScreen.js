import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Image,
  Linking,
} from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import { ChatAvatar } from '../../components/common/ChatAvatar';
import { useContentInsets } from '../../hooks/useContentInsets';
import Icon from '../../theme/Icon';
import { launchImageLibrary } from 'react-native-image-picker';
import { sendSupportMessage, loadSupportMessages } from '../../store/supportChatSlice';

const API_ORIGIN = 'https://kts-backend.vercel.app';

const resolveAttachmentUrl = (attachment) => {
  const rawUrl = typeof attachment === 'string' ? attachment : attachment?.url || '';
  if (!rawUrl) return '';
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  const cleanPath = rawUrl.replace(/^\/+/, '');
  return `${API_ORIGIN}/${cleanPath.startsWith('storage/') ? cleanPath : `storage/${cleanPath}`}`;
};

const COLORS = {
  bg: '#0B0D10',
  card: '#101317',
  gold: '#D4A843',
  text: '#F0F2F4',
  muted: '#8A939E',
  border: '#1A1E24',
  userBg: '#D4A843',
  supportBg: '#1A2332',
  autoBg: '#1A2332',
};

export default function SupportChatScreen({ navigation, route }) {
  const insets = useContentInsets();
  const [input, setInput] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { shown.remove(); hidden.remove(); };
  }, []);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const flatListRef = useRef(null);
  const pollRef = useRef(null);
  const dispatch = useDispatch();

  const { user } = useSelector(s => s.auth);
  const { messages, loading, sending, ticketId, error, currentTicket } = useSelector((s) => s.supportChat);
  const { ticketId: routeTicketId } = route.params || {};

  const currentTicketId = routeTicketId || ticketId;

  useEffect(() => {
    if (currentTicketId) {
      dispatch(loadSupportMessages(currentTicketId));
    }
  }, [currentTicketId, dispatch]);

  // Real-time polling - every 10 seconds
  useEffect(() => {
    if (currentTicketId) {
      pollRef.current = setInterval(() => {
        dispatch(loadSupportMessages(currentTicketId));
      }, 10000);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [currentTicketId, dispatch]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 120);
    }
  }, [messages.length]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (currentTicketId) {
      await dispatch(loadSupportMessages(currentTicketId));
    }
    setRefreshing(false);
  }, [currentTicketId, dispatch]);

  const handlePickFile = () => {
    launchImageLibrary({ mediaType: 'mixed', quality: 0.8, maxWidth: 1200, maxHeight: 1200 }, (response) => {
      if (response.didCancel) return;
      if (response.errorCode) {
        Alert.alert('Error', response.errorMessage || 'Failed to pick file');
        return;
      }
      if (response.assets && response.assets[0]) {
        setSelectedFile(response.assets[0]);
      }
    });
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedFile) || !currentTicketId) return;

    try {
      await dispatch(sendSupportMessage({
        ticketId: currentTicketId,
        message: input.trim() || (selectedFile ? 'Sent an attachment' : ''),
        attachment: selectedFile,
      })).unwrap();
      setSelectedFile(null);
      setInput('');
      await dispatch(loadSupportMessages(currentTicketId));
    } catch (err) {
      Alert.alert('Message Not Sent', typeof err === 'string' ? err : 'Please check your connection and try again.');
    }
  };

  const renderMessage = ({ item }) => {
    const isSystem = Boolean(item.is_system);
    const ownerId = user?.id || currentTicket?.user_id;
    const isUser = !isSystem && (item.sender === 'user' || (!item.sender && ownerId != null && String(item.user_id) === String(ownerId)));
    const hasAttachment = item.attachment;
    const attachmentUrl = resolveAttachmentUrl(hasAttachment);

    return (
      <View style={[styles.messageRow, isUser ? styles.userRow : styles.supportRow]}>
        {!isUser && <Image source={require('../../../assets/kts-app-icon.png')} style={styles.messageAvatar} accessibilityLabel="KTS support" />}
        <View style={[
          styles.messageBubble,
          isUser ? styles.userBubble : styles.supportBubble,
          isSystem && styles.autoBubble,
        ]}>
          {!isSystem && <Text style={[styles.senderLabel, isUser && styles.userSenderLabel]}>{isUser ? 'You' : isSystem ? 'KTS assistant' : 'KTS Support'}</Text>}
          {isSystem && (
            <View style={styles.autoBadge}>
              <Icon name="robot-outline" size={12} color={COLORS.gold} />
              <Text style={styles.autoBadgeText}>KTS Bot</Text>
            </View>
          )}
          <Text style={[styles.messageText, isUser ? styles.userText : styles.supportText]}>
            {item.message}
          </Text>
          {hasAttachment && (
            <View style={styles.attachmentContainer}>
              {attachmentUrl.match(/\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i) ? (
                <Image
                  source={{ uri: attachmentUrl }}
                  style={styles.attachmentImage}
                  resizeMode="cover"
                />
              ) : (
                <TouchableOpacity
                  style={styles.fileAttachment}
                  onPress={() => Linking.openURL(attachmentUrl).catch(() => {
                    Alert.alert('Unable to Open', 'This attachment could not be opened on your device.');
                  })}
                >
                  <Icon name="file-document-outline" size={20} color={COLORS.gold} />
                  <Text style={styles.fileName}>{attachmentUrl.split('/').pop()}</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
          <Text style={[styles.timeText, isUser ? styles.userTime : styles.supportTime]}>
            {item.created_at ? new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
          </Text>
        </View>
        {isUser && <ChatAvatar name={user?.name || 'You'} avatar={user?.avatar} size={22} />}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Icon name="arrow-left" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Image source={require('../../../assets/kts-app-icon.png')} style={styles.headerLogo} />
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>KTS Support</Text>
          <Text style={styles.headerSubtitle}>
            {sending ? 'Sending...' : 'Replies refresh automatically'}
          </Text>
        </View>
<View style={styles.privateBadge}><Icon name="shield-check-outline" size={17} color={COLORS.gold} /></View>
      </View>

      <View style={styles.conversationInfo}><Icon name="headset" size={14} color={COLORS.gold} /><Text style={styles.conversationInfoText}>{currentTicketId ? 'Account help · Ticket #' + currentTicketId : 'Account help & technical support'}</Text></View>
      {!currentTicketId || error ? (
        <View style={styles.errorBanner}>
          <Icon name="alert-circle-outline" size={18} color="#FF6B6B" />
          <Text style={styles.errorBannerText}>
            {!currentTicketId ? 'No support ticket is open. Go back and start a new chat.' : error}
          </Text>
        </View>
      ) : null}

      {/* Selected File Preview */}
      {selectedFile && (
        <View style={styles.filePreview}>
          <View style={styles.filePreviewContent}>
            <Icon name="image-outline" size={20} color={COLORS.gold} />
            <Text style={styles.filePreviewText} numberOfLines={1}>
              {selectedFile.fileName || 'Attachment'}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setSelectedFile(null)}>
            <Icon name="close-circle" size={20} color="#FF4444" />
          </TouchableOpacity>
        </View>
      )}

      {/* Messages */}
      {loading && !refreshing && !messages.length ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.gold} />
          <Text style={styles.loadingText}>Loading messages...</Text>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item, index) => String(item.id || `msg-${index}`)}
          contentContainerStyle={styles.messagesList}
          ListEmptyComponent={!loading ? <View style={styles.emptyState}><Icon name="message-text-outline" size={26} color={COLORS.gold} /><Text style={styles.emptyTitle}>How can we help?</Text><Text style={styles.emptyText}>Describe your issue or attach a screenshot. Replies will appear here.</Text></View> : null}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.gold}
              colors={[COLORS.gold]}
            />
          }
        />
      )}

      {/* Input */}
      <View style={[styles.inputContainer, { paddingBottom: keyboardVisible ? 10 : insets.bottom + 102 }]}>
        <TouchableOpacity
          style={[styles.attachBtn, !currentTicketId && styles.sendBtnDisabled]}
          accessibilityLabel="Attach a file"
          onPress={handlePickFile}
          disabled={!currentTicketId || sending}
        >
          <Icon name="paperclip" size={22} color={COLORS.muted} />
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          editable={Boolean(currentTicketId) && !sending}
          accessibilityLabel="Message KTS support"
          value={input}
          onChangeText={setInput}
          placeholder="Type your message..."
          placeholderTextColor={COLORS.muted}
          multiline
          maxLength={5000}
        />
        <TouchableOpacity
          style={[styles.sendBtn, ((!input.trim() && !selectedFile) || sending || !currentTicketId) && styles.sendBtnDisabled]}
          accessibilityLabel="Send support message"
          onPress={handleSend}
          disabled={(!input.trim() && !selectedFile) || sending || !currentTicketId}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#000" />
          ) : (
            <Icon name="send" size={20} color="#000" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomColor: COLORS.border,
    "paddingHorizontal": 18,
    "paddingVertical": 14,
    "backgroundColor": "#101418",
    "borderBottomWidth": 0
  },
  backBtn: {
    padding: 4,
    "width": 32,
    "height": 36,
    "alignItems": "center",
    "justifyContent": "center",
    "marginRight": 10
  },
  headerInfo: {
    flex: 1
  },
  headerTitle: {
    color: '#F0F2F4',
    letterSpacing: 0,
    "fontSize": 16,
    "fontWeight": "600"
  },
  headerSubtitle: {
    color: COLORS.muted,
    "fontSize": 10,
    "lineHeight": 16,
    "marginTop": 3
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 107, 107, 0.25)'
  },
  errorBannerText: {
    flex: 1,
    color: '#FFB4B4',
    fontSize: 12,
    lineHeight: 17
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 10
  },
  messagesList: {
    "padding": 18,
    "paddingTop": 24,
    "paddingBottom": 20,
    "flexGrow": 1
  },
  messageRow: {
    "flexDirection": "row",
    "alignItems": "flex-end",
    "gap": 7,
    "marginBottom": 18
  },
  userRow: {
    "justifyContent": "flex-end",
    "alignItems": "flex-end"
  },
  supportRow: {
    "justifyContent": "flex-start",
    "alignItems": "flex-end"
  },
  messageBubble: {
    "maxWidth": "82%",
    "padding": 13,
    "borderRadius": 16
  },
  userBubble: {
    "backgroundColor": "#302B1E",
    "borderWidth": 1,
    "borderColor": "#49402A",
    "borderBottomRightRadius": 4
  },
  supportBubble: {
    "backgroundColor": "#191F25",
    "borderBottomLeftRadius": 4
  },
  autoBubble: {
    borderColor: COLORS.gold + '40',
    backgroundColor: '#1B2127',
    borderWidth: 0
  },
  autoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 4
  },
  autoBadgeText: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '600'
  },
  messageText: {
    "fontSize": 13,
    "lineHeight": 20
  },
  userText: {
    "color": "#ECE6D7"
  },
  supportText: {
    color: COLORS.text
  },
  timeText: {
    "fontSize": 9,
    "marginTop": 7
  },
  userTime: {
    "color": "#B6A577",
    "textAlign": "right"
  },
  supportTime: {
    color: COLORS.muted
  },
  attachmentContainer: {
    marginTop: 8
  },
  attachmentImage: {
    width: 200,
    height: 150,
    borderRadius: 8
  },
  fileAttachment: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: 8,
    borderRadius: 8,
    gap: 6
  },
  fileName: {
    color: COLORS.text,
    fontSize: 12
  },
  filePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border
  },
  filePreviewContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1
  },
  filePreviewText: {
    color: COLORS.text,
    fontSize: 13,
    flex: 1
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    "paddingHorizontal": 16,
    "paddingTop": 12,
    "backgroundColor": "#101418",
    "borderTopWidth": 1,
    "borderTopColor": "#242B32",
    "gap": 8
  },
  attachBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    "width": 28,
    "height": 44
  },
  input: {
    flex: 1,
    color: COLORS.text,
    maxHeight: 100,
    "minHeight": 44,
    "paddingVertical": 11,
    "paddingHorizontal": 14,
    "fontSize": 13,
    "borderWidth": 1,
    "borderColor": "#2A323A",
    "backgroundColor": "#191F25",
    "borderRadius": 16
  },
  sendBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    "width": 44,
    "height": 44,
    "borderRadius": 14,
    "marginLeft": 0,
    "backgroundColor": "#D8B459"
  },
  sendBtnDisabled: {
    opacity: 0.5
  },
  headerLogo: {
    "width": 38,
    "height": 38,
    "borderRadius": 11,
    "marginRight": 12
  },
  privateBadge: {
    "width": 32,
    "height": 32,
    "borderRadius": 10,
    "backgroundColor": "#24231C",
    "alignItems": "center",
    "justifyContent": "center"
  },
  conversationInfo: {
    "flexDirection": "row",
    "alignItems": "center",
    "gap": 7,
    "paddingHorizontal": 22,
    "paddingVertical": 10,
    "borderBottomWidth": 1,
    "borderBottomColor": "#20262B"
  },
  conversationInfoText: {
    "fontSize": 10,
    "color": "#8A959F"
  },
  messageAvatar: {
    "width": 22,
    "height": 22,
    "borderRadius": 11,
    "marginBottom": 3
  },
  senderLabel: {
    "fontSize": 10,
    "fontWeight": "600",
    "color": "#D2B367",
    "marginBottom": 5
  },
  userSenderLabel: {
    "color": "#C8B376"
  },
  emptyState: {
    "flex": 1,
    "justifyContent": "center",
    "alignItems": "center",
    "paddingHorizontal": 32,
    "paddingVertical": 40
  },
  emptyTitle: {
    "fontSize": 18,
    "color": "#E9EDF0",
    "fontWeight": "500",
    "marginTop": 14
  },
  emptyText: {
    "fontSize": 12,
    "lineHeight": 20,
    "color": "#8A959F",
    "textAlign": "center",
    "marginTop": 8
  }
});
