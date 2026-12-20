import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, NativeModules, PermissionsAndroid, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { botCatalogApi } from '../../api/botCatalog';

const C = { bg:'#0B0D10',card:'#15191D',line:'#282E34',text:'#F4F5F6',muted:'#8B969F',gold:'#D8B459',green:'#36B889',red:'#E46B71' };

export const BotCatalogDetailScreen = ({ navigation, route }) => {
  const botId = route.params?.botId;
  const [bot, setBot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try { const response = await botCatalogApi.getBot(botId); setBot(response.data?.data || null); }
    catch (requestError) { setError(requestError.message || 'Bot details could not be loaded.'); }
    finally { setLoading(false); }
  }, [botId]);
  useEffect(() => { load(); }, [load]);

  const beginDownload = async () => {
    setDownloading(true);
    try {
      const downloadPackage = await botCatalogApi.getDownloadPackage(bot.id);
      if (!downloadPackage?.url) {throw new Error('Secure bot file could not be prepared.');}
      if (Platform.OS !== 'android') {throw new Error('Direct file download is currently available on Android. The file was still sent to your email.');}
      if (!NativeModules.BotDownload) {throw new Error('Device download service is unavailable. Please update the app.');}
      if (Platform.Version <= 28) {
        const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {throw new Error('Storage permission is required to save the file.');}
      }
      const result = await NativeModules.BotDownload.enqueue(downloadPackage.url, bot.bot_file?.file_name || `${bot.slug || 'KTS_Bot'}.ex5`);
      setReceipt(result);
      Alert.alert('Download & email started', `${bot.name} is downloading to your device and has been sent to ${downloadPackage.email || 'your registered email'}.`);
    } catch (downloadError) { Alert.alert('Download Error', downloadError.message || 'Unable to download this bot.'); }
    finally { setDownloading(false); }
  };

  const confirmDownload = () => {
    if (!bot?.bot_file_access?.has_access) {
      Alert.alert('Account approval required', bot?.bot_file_access?.reason || 'Submit a Demo or Real account request first.', [{text:'Cancel',style:'cancel'},{text:'Open Account Request',onPress:() => navigation.navigate('Demo')}]);
      return;
    }
    Alert.alert('Download selected bot', `${bot.name}\n${bot.category?.name || 'Trading Bot'} · ${bot.market_symbol}\n\nThe exact file will download to this device and automatically be attached to an email sent to your registered address.`, [{text:'Cancel',style:'cancel'},{text:'Download & Email',onPress:beginDownload}]);
  };

  const share = async () => {
    if (!receipt?.downloadId || !NativeModules.BotDownload?.share) {return Alert.alert('Download required', 'Wait for the bot file to finish downloading first.');}
    try { await NativeModules.BotDownload.share(receipt.downloadId); }
    catch (shareError) { Alert.alert('Unable to share', shareError.message || 'Please try again.'); }
  };

  if (loading) {return <View style={s.center}><ActivityIndicator color={C.gold} size="large" /></View>;}
  if (error || !bot) {return <View style={s.center}><Icon name="alert-circle-outline" size={38} color={C.gold} /><Text style={s.errorTitle}>Bot unavailable</Text><Text style={s.muted}>{error}</Text><TouchableOpacity style={s.secondary} onPress={() => { setLoading(true); load(); }}><Text style={s.secondaryText}>Try Again</Text></TouchableOpacity></View>;}

  return <ScrollView style={s.container} contentContainerStyle={s.content}>
    <View style={s.hero}><View style={s.categoryRow}><Icon name={bot.category?.icon || 'robot-outline'} color={C.gold} size={19} /><Text style={s.category}>{bot.category?.name || 'Trading Bot'}</Text></View><Text style={s.title}>{bot.name}</Text><Text style={s.description}>{bot.description || 'Automated MetaTrader strategy.'}</Text><View style={s.symbol}><Text style={s.symbolText}>{bot.market_symbol || 'MARKET'}</Text></View></View>
    <View style={s.card}><View style={s.fileHeader}><View style={s.fileIcon}><Icon name="file-code-outline" size={28} color={C.gold} /></View><View style={s.grow}><Text style={s.cardTitle}>Bot Software File</Text><Text style={s.muted}>{bot.bot_file?.file_name || 'File not uploaded yet'}</Text></View><Icon name={bot.bot_file?.available ? 'check-circle' : 'clock-outline'} size={22} color={bot.bot_file?.available ? C.green : C.muted} /></View>
      {bot.bot_file?.available ? <><View style={s.info}><Icon name="email-fast-outline" size={20} color={C.gold} /><Text style={s.infoText}>Download karte hi isi selected bot ki file automatically aapki registered email par bhi chali jayegi.</Text></View><TouchableOpacity disabled={downloading} style={[s.primary, downloading && s.disabled]} onPress={confirmDownload}>{downloading ? <ActivityIndicator color={C.bg} /> : <><Icon name={bot.bot_file_access?.has_access ? 'download' : 'lock-outline'} size={20} color={C.bg} /><Text style={s.primaryText}>{bot.bot_file_access?.has_access ? 'Download & Email Bot' : 'Unlock Bot Download'}</Text></>}</TouchableOpacity></> : <Text style={s.unavailable}>Admin has not uploaded this bot file yet.</Text>}
      {receipt ? <TouchableOpacity style={s.secondary} onPress={share}><Icon name="share-variant-outline" size={19} color={C.gold} /><Text style={s.secondaryText}>Share Downloaded File</Text></TouchableOpacity> : null}
    </View>
    <View style={s.card}><Text style={s.cardTitle}>Strategy details</Text><View style={s.row}><Text style={s.muted}>Category</Text><Text style={s.value}>{bot.category?.name || 'Other'}</Text></View><View style={s.row}><Text style={s.muted}>Market</Text><Text style={s.value}>{bot.market_symbol}</Text></View><View style={s.row}><Text style={s.muted}>Take profit</Text><Text style={s.value}>{bot.take_profit_pips || 10} pips</Text></View><View style={s.row}><Text style={s.muted}>Stop loss</Text><Text style={s.value}>{bot.stop_loss_pips || 5} pips</Text></View></View>
  </ScrollView>;
};

const s = StyleSheet.create({container:{flex:1,backgroundColor:C.bg},content:{padding:18,paddingBottom:60},center:{flex:1,backgroundColor:C.bg,alignItems:'center',justifyContent:'center',padding:28},hero:{backgroundColor:'#111820',borderWidth:1,borderColor:'#4B4128',borderRadius:22,padding:22,marginBottom:14},categoryRow:{flexDirection:'row',alignItems:'center',gap:8},category:{color:C.gold,fontSize:12,fontWeight:'800'},title:{color:C.text,fontSize:27,fontWeight:'900',marginTop:14},description:{color:C.muted,fontSize:14,lineHeight:21,marginTop:8},symbol:{alignSelf:'flex-start',backgroundColor:'#29261D',paddingHorizontal:11,paddingVertical:7,borderRadius:9,marginTop:16},symbolText:{color:C.gold,fontSize:12,fontWeight:'900'},card:{backgroundColor:C.card,borderRadius:20,borderWidth:1,borderColor:C.line,padding:18,marginBottom:14},fileHeader:{flexDirection:'row',alignItems:'center'},fileIcon:{width:52,height:52,borderRadius:15,backgroundColor:'#29261D',alignItems:'center',justifyContent:'center',marginRight:12},grow:{flex:1},cardTitle:{color:C.text,fontSize:17,fontWeight:'800',marginBottom:4},muted:{color:C.muted,fontSize:13,lineHeight:19,textAlign:'center'},info:{flexDirection:'row',gap:10,backgroundColor:'#252217',borderRadius:13,padding:13,marginTop:17},infoText:{flex:1,color:'#C8B87B',fontSize:12,lineHeight:18},primary:{height:52,borderRadius:14,backgroundColor:C.gold,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,marginTop:15},primaryText:{color:C.bg,fontWeight:'900',fontSize:14},disabled:{opacity:0.6},secondary:{minHeight:46,borderRadius:13,borderWidth:1,borderColor:'#4B4128',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingHorizontal:18,marginTop:13},secondaryText:{color:C.gold,fontWeight:'800'},unavailable:{color:C.muted,textAlign:'center',marginTop:18},row:{flexDirection:'row',justifyContent:'space-between',borderTopWidth:1,borderTopColor:C.line,paddingVertical:13,marginTop:10},value:{color:C.text,fontSize:13,fontWeight:'700'},errorTitle:{color:C.text,fontSize:18,fontWeight:'800',marginTop:12,marginBottom:5},
});
