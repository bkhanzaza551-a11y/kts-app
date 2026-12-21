import { TourTarget } from '../../components/common/InteractiveTourGuide';
import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, TextInput, KeyboardAvoidingView, Platform, Alert, NativeModules, PermissionsAndroid } from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../theme/Icon';
import { useContentInsets } from '../../hooks/useContentInsets';
import { fetchBot } from '../../store/botSlice';
import { formatWinRate } from '../../utils/formatters';
import { useCurrency } from '../../context/CurrencyContext';
import { Skeleton } from '../../components/common/Skeleton';
import { RiskDisclaimer } from '../../components/common/RiskDisclaimer';
const COLORS = { black: '#0B0D10', white: '#F0F2F4', grey: '#87939D', gold: '#D8B459', green: '#36B889', red: '#E46B71' };
import { botApi } from '../../api/bots';
import { requestReviewPrompt } from '../../services/reviewPrompt';

export const BotListScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { bot, isLoading } = useSelector(s => s.bots);
  const [refreshing, setRefreshing] = useState(false);
  const [budget, setBudget] = useState('');
  const [downloadReceipt, setDownloadReceipt] = useState(null);
  const { formatAmount } = useCurrency();
  const insets = useContentInsets();

  useEffect(() => { dispatch(fetchBot()); }, [dispatch]);

  const onRefresh = async () => {
    setRefreshing(true);
    await dispatch(fetchBot());
    setRefreshing(false);
  };

  const handleDemoRequest = () => {
    navigation.navigate('Demo');
  };

  const handleDownloadBotFile = async () => {
    if (!bot?.bot_file_access?.has_access) {
      handleDemoRequest();
      return;
    }

    try {
      const secureFileUrl = await botApi.getDownloadUrl();
      if (!secureFileUrl) {
        throw new Error('The bot file could not be prepared for download.');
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
        const receipt = await NativeModules.BotDownload.enqueue(secureFileUrl, bot.bot_file?.file_name || 'KTS_Bot.ex5');
        setDownloadReceipt(receipt);
        Alert.alert(
          'Download started',
          'The bot file is downloading directly to your Downloads folder. After it completes, use Share Bot File to email it.',
          [{ text: 'OK', onPress: () => requestReviewPrompt('bot_download') }],
        );
      } else {
        throw new Error('Direct bot file download is currently available on Android.');
      }
    } catch (error) {
      Alert.alert('Download Error', error.message || 'Unable to download the bot file.');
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

  const calculatedLotSize = useMemo(() => {
    if (!bot) return '0.00';
    const baseBalance = parseFloat(bot.base_balance) || 100;
    const baseLotSize = parseFloat(bot.base_lot_size) || 0.01;
    const userBudget = parseFloat(budget) || 0;
    if (userBudget <= 0) return '0.00';
    return ((userBudget / baseBalance) * baseLotSize).toFixed(2);
  }, [budget, bot]);

  if (isLoading && !bot) {
    return (
      <View style={styles.container}>
        <TourTarget id="bots-header" style={[styles.header, { paddingTop: insets.top + 15 }]}>
          <View>
            <Text style={styles.pageEyebrow}>KTS AUTOMATION</Text>
            <Text style={styles.headerTitle}>Trading bot</Text>
            <Text style={styles.headerSub}>Your strategy. One workspace.</Text>
          </View>
        </TourTarget>
        <ScrollView contentContainerStyle={styles.loadingContainer}>
          <View style={styles.botCard}>
            <View style={styles.cardHeader}>
              <Skeleton width={56} height={56} borderRadius={16} style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Skeleton width={140} height={20} borderRadius={4} style={{ marginBottom: 8 }} />
                <Skeleton width={90} height={14} borderRadius={4} />
              </View>
              <Skeleton width={80} height={28} borderRadius={14} />
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  if (!bot) {
    return (
      <View style={styles.container}>
        <TourTarget id="bots-header" style={[styles.header, { paddingTop: insets.top + 15 }]}>
          <View>
            <Text style={styles.pageEyebrow}>KTS MARKETS / AUTOMATION</Text>
            <Text style={styles.headerTitle}>Trading bot</Text>
            <Text style={styles.headerSub}>Manage your strategy and position size</Text>
          </View>
        </TourTarget>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBg}>
            <Icon name="robot-outline" size={60} color={COLORS.gold} />
          </View>
          <Text style={styles.emptyTitle}>Bot Not Configured</Text>
          <Text style={styles.emptyDesc}>The KTS Trading Bot is being set up.</Text>
        </View>
      </View>
    );
  }

  const isActive = bot.status?.toLowerCase() === 'active';
  const baseBalance = parseFloat(bot.base_balance) || 100;
  const baseLotSize = parseFloat(bot.base_lot_size) || 0.01;
  const tp = bot.take_profit_pips || 10;
  const sl = bot.stop_loss_pips || 5;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        <TourTarget id="bots-header" style={[styles.header, { paddingTop: insets.top + 15 }]}>
          <View>
            <Text style={styles.pageEyebrow}>KTS MARKETS / AUTOMATION</Text>
            <Text style={styles.headerTitle}>Trading bot</Text>
            <Text style={styles.headerSub}>Manage your strategy and position size</Text>
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={onRefresh}>
            <Icon name="refresh" size={20} color={COLORS.gold} />
          </TouchableOpacity>

        </TourTarget>

        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 115 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.gold} />}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={styles.heroTop}>
              <View style={styles.heroTag}><Icon name="robot-outline" size={16} color={COLORS.gold} /><Text style={styles.heroTagText}>MT5 AUTOMATION</Text></View>
              <View style={styles.heroStatus}><View style={[styles.statusDot, {backgroundColor:isActive ? COLORS.green : COLORS.grey}]} /><Text style={[styles.heroStatusText,{color:isActive ? COLORS.green : COLORS.grey}]}>{bot.status?.toUpperCase() || 'INACTIVE'}</Text></View>
            </View>
            <Text style={styles.heroName}>{bot.name}</Text>
            <Text style={styles.heroDescription}>{bot.description || 'Automated MetaTrader 5 strategy'}</Text>
            <View style={styles.heroMeta}>
              <View style={styles.metaItem}><Text style={styles.metaLabel}>Execution mode</Text><Text style={styles.metaValue}>{bot.mode?.toUpperCase() || 'DEMO'}</Text></View>
              <View style={styles.metaDivider}/>
              <View style={styles.metaItem}><Text style={styles.metaLabel}>Auto trading</Text><Text style={[styles.metaValue,{color:bot.auto_trade ? COLORS.green : COLORS.grey}]}>{bot.auto_trade ? 'Enabled' : 'Off'}</Text></View>
            </View>
            <TouchableOpacity style={styles.heroAction} onPress={()=>navigation.navigate('BotDetail')}><Text style={styles.heroActionText}>Manage bot & file access</Text><Icon name="arrow-top-right" size={19} color="#111417" /></TouchableOpacity>
          </View>

          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Performance</Text><Text style={styles.sectionCaption}>REPORTED BOT DATA</Text></View>
          <View style={styles.performancePanel}>
            <View style={styles.performanceMain}>
              <View style={styles.performanceColumn}><Text style={styles.metricLabel}>Win rate</Text><Text style={styles.winValue}>{formatWinRate(bot.winning_trades, bot.total_trades)}</Text></View>
              <View style={styles.performanceDivider}/>
              <View style={styles.performanceColumn}><Text style={styles.metricLabel}>Total trades</Text><Text style={styles.tradeValue}>{bot.total_trades || 0}</Text></View>
            </View>
            <View style={styles.limitRow}><Icon name="calendar-clock-outline" size={16} color={COLORS.grey}/><Text style={styles.limitText}>Daily trade limit</Text><Text style={styles.limitValue}>{bot.max_daily_trades || 10} trades</Text></View>
          </View>

          {/* Budget Input Card */}
          <View style={styles.budgetCard}>
            <View style={styles.calculatorHeading}><Icon name="calculator-variant-outline" size={19} color={COLORS.gold} /><Text style={styles.budgetTitle}>Size your position</Text></View>
            <Text style={styles.budgetSubtitle}>Enter a budget to estimate your lot size.</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  value={budget}
                  onChangeText={setBudget}
                  placeholder="0.00"
                  placeholderTextColor="#666"
                  keyboardType="numeric"
                  maxLength={10}
                />
                <Text style={styles.inputSuffix}>USDT</Text>
              </View>
            </View>

            <View style={styles.budgetPresets}>{[100,500,1000].map(amount=><TouchableOpacity key={amount} style={[styles.preset,Number(budget)===amount && styles.presetSelected]} onPress={()=>setBudget(String(amount))}><Text style={[styles.presetText,Number(budget)===amount && {color:COLORS.gold}]}>{amount} USDT</Text></TouchableOpacity>)}</View>
            {(
              <View style={styles.resultBox}>
                <View style={styles.resultRow}>
                  <Text style={styles.resultLabel}>Estimated lot size</Text>
                  <Text style={styles.resultValue}>{calculatedLotSize}</Text>
                </View>
                <View style={styles.resultRow}>
                  <Text style={styles.resultLabel}>Ratio</Text>
                  <Text style={styles.resultRatio}>
                    {(parseFloat(budget) / baseBalance).toFixed(2)}x
                  </Text>
                </View>
              </View>
            )}
          </View>

          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Strategy parameters</Text><Icon name="tune-variant" size={18} color={COLORS.grey}/></View>
          <View style={styles.parameters}>
            <View style={styles.parameterGrid}>
              <View style={styles.parameter}><Icon name="flag-outline" size={18} color={COLORS.green}/><Text style={styles.metricLabel}>Take profit</Text><Text style={styles.parameterValue}>{tp}<Text style={styles.pipsUnit}> pips</Text></Text></View>
              <View style={styles.parameter}><Icon name="shield-outline" size={18} color={COLORS.red}/><Text style={styles.metricLabel}>Stop loss</Text><Text style={styles.parameterValue}>{sl}<Text style={styles.pipsUnit}> pips</Text></Text></View>
            </View>
            <Text style={styles.parameterFoot}>Base balance {formatAmount(baseBalance)} · Lot size {baseLotSize}</Text>
          </View>

          {/* Error Message */}
          {bot.error_message ? (
            <View style={styles.errorCard}>
              <Icon name="alert-circle-outline" size={20} color={COLORS.red} />
              <Text style={styles.errorText}>{bot.error_message}</Text>
            </View>
          ) : null}

          {/* Trade History Button */}
          <TouchableOpacity style={styles.tradeHistoryBtn} onPress={() => navigation.navigate('BotTrades')}>
            <Icon name="history" size={20} color={COLORS.gold} />
            <Text style={styles.tradeHistoryText}>View Trade History</Text>
            <Icon name="chevron-right" size={20} color={COLORS.grey} />
          </TouchableOpacity>

          <View style={styles.freeAccessCard}>
            <View style={styles.freeAccessTitleRow}>
              <Icon name="gift-outline" size={21} color={COLORS.gold} />
              <Text style={styles.freeAccessTitle}>FREE FOR VERIFIED KTS CLIENTS</Text>
            </View>
            <Text style={styles.freeAccessText}>
              Join Exness through your assigned KTS link, submit your Demo or Real account, and download the bot after Super Admin approval.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.freeBotBtn}
            onPress={bot.bot_file_access?.has_access ? handleDownloadBotFile : handleDemoRequest}
          >
            <Icon
              name={bot.bot_file_access?.has_access ? 'download' : (bot.bot_file_access?.status === 'pending' ? 'clock-outline' : 'shield-account-outline')}
              size={21}
              color="#0B0E11"
            />
            <Text style={styles.freeBotBtnText}>
              {bot.bot_file_access?.has_access
                ? 'Download Bot File Now'
                : bot.bot_file_access?.status === 'pending'
                  ? 'Account Approval Pending'
                  : bot.bot_file_access?.status === 'rejected'
                    ? 'Resubmit Exness Account'
                    : 'Submit Exness Account for Free Bot'}
            </Text>
          </TouchableOpacity>

          {downloadReceipt && (
            <TouchableOpacity style={styles.shareBotBtn} onPress={handleShareBotFile}>
              <Icon name="share-variant-outline" size={20} color={COLORS.gold} />
              <Text style={styles.shareBotBtnText}>Share Bot File by Email</Text>
            </TouchableOpacity>
          )}

          <RiskDisclaimer compact style={{ marginTop: 16 }} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingBottom: 16, borderBottomWidth: 1,
    borderBottomColor: '#1E2329', backgroundColor: '#12161A',
  },
  headerTitle: { fontSize: 22, color: COLORS.white, fontWeight: '800' },
  headerSub: { fontSize: 13, color: COLORS.grey, marginTop: 2, fontWeight: '500' },
  refreshBtn: { padding: 10, backgroundColor: 'rgba(255,215,0,0.1)', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,215,0,0.2)' },

  content: { padding: 16, paddingBottom: 100 },
  loadingContainer: { padding: 16 },

  // Bot Card
  botCard: {
    backgroundColor: '#12161A', borderRadius: 16, padding: 16, marginBottom: 16,
    borderWidth: 1, borderColor: '#1E2329',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  botIconWrapper: {
    width: 56, height: 56, borderRadius: 16, backgroundColor: 'rgba(255,215,0,0.1)',
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
    borderWidth: 1, borderColor: 'rgba(255,215,0,0.2)',
  },
  botInfo: { flex: 1 },
  botName: { fontSize: 18, color: COLORS.white, fontWeight: '700' },
  botDesc: { fontSize: 12, color: COLORS.grey, marginTop: 4, fontWeight: '500' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, gap: 6 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  modeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: '#1E2329' },
  modeLabel: { fontSize: 13, color: COLORS.grey },
  modeValue: { fontSize: 13, color: COLORS.gold, fontWeight: '700' },

  // Estimation Card
  estCard: {
    backgroundColor: '#12161A', borderRadius: 16, padding: 16, marginBottom: 16,
    borderWidth: 1, borderColor: '#1E2329',
  },
  estTitle: { fontSize: 16, color: COLORS.white, fontWeight: '700', marginBottom: 12 },
  estRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#1E2329' },
  estLabel: { fontSize: 14, color: COLORS.grey },
  estValue: { fontSize: 14, color: COLORS.gold, fontWeight: '600' },

  // Budget Card
  budgetCard: {
    backgroundColor: '#12161A', borderRadius: 16, padding: 16, marginBottom: 16,
    borderWidth: 1, borderColor: 'rgba(255,215,0,0.3)',
  },
  budgetTitle: { fontSize: 16, color: COLORS.white, fontWeight: '700' },
  budgetSubtitle: { fontSize: 12, color: COLORS.grey, marginTop: 4, marginBottom: 12 },
  inputRow: { flexDirection: 'row', gap: 8 },
  inputWrapper: {
    flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A2026',
    borderRadius: 12, borderWidth: 1, borderColor: '#2A2A2A', paddingHorizontal: 14,
  },
  input: { flex: 1, height: 48, color: COLORS.white, fontSize: 18, fontWeight: '700' },
  inputSuffix: { fontSize: 14, color: COLORS.grey, fontWeight: '600' },

  resultBox: {
    marginTop: 12, backgroundColor: 'rgba(255,215,0,0.05)', borderRadius: 12,
    padding: 12, borderWidth: 1, borderColor: 'rgba(255,215,0,0.15)',
  },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  resultLabel: { fontSize: 14, color: COLORS.grey },
  resultValue: { fontSize: 18, color: COLORS.gold, fontWeight: '800' },
  resultRatio: { fontSize: 14, color: COLORS.gold, fontWeight: '600' },

  // Stats Card
  card: {
    backgroundColor: '#12161A', borderRadius: 16, padding: 16, marginBottom: 16,
    borderWidth: 1, borderColor: '#1E2329',
  },
  cardTitle: { fontSize: 16, color: COLORS.white, fontWeight: '700', marginBottom: 16 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  statBox: { width: '50%', paddingVertical: 8, paddingHorizontal: 4 },
  statLabel: { fontSize: 11, color: COLORS.grey, marginBottom: 4, fontWeight: '500' },
  statValue: { fontSize: 15, color: COLORS.white, fontWeight: '700' },

  autoTradeBadge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12 },
  autoTradeText: { fontSize: 12, fontWeight: '700' },

  // Error
  errorCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,68,68,0.1)',
    borderRadius: 12, padding: 12, marginBottom: 16, gap: 8, borderWidth: 1,
    borderColor: 'rgba(255,68,68,0.2)',
  },
  errorText: { flex: 1, fontSize: 13, color: COLORS.red, lineHeight: 18 },

  // Trade History
  tradeHistoryBtn: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#12161A',
    borderRadius: 12, padding: 16, marginBottom: 16, gap: 12,
    borderWidth: 1, borderColor: '#1E2329',
  },
  tradeHistoryText: { flex: 1, fontSize: 15, color: COLORS.white, fontWeight: '600' },

  freeAccessCard: {
    backgroundColor: 'rgba(255,215,0,0.06)', borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.28)', borderRadius: 14,
    padding: 14, marginTop: 16, marginBottom: 12,
  },
  freeAccessTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 7 },
  freeAccessTitle: { flex: 1, fontSize: 12, color: COLORS.gold, fontWeight: '900', letterSpacing: 0.5 },
  freeAccessText: { fontSize: 12, color: '#B4BDC8', lineHeight: 18 },
  freeBotBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.gold, borderRadius: 12, paddingVertical: 16,
    marginBottom: 12, gap: 10, elevation: 4,
    shadowColor: COLORS.gold, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3, shadowRadius: 4,
  },
  freeBotBtnText: { fontSize: 15, color: '#0B0E11', fontWeight: '900', letterSpacing: 0.2 },
  shareBotBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#12161A', borderRadius: 12, paddingVertical: 14,
    marginBottom: 12, gap: 9, borderWidth: 1, borderColor: 'rgba(255,215,0,0.4)',
  },
  shareBotBtnText: { fontSize: 14, color: COLORS.gold, fontWeight: '800' },

  // Empty
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 20 },
  emptyIconBg: { width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,215,0,0.1)', alignItems: 'center', justifyContent: 'center', marginBottom: 24, borderWidth: 1, borderColor: 'rgba(255,215,0,0.2)' },
  emptyTitle: { fontSize: 24, color: COLORS.white, fontWeight: '800', marginBottom: 12 },
  emptyDesc: { fontSize: 14, color: COLORS.grey, textAlign: 'center', lineHeight: 22, paddingHorizontal: 10 },
});

const styles = StyleSheet.create({
  ...baseStyles,
  container: {
    flex: 1,
    backgroundColor: '#0B0D10'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 18,
    backgroundColor: '#0B0D10'
  },
  pageEyebrow: {
    color: COLORS.gold,
    fontSize: 9,
    fontWeight: '500',
    letterSpacing: 1.2,
    marginBottom: 6
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: '600',
    letterSpacing: -0.5
  },
  headerSub: {
    color: COLORS.grey,
    fontSize: 10,
    marginTop: 7
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#1C2227',
    alignItems: 'center',
    justifyContent: 'center'
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 6
  },
  botCard: {
    backgroundColor: '#171B1E',
    borderWidth: 1,
    borderColor: '#38372E',
    borderRadius: 18,
    padding: 16,
    marginBottom: 10
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10
  },
  botIconWrapper: {
    width: 42,
    height: 46,
    backgroundColor: '#302B1F',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  botInfo: {
    flex: 1
  },
  botName: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '600'
  },
  botDesc: {
    color: COLORS.grey,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 5
  },
  statusDot: {
    width: 4,
    height: 4,
    borderRadius: 2
  },
  statusText: {
    fontSize: 8,
    fontWeight: '600'
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#2A3035',
    paddingTop: 12
  },
  modeLabel: {
    color: COLORS.grey,
    fontSize: 10
  },
  modeValue: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: '500'
  },
  tradeHistoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#15191D',
    padding: 13,
    borderRadius: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#282F35'
  },
  tradeHistoryText: {
    flex: 1,
    color: '#D5DCE2',
    fontSize: 12,
    fontWeight: '500'
  },
  card: {
    marginTop: 2,
    marginBottom: 22
  },
  cardTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8
  },
  statBox: {
    width: '48.8%',
    backgroundColor: '#151B20',
    borderWidth: 1,
    borderColor: '#283038',
    borderRadius: 12,
    padding: 13,
    minHeight: 75,
    justifyContent: 'space-between'
  },
  statLabel: {
    color: COLORS.grey,
    fontSize: 10,
    marginBottom: 9
  },
  statValue: {
    color: COLORS.white,
    fontSize: 23,
    fontWeight: '500',
    letterSpacing: -0.5
  },
  autoTradeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5
  },
  autoTradeText: {
    fontSize: 11,
    fontWeight: '600'
  },
  calculatorHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  budgetTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600'
  },
  budgetSubtitle: {
    color: COLORS.grey,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 7,
    marginBottom: 15
  },
  inputSuffix: {
    color: COLORS.grey,
    fontSize: 11,
    fontWeight: '500'
  },
  resultLabel: {
    color: COLORS.grey,
    fontSize: 11
  },
  resultRatio: {
    color: '#D7DEE4',
    fontSize: 13
  },
  estCard: {
    padding: 15,
    borderRadius: 12,
    backgroundColor: '#15191D',
    marginBottom: 18
  },
  estTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 11
  },
  estRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#282F35',
    gap: 10
  },
  estLabel: {
    color: COLORS.grey,
    fontSize: 11,
    flexShrink: 1
  },
  estValue: {
    color: '#D9E0E5',
    fontSize: 12,
    fontWeight: '500'
  },
  freeAccessCard: {
    backgroundColor: '#211F19',
    padding: 14,
    borderRadius: 12,
    marginBottom: 12
  },
  freeAccessTitle: {
    flex: 1,
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '600'
  },
  freeBotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.gold,
    borderRadius: 11,
    paddingVertical: 14,
    marginBottom: 12,
    gap: 9
  },
  freeBotBtnText: {
    color: '#0B0D10',
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1
  },
  hero: {
    backgroundColor: '#171C20',
    borderRadius: 22,
    padding: 20,
    marginBottom: 26,
    borderWidth: 1,
    borderColor: '#36352D'
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22
  },
  heroTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7
  },
  heroTagText: {
    fontSize: 9,
    color: '#CDB474',
    letterSpacing: 1.2,
    fontWeight: '600'
  },
  heroStatus: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center'
  },
  heroStatusText: {
    fontSize: 9,
    fontWeight: '600'
  },
  heroName: {
    fontSize: 26,
    lineHeight: 33,
    letterSpacing: -0.7,
    color: '#F0F2F4',
    fontWeight: '600'
  },
  heroDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: '#8F9BA5',
    marginTop: 7
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 20
  },
  metaItem: {
    flex: 1
  },
  metaLabel: {
    color: '#818D97',
    fontSize: 10,
    marginBottom: 6
  },
  metaValue: {
    color: '#DAC081',
    fontSize: 13,
    fontWeight: '500'
  },
  metaDivider: {
    height: 30,
    width: 1,
    backgroundColor: '#30363B',
    marginHorizontal: 20
  },
  heroAction: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#D5B566',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 12
  },
  heroActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111417'
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E9EDF0'
  },
  sectionCaption: {
    fontSize: 8,
    letterSpacing: 1,
    color: '#75818B'
  },
  performancePanel: {
    backgroundColor: '#14191D',
    borderRadius: 18,
    padding: 18,
    marginBottom: 24
  },
  performanceMain: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 18
  },
  performanceColumn: {
    flex: 1
  },
  performanceDivider: {
    width: 1,
    height: 48,
    backgroundColor: '#2B333A',
    marginHorizontal: 22
  },
  metricLabel: {
    fontSize: 11,
    color: '#89959F',
    marginTop: 5,
    marginBottom: 8
  },
  winValue: {
    fontSize: 31,
    fontWeight: '500',
    letterSpacing: -1,
    color: '#D8BC7D'
  },
  tradeValue: {
    fontSize: 31,
    fontWeight: '500',
    color: '#E9EDF0',
    letterSpacing: -1
  },
  limitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#262E35',
    paddingTop: 13
  },
  limitText: {
    fontSize: 11,
    color: '#83909B',
    flex: 1
  },
  limitValue: {
    fontSize: 11,
    color: '#D2D9DF'
  },
  budgetCard: {
    backgroundColor: '#14191D',
    borderRadius: 18,
    borderWidth: 0,
    padding: 18,
    marginBottom: 24
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D1115',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#303942',
    paddingHorizontal: 15
  },
  input: {
    flex: 1,
    height: 62,
    fontSize: 30,
    fontWeight: '400',
    color: '#EFF2F4'
  },
  budgetPresets: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12
  },
  preset: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#20262C'
  },
  presetSelected: {
    backgroundColor: '#302C20'
  },
  presetText: {
    fontSize: 10,
    color: '#98A4AE'
  },
  resultBox: {
    marginTop: 18,
    padding: 0,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#293139',
    backgroundColor: 'transparent',
    borderWidth: 0
  },
  resultValue: {
    fontSize: 24,
    color: '#D8BC7D',
    fontWeight: '500'
  },
  parameters: {
    backgroundColor: '#14191D',
    borderRadius: 18,
    padding: 18,
    marginBottom: 18
  },
  parameterGrid: {
    flexDirection: 'row',
    gap: 12
  },
  parameter: {
    flex: 1
  },
  parameterValue: {
    fontSize: 24,
    color: '#E4E9ED',
    fontWeight: '500'
  },
  pipsUnit: {
    fontSize: 11,
    color: '#84929D',
    fontWeight: '400'
  },
  parameterFoot: {
    borderTopWidth: 1,
    borderTopColor: '#293139',
    paddingTop: 13,
    marginTop: 17,
    fontSize: 10,
    lineHeight: 17,
    color: '#85939D'
  }
});
