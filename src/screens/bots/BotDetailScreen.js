import { NoticeState } from '../../components/common/NoticeState';
import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, KeyboardAvoidingView, Platform, TouchableOpacity, Alert, NativeModules, PermissionsAndroid } from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../theme/Icon';
import { COLORS } from '../../theme/darkTheme';
import { TYPOGRAPHY } from '../../theme/typography';
import { SPACING, RADIUS } from '../../theme/spacing';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { fetchBot, clearBot } from '../../store/botSlice';
import { botApi } from '../../api/bots';
import { formatWinRate } from '../../utils/formatters';
import { useCurrency } from '../../context/CurrencyContext';
import { RiskDisclaimer } from '../../components/common/RiskDisclaimer';
import { requestReviewPrompt } from '../../services/reviewPrompt';

export const BotDetailScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { bot, isLoading, error } = useSelector(s => s.bots);
  const { formatAmount } = useCurrency();
  const [budget, setBudget] = useState('');
  const [downloadReceipt, setDownloadReceipt] = useState(null);

  useEffect(() => {
    dispatch(fetchBot());
    return () => dispatch(clearBot());
  }, [dispatch]);

  const calculatedLotSize = useMemo(() => {
    if (!bot) return 0;
    const baseBalance = parseFloat(bot.base_balance) || 100;
    const baseLotSize = parseFloat(bot.base_lot_size) || 0.1;
    const userBudget = parseFloat(budget) || 0;
    if (userBudget <= 0) return 0;
    return ((userBudget / baseBalance) * baseLotSize).toFixed(2);
  }, [budget, bot]);

  const handleDemoRequest = () => {
    navigation.navigate('Demo');
  };

  const handleDownloadBotFile = async () => {
    if (!bot?.bot_file_access?.has_access) {
      Alert.alert(
        'Access Restricted',
        bot?.bot_file_access?.reason || 'You need an approved Demo or Real Account to download this bot file.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Submit Account Request', onPress: handleDemoRequest },
        ]
      );
      return;
    }

    try {
      const url = await botApi.getDownloadUrl();
      if (!url) {
        throw new Error('The secure download link could not be created.');
      }
      if (Platform.OS === 'android') {
        if (!NativeModules.BotDownload) {
          throw new Error('Device download service is unavailable. Please update the app.');
        }
        if (Platform.Version <= 28) {
          const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            Alert.alert('Storage permission needed', 'Allow storage access to save the bot file in Downloads.');
            return;
          }
        }
        const receipt = await NativeModules.BotDownload.enqueue(url, botFile?.file_name || 'KTS_Bot.ex5');
        setDownloadReceipt(receipt);
        Alert.alert(
          'Download started',
          'The bot file is downloading directly to your Downloads folder. After it completes, use Share Bot File to email it.',
          [{ text: 'OK', onPress: () => requestReviewPrompt('bot_download') }],
        );
      } else {
        throw new Error('Direct bot file download is currently available on Android.');
      }
    } catch (err) {
      Alert.alert('Download Error', err.message || 'Unable to download file.');
    }
  };

  const handleShareBotFile = async () => {
    if (!downloadReceipt?.downloadId || !NativeModules.BotDownload?.share) {
      Alert.alert('Download required', 'Download the bot file first, then share it by email or another app.');
      return;
    }
    try {
      await NativeModules.BotDownload.share(downloadReceipt.downloadId);
    } catch (error) {
      Alert.alert('Unable to share', error.message || 'Wait for the download to complete and try again.');
    }
  };

  if (isLoading) return <View style={styles.container}><Text style={styles.loading}>Loading...</Text></View>;
  if (error) return <ScrollView style={styles.container} contentContainerStyle={styles.content}><NoticeState title="Bot details unavailable" message={error} actionLabel="Try again" onAction={() => dispatch(fetchBot())} /></ScrollView>;
  if (!bot) return <View style={styles.container}><Text style={styles.loading}>Bot not found</Text></View>;

  const isActive = bot.status?.toLowerCase() === 'active';
  const baseBalance = parseFloat(bot.base_balance) || 100;
  const baseLotSize = parseFloat(bot.base_lot_size) || 0.1;
  const botFile = bot.bot_file;
  const fileAccess = bot.bot_file_access;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{bot.name}</Text>
            <Text style={styles.mode}>{bot.mode?.toUpperCase()} MODE</Text>
          </View>
          <Badge text={bot.status?.toUpperCase()} variant={bot.status} size="large" />
        </View>

        {/* Bot File / EA Executable Download Card */}
        <Card style={styles.fileCard}>
          <View style={styles.fileHeader}>
            <View style={styles.fileIconWrapper}>
              <Icon name="file-code-outline" size={24} color={COLORS.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fileTitle}>Bot Software File</Text>
              <Text style={styles.fileSubtitle}>
                {botFile?.file_name ? `${botFile.file_name} (${botFile.file_size || 'Ready'})` : 'Official EA / Executable'}
              </Text>
            </View>
            {fileAccess?.has_access ? (
              <View style={styles.accessBadgeApproved}>
                <Icon name="check-circle" size={13} color="#00C087" />
                <Text style={styles.accessBadgeApprovedText}>UNLOCKED</Text>
              </View>
            ) : (
              <View style={styles.accessBadgeLocked}>
                <Icon name="lock" size={13} color="#FF9800" />
                <Text style={styles.accessBadgeLockedText}>LOCKED</Text>
              </View>
            )}
          </View>

          {botFile?.available ? (
            <View style={styles.fileBody}>
              {fileAccess?.has_access ? (
                <>
                  <Text style={styles.fileDescText}>
                    Your account has been approved by admin. You can download the trading bot software file directly to your device.
                  </Text>
                  <TouchableOpacity style={styles.downloadBtn} onPress={handleDownloadBotFile}>
                    <Icon name="download" size={20} color="#0B0D10" />
                    <Text style={styles.downloadBtnText}>
                      Download Bot File ({botFile.file_type || 'EXE / EX5'})
                    </Text>
                  </TouchableOpacity>
                  {downloadReceipt && (
                    <TouchableOpacity style={styles.shareBotBtn} onPress={handleShareBotFile}>
                      <Icon name="share-variant-outline" size={19} color={COLORS.gold} />
                      <Text style={styles.shareBotBtnText}>Share Bot File by Email</Text>
                    </TouchableOpacity>
                  )}
                </>
              ) : (
                <>
                  <View style={styles.lockedNoticeBox}>
                    <Icon name="information-outline" size={18} color="#FFB300" style={{ marginTop: 2 }} />
                    <Text style={styles.lockedNoticeText}>
                      {fileAccess?.reason || 'Download access requires an approved Demo or Real Account request.'}
                    </Text>
                  </View>

                  <TouchableOpacity style={styles.unlockBtn} onPress={handleDemoRequest}>
                    <Icon name="shield-account-outline" size={18} color={COLORS.gold} />
                    <Text style={styles.unlockBtnText}>
                      {fileAccess?.status === 'pending' ? 'View Request Status' : 'Request Account Approval'}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          ) : (
            <View style={styles.fileBody}>
              <Text style={styles.noFileText}>
                The bot file is not available yet. Check again later.
              </Text>
            </View>
          )}
        </Card>

        <Card style={styles.estCard}>
          <Text style={styles.estTitle}>Strategy settings</Text>
          <View style={styles.estRow}><Text style={styles.estLabel}>On {formatAmount(baseBalance)} balance</Text><Text style={styles.estValue}>Lot Size: {baseLotSize}</Text></View>
          <View style={styles.estRow}><Text style={styles.estLabel}>Take Profit</Text><Text style={styles.estValue}>{bot.take_profit_pips || 10} pips</Text></View>
          <View style={[styles.estRow, { borderBottomWidth: 0 }]}><Text style={styles.estLabel}>Stop Loss</Text><Text style={styles.estValue}>{bot.stop_loss_pips || 5} pips</Text></View>
        </Card>

        <Card style={styles.budgetCard}>
          <Text style={styles.budgetTitle}>Your Budget</Text>
          <View style={styles.inputWrapper}>
            <TextInput style={styles.input} value={budget} onChangeText={setBudget} placeholder="0.00" placeholderTextColor="#666" keyboardType="numeric" maxLength={10} />
            <Text style={styles.inputSuffix}>USDT</Text>
          </View>
          {parseFloat(budget) > 0 && (
            <View style={styles.resultBox}>
              <Text style={styles.resultLabel}>Your Lot Size</Text>
              <Text style={styles.resultValue}>{calculatedLotSize}</Text>
            </View>
          )}
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Reported Bot Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.stat}><Text style={styles.statLabel}>Reported Trades</Text><Text style={styles.statValue}>{bot.total_trades || 0}</Text></View>
            <View style={styles.stat}><Text style={styles.statLabel}>Reported Win Rate</Text><Text style={styles.statValue}>{formatWinRate(bot.winning_trades, bot.total_trades)}</Text></View>
          </View>
        </Card>

        {bot.error_message ? (
          <View style={styles.errorCard}>
            <Icon name="alert-circle-outline" size={20} color={COLORS.red} />
            <Text style={styles.errorText}>{bot.error_message}</Text>
          </View>
        ) : null}

        <View style={styles.actions}>
          <Button title="Trade History" variant="outline" onPress={() => navigation.navigate('BotTrades')} />
        </View>

        <TouchableOpacity style={styles.demoBtn} onPress={handleDemoRequest}>
          <Icon name="shield-account-outline" size={20} color={COLORS.gold} />
          <Text style={styles.demoBtnText}>
            {fileAccess?.status === 'pending' ? 'View Account Approval Status' : 'Submit / Verify Exness Account'}
          </Text>
        </TouchableOpacity>

        <RiskDisclaimer style={{ marginTop: 20 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  content: {
    padding: 20,
    paddingBottom: 132,
  },
  loading: { color: COLORS.white, textAlign: 'center', marginTop: 100 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xl,
    gap: 12,
  },
  name: {
    ...TYPOGRAPHY.h1,
    color: '#F0F2F4',
    flexShrink: 1,
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  mode: { ...TYPOGRAPHY.body3, color: COLORS.gold, marginTop: 4 },

  fileCard: {
    marginBottom: SPACING.lg,
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 18,
  },
  fileHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fileIconWrapper: {
    backgroundColor: 'rgba(216,180,89,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: 'rgba(216,180,89,0.2)',
    borderWidth: 0,
    width: 34,
    height: 34,
    borderRadius: 10,
  },
  fileTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '500',
  },
  fileSubtitle: {
    color: COLORS.grey,
    marginTop: 2,
    fontSize: 11,
    lineHeight: 18,
  },
  accessBadgeApproved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,192,135,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,192,135,0.3)',
  },
  accessBadgeApprovedText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#00C087',
    letterSpacing: 0.5,
  },
  accessBadgeLocked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,152,0,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,152,0,0.3)',
  },
  accessBadgeLockedText: { fontSize: 11, fontWeight: '600', color: '#FF9800', letterSpacing: 0.5 },
  fileBody: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#1F2730' },
  fileDescText: {
    color: '#A0AEC0',
    marginBottom: 12,
    fontSize: 12,
    lineHeight: 21,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.gold,
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
    shadowColor: COLORS.gold,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    shadowOpacity: 0,
    elevation: 0,
  },
  downloadBtnText: {
    color: '#0B0D10',
    letterSpacing: 0,
    fontSize: 13,
    fontWeight: '500',
  },
  shareBotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#15191D',
    borderRadius: 12,
    paddingVertical: 13,
    marginTop: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(216,180,89,0.4)',
  },
  shareBotBtnText: { fontSize: 14, color: COLORS.gold, fontWeight: '600' },
  lockedNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(255,179,0,0.08)',
    borderRadius: 10,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,179,0,0.2)',
    marginBottom: 12,
  },
  lockedNoticeText: { flex: 1, fontSize: 13, color: '#E2E8F0', lineHeight: 18 },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1C232B',
    borderRadius: 12,
    paddingVertical: 13,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(216,180,89,0.4)',
  },
  unlockBtnText: { fontSize: 14, color: COLORS.gold, fontWeight: '700' },
  noFileText: {
    fontSize: 13,
    color: '#718096',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 6,
  },

  estCard: {
    marginBottom: SPACING.lg,
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 18,
  },
  estTitle: {
    color: COLORS.white,
    marginBottom: 12,
    fontSize: 15,
    fontWeight: '500',
  },
  estRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.darkBorder,
  },
  estLabel: { fontSize: 14, color: COLORS.grey },
  estValue: { fontSize: 14, color: COLORS.gold, fontWeight: '600' },
  budgetCard: {
    marginBottom: SPACING.lg,
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 18,
  },
  budgetTitle: { fontSize: 16, color: COLORS.white, fontWeight: '700', marginBottom: 12 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderColor: '#2A2A2A',
    paddingHorizontal: 14,
    backgroundColor: '#0F1419',
    borderWidth: 0,
  },
  input: { flex: 1, height: 48, color: COLORS.white, fontSize: 18, fontWeight: '700' },
  inputSuffix: { fontSize: 14, color: COLORS.grey, fontWeight: '600' },
  resultBox: {
    marginTop: 12,
    borderRadius: 12,
    padding: 12,
    borderColor: 'rgba(216,180,89,0.15)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1B2127',
    borderWidth: 0,
  },
  resultLabel: { fontSize: 14, color: COLORS.grey },
  resultValue: { fontSize: 20, color: COLORS.gold, fontWeight: '600' },
  card: {
    marginBottom: SPACING.lg,
    borderColor: '#283038',
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 18,
  },
  cardTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.white,
    marginBottom: SPACING.md,
    fontSize: 15,
    fontWeight: '500',
  },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  stat: { width: '50%', paddingVertical: 8 },
  statLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.grey,
    fontSize: 10,
  },
  statValue: {
    ...TYPOGRAPHY.body1,
    color: COLORS.white,
    marginTop: 4,
    fontSize: 20,
    fontWeight: '400',
  },
  actions: { gap: SPACING.md, marginTop: SPACING.lg },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,68,68,0.1)',
    borderRadius: 12,
    padding: 12,
    marginTop: SPACING.lg,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,68,68,0.2)',
  },
  errorText: { flex: 1, fontSize: 13, color: COLORS.red, lineHeight: 18 },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#15191D',
    borderRadius: 12,
    paddingVertical: 15,
    marginTop: SPACING.lg,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(216,180,89,0.4)',
  },
  demoBtnText: { color: COLORS.gold, fontSize: 13, fontWeight: '600' },
});
