import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { botCatalogApi } from '../../api/botCatalog';

const C = { bg: '#0B0D10', card: '#15191D', line: '#282E34', text: '#F4F5F6', muted: '#8B969F', gold: '#D8B459', green: '#36B889' };

export const BotCatalogScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [bots, setBots] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [botResponse, categoryResponse] = await Promise.all([
        botCatalogApi.getBots(),
        botCatalogApi.getCategories(),
      ]);
      setBots(botResponse.data?.data || []);
      setCategories(categoryResponse.data?.data || []);
    } catch (requestError) {
      setError(requestError.message || 'Trading bots could not be loaded.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const visibleBots = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return bots.filter(bot => {
      const categoryMatches = category === 'all' || bot.category?.slug === category;
      const searchMatches = !needle || [bot.name, bot.market_symbol, bot.description, bot.category?.name]
        .some(value => String(value || '').toLowerCase().includes(needle));
      return categoryMatches && searchMatches;
    });
  }, [bots, category, query]);

  return <View style={s.container}>
    <ScrollView
      contentContainerStyle={[s.content, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 120 }]}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={C.gold} onRefresh={() => { setRefreshing(true); load(); }} />}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={s.eyebrow}>KTS MARKETS · AUTOMATION</Text>
      <Text style={s.title}>Available Trading Bots</Text>
      <Text style={s.subtitle}>Choose a market category, open a bot, then download its exact file. A copy will also be sent to your email.</Text>

      <View style={s.search}><Icon name="magnify" size={20} color={C.muted} /><TextInput accessibilityLabel="Search trading bots" value={query} onChangeText={setQuery} placeholder="Search bot or market" placeholderTextColor={C.muted} style={s.searchInput} /></View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {[{ name: 'All Bots', slug: 'all', icon: 'view-grid-outline' }, ...categories].map(item => <TouchableOpacity key={item.slug} onPress={() => setCategory(item.slug)} style={[s.chip, category === item.slug && s.chipActive]}>
          <Icon name={item.icon || 'robot-outline'} size={16} color={category === item.slug ? C.bg : C.gold} />
          <Text style={[s.chipText, category === item.slug && s.chipTextActive]}>{item.name}</Text>
        </TouchableOpacity>)}
      </ScrollView>

      {loading ? <ActivityIndicator color={C.gold} size="large" style={s.loader} /> : null}
      {error ? <View style={s.state}><Icon name="cloud-alert-outline" size={34} color={C.gold} /><Text style={s.stateTitle}>Unable to load bots</Text><Text style={s.subtitle}>{error}</Text><TouchableOpacity style={s.retry} onPress={() => { setLoading(true); load(); }}><Text style={s.retryText}>Try Again</Text></TouchableOpacity></View> : null}
      {!loading && !error && !visibleBots.length ? <View style={s.state}><Icon name="robot-off-outline" size={36} color={C.gold} /><Text style={s.stateTitle}>No bots found</Text><Text style={s.subtitle}>Try another category or search.</Text></View> : null}

      {visibleBots.map(bot => <TouchableOpacity key={bot.id} activeOpacity={0.82} style={s.card} onPress={() => navigation.navigate('BotDetail', { botId: bot.id })}>
        <View style={s.cardTop}><View style={s.iconBox}><Icon name={bot.category?.icon || 'robot-outline'} size={27} color={C.gold} /></View><View style={s.grow}><Text style={s.botName}>{bot.name}</Text><Text style={s.category}>{bot.category?.name || 'Trading Bot'}</Text></View><Icon name="chevron-right" size={25} color={C.muted} /></View>
        <Text style={s.description} numberOfLines={2}>{bot.description || 'Automated MetaTrader strategy.'}</Text>
        <View style={s.meta}><View style={s.symbol}><Text style={s.symbolText}>{bot.market_symbol || 'MARKET'}</Text></View><View style={s.fileState}><View style={[s.dot, { backgroundColor: bot.bot_file?.available ? C.green : C.muted }]} /><Text style={s.fileText}>{bot.bot_file?.available ? 'FILE READY' : 'COMING SOON'}</Text></View></View>
      </TouchableOpacity>)}
    </ScrollView>
  </View>;
};

const s = StyleSheet.create({
  container:{flex:1,backgroundColor:C.bg},content:{paddingHorizontal:18},eyebrow:{color:C.gold,fontSize:10,fontWeight:'800',letterSpacing:1.5,marginBottom:8},title:{color:C.text,fontSize:28,fontWeight:'900'},subtitle:{color:C.muted,fontSize:13,lineHeight:20,marginTop:7},search:{height:52,borderRadius:16,borderWidth:1,borderColor:C.line,backgroundColor:C.card,flexDirection:'row',alignItems:'center',paddingHorizontal:15,marginTop:22},searchInput:{flex:1,color:C.text,fontSize:15,marginLeft:10},chips:{gap:9,paddingVertical:18,paddingRight:20},chip:{height:38,borderRadius:19,borderWidth:1,borderColor:'#4B4128',paddingHorizontal:13,flexDirection:'row',alignItems:'center',gap:7},chipActive:{backgroundColor:C.gold,borderColor:C.gold},chipText:{color:C.gold,fontSize:12,fontWeight:'700'},chipTextActive:{color:C.bg},loader:{marginTop:48},card:{backgroundColor:C.card,borderRadius:20,borderWidth:1,borderColor:C.line,padding:17,marginBottom:13},cardTop:{flexDirection:'row',alignItems:'center'},iconBox:{width:50,height:50,borderRadius:15,backgroundColor:'#29261D',alignItems:'center',justifyContent:'center',marginRight:12},grow:{flex:1},botName:{color:C.text,fontSize:17,fontWeight:'800'},category:{color:C.gold,fontSize:11,fontWeight:'700',marginTop:4},description:{color:C.muted,fontSize:13,lineHeight:19,marginTop:14},meta:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderTopWidth:1,borderTopColor:C.line,marginTop:15,paddingTop:13},symbol:{backgroundColor:'#20252A',borderRadius:8,paddingHorizontal:10,paddingVertical:6},symbolText:{color:C.text,fontSize:11,fontWeight:'800'},fileState:{flexDirection:'row',alignItems:'center',gap:6},dot:{width:7,height:7,borderRadius:4},fileText:{color:C.muted,fontSize:10,fontWeight:'800'},state:{alignItems:'center',padding:28,borderRadius:20,backgroundColor:C.card,marginTop:24},stateTitle:{color:C.text,fontSize:17,fontWeight:'800',marginTop:10},retry:{backgroundColor:C.gold,borderRadius:12,paddingHorizontal:22,paddingVertical:11,marginTop:17},retryText:{color:C.bg,fontWeight:'800'},
});
