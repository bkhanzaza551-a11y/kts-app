import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable, ScrollView, useWindowDimensions } from '../../theme/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../theme/Icon';
import { COLORS } from '../../theme/colors';
import { useCurrency } from '../../context/CurrencyContext';

export const CurrencySwitcher = ({ compact = false }) => {
  const { switchCurrency, getCurrencies, getCurrentCurrency, getCurrentCurrencyCode, rateStatus, ratesUpdatedAt, refreshRates } = useCurrency();
  const [visible, setVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const current = getCurrentCurrency();
  const code = getCurrentCurrencyCode();
  const live = rateStatus === 'live';
  const loading = rateStatus === 'loading';
  const rateStatusText = live
    ? 'Live FX' + (ratesUpdatedAt ? ' · ' + new Date(ratesUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '')
    : rateStatus === 'cached' ? 'Saved FX rates' : rateStatus === 'fallback' ? 'Offline FX rates' : 'Updating FX rates…';
  const close = () => setVisible(false);
  const handleSelect = selected => { switchCurrency(selected); close(); };

  return <>
    {compact ? <TouchableOpacity style={styles.compactBtn} onPress={() => setVisible(true)} accessibilityLabel={'Display currency: ' + code} accessibilityRole="button">
      <Text style={styles.compactSymbol}>{current.symbol}</Text><Text style={styles.compactCode}>{code}</Text><Text style={styles.compactArrow}>▼</Text>
    </TouchableOpacity> : <TouchableOpacity style={styles.card} onPress={() => setVisible(true)} accessibilityRole="button" accessibilityLabel={'Display currency: ' + current.name}>
      <View style={styles.cardIcon}><Icon name="currency-usd" size={23} color="#D8B459" /></View>
      <View style={styles.cardContent}><Text style={styles.cardLabel}>Currency</Text><Text style={styles.cardValue}>{current.symbol} {code} — {current.name}</Text></View><Icon name="chevron-right" size={20} color="#87939D" />
    </TouchableOpacity>}
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Dismiss currency picker" />
        <View style={[styles.sheet, {maxHeight: height * 0.88, paddingBottom: Math.max(insets.bottom, 16) + 8}]}>
          <View style={styles.handle} />
          <View style={styles.headingRow}>
            <View style={styles.headingCopy}><Text style={styles.eyebrow}>DISPLAY PREFERENCES</Text><Text style={styles.sheetTitle}>Your currency</Text></View>
            <TouchableOpacity style={styles.closeBtn} onPress={close} accessibilityLabel="Close currency picker" hitSlop={8}><Icon name="close" size={19} color="#99A6B0" /></TouchableOpacity>
          </View>
          <Text style={styles.sheetSubtitle}>Choose how prices and plans appear in KTS.</Text>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.options} bounces={false}>
            {Object.values(getCurrencies()).map(currency => {
              const selected = code === currency.code;
              return <TouchableOpacity key={currency.code} style={[styles.option, selected && styles.optionActive]} onPress={() => handleSelect(currency.code)} activeOpacity={0.75} accessibilityRole="radio" accessibilityState={{selected}} accessibilityLabel={currency.code + ', ' + currency.name}>
                <View style={[styles.symbolBox, selected && styles.symbolBoxActive]}><Text style={[styles.symbolText, selected && styles.selectedText]}>{currency.symbol}</Text></View>
                <View style={styles.optionCopy}><Text style={styles.optionCode}>{currency.code}</Text><Text style={styles.optionName}>{currency.name}</Text></View>
                {selected ? <View style={styles.selectedState}><Text style={styles.selectedLabel}>Selected</Text><Icon name="check-circle" size={20} color="#D8B459" /></View> : <View style={styles.radio} />}
              </TouchableOpacity>;
            })}
          </ScrollView>
          <View style={styles.fxPanel}>
            <View style={styles.fxCopy}><View style={[styles.dot,{backgroundColor:live ? '#36B889' : '#B79D62'}]} /><View style={styles.fxText}><Text style={styles.fxTitle}>{rateStatusText}</Text><Text style={styles.fxDescription}>{live ? 'Prices use the latest available exchange rates.' : loading ? 'Checking the latest available exchange rates.' : 'Using available rates. Refresh to check for updates.'}</Text></View></View>
            <TouchableOpacity style={styles.refreshBtn} onPress={refreshRates} disabled={loading} accessibilityRole="button" accessibilityLabel="Refresh exchange rates" accessibilityState={{disabled:loading}}><Icon name="refresh" size={19} color={loading ? '#58636D' : '#C9D1D7'} /></TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.doneBtn} onPress={close} accessibilityRole="button"><Text style={styles.doneText}>Done</Text></TouchableOpacity>
        </View>
      </View>
    </Modal>
  </>;
};

const styles = StyleSheet.create({
  compactBtn:{flexDirection:'row',alignItems:'center',backgroundColor:COLORS.darkCard,borderRadius:999,paddingHorizontal:12,paddingVertical:6,borderWidth:1,borderColor:COLORS.darkBorder,gap:4},
  compactSymbol:{color:COLORS.gold,fontWeight:'700',fontSize:14},compactCode:{color:COLORS.white,fontWeight:'600',fontSize:12},compactArrow:{color:COLORS.grey,fontSize:8},
  card:{flexDirection:'row',alignItems:'center',backgroundColor:COLORS.darkCard,borderRadius:16,padding:18,borderWidth:1,borderColor:COLORS.darkBorder,marginBottom:12},cardIcon:{width:44,height:44,borderRadius:12,backgroundColor:'#292820',alignItems:'center',justifyContent:'center',marginRight:14},cardContent:{flex:1},cardLabel:{fontSize:11,color:COLORS.grey},cardValue:{fontSize:14,color:COLORS.white,fontWeight:'500',marginTop:4},
  overlay:{flex:1,backgroundColor:'rgba(3,6,9,0.72)',justifyContent:'flex-end'},sheet:{backgroundColor:'#151A1F',borderTopLeftRadius:28,borderTopRightRadius:28,paddingHorizontal:22,borderWidth:1,borderColor:'#2A333B'},handle:{width:36,height:4,borderRadius:2,backgroundColor:'#3B444D',alignSelf:'center',marginTop:10,marginBottom:24},headingRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},headingCopy:{flex:1},eyebrow:{fontSize:9,fontWeight:'600',letterSpacing:1.4,color:'#BDA56C',marginBottom:7},sheetTitle:{fontSize:25,fontWeight:'600',letterSpacing:-0.5,color:'#F0F2F4'},closeBtn:{width:32,height:32,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:'#232B32'},sheetSubtitle:{fontSize:12,lineHeight:19,color:'#8F9DA8',marginTop:9,marginBottom:23},
  options:{gap:9,paddingBottom:4},option:{flexDirection:'row',alignItems:'center',backgroundColor:'#1C232A',borderWidth:1,borderColor:'#2B343C',borderRadius:14,padding:13,minHeight:72},optionActive:{backgroundColor:'#28271F',borderColor:'#736239'},symbolBox:{width:40,height:40,borderRadius:12,backgroundColor:'#29323B',alignItems:'center',justifyContent:'center',marginRight:13},symbolBoxActive:{backgroundColor:'#3B3320'},symbolText:{fontSize:17,fontWeight:'500',color:'#BFCAD2'},selectedText:{color:'#E0BE68'},optionCopy:{flex:1},optionCode:{fontSize:15,fontWeight:'600',color:'#E7ECF0'},optionName:{fontSize:11,color:'#8E9CA7',marginTop:4},selectedState:{flexDirection:'row',alignItems:'center',gap:8},selectedLabel:{fontSize:10,color:'#CDB57B'},radio:{width:18,height:18,borderRadius:9,borderWidth:1,borderColor:'#56626D'},
  fxPanel:{flexDirection:'row',alignItems:'center',paddingVertical:18,marginTop:12,borderTopWidth:1,borderTopColor:'#2A333B',gap:10},fxCopy:{flex:1,flexDirection:'row',alignItems:'flex-start',gap:8},dot:{width:5,height:5,borderRadius:3,marginTop:5},fxText:{flex:1},fxTitle:{fontSize:10,fontWeight:'500',color:'#B0BFC9'},fxDescription:{fontSize:10,lineHeight:16,color:'#73838F',marginTop:4},refreshBtn:{width:34,height:34,borderRadius:10,backgroundColor:'#20282F',alignItems:'center',justifyContent:'center'},doneBtn:{backgroundColor:'#D0B168',borderRadius:12,paddingVertical:14,alignItems:'center',marginTop:2},doneText:{fontSize:13,color:'#11161A',fontWeight:'600'},
});
