import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from '../../theme/native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from '../../theme/Icon';
import { storage } from '../../utils/storage';

export const TOUR_STEPS = [
  { id: 'signals-header', tab: 'Markets', screen: 'SignalList', title: 'Explore market signals', icon: 'chart-line', text: 'Yahan published setups milte hain. Signal khol kar entry, take profit, stop loss aur result dekhein.' },
  { id: 'bots-header', tab: 'Bots', screen: 'BotList', title: 'Your trading bot', icon: 'robot-outline', text: 'Bot ka status, reported performance aur position-size calculator yahan hain. File access ke liye account approval check karein.' },
  { id: 'ai-composer', tab: 'AI', screen: 'AiChat', title: 'Ask KTS Assistant', icon: 'message-text-outline', text: 'Is field mein market concepts, bot setup ya risk management ka sawal likhein. AI responses educational guidance hain.' },
  { id: 'chat-search', tab: 'Chat', screen: 'ChatRooms', title: 'Find your community', icon: 'forum-outline', text: 'Yahan room search karein. Kisi room ko khol kar discussion aur members ke messages dekhein.' },
  { id: 'academy-search', tab: 'More', screen: 'Education', title: 'Learn at your pace', icon: 'school-outline', text: 'Course ya topic search karein, phir course detail se video lessons aur notes kholein.' },
];
const TourContext = createContext(null);
export const useGuidedTour = () => useContext(TourContext) || { isActive: false, completedRuns: 0 };

export const TourTarget = ({ id, children, ...props }) => {
  const context = useContext(TourContext);
  const ref = useRef(null);
  useFocusEffect(useCallback(() => {
    if (!context) return undefined;
    return context.register(id, ref);
  }, [context, id]));
  return <View {...props} ref={ref} collapsable={false}>{children}</View>;
};

export const TourProvider = ({ navigate, children }) => {
  const targets = useRef(new Map());
  const [step, setStep] = useState(null);
  const [rect, setRect] = useState(null);
  const [completedRuns, setCompletedRuns] = useState(0);
  const [cardHeight, setCardHeight] = useState(240);
  const { width, height } = useWindowDimensions();
  const register = useCallback((id, ref) => {
    targets.current.set(id, ref);
    return () => { if (targets.current.get(id) === ref) targets.current.delete(id); };
  }, []);
  const start = useCallback(() => { setRect(null); setStep(0); }, []);
  const context = React.useMemo(() => ({ register, start, isActive: step != null, completedRuns }), [register, start, step, completedRuns]);
  const finish = useCallback(() => {
    setStep(null); setRect(null);
    setCompletedRuns(n => n + 1);
    storage.setTourCompleted().catch(() => {});
  }, []);
  const current = step == null ? null : TOUR_STEPS[step];
  useEffect(() => {
    if (!current) return undefined;
    let active = true;
    setRect(null);
    navigate(current.tab, { screen: current.screen });
    const measure = () => targets.current.get(current.id)?.current?.measureInWindow((x, y, w, h) => {
      if (!active || w <= 0 || h <= 0) return;
      const next = { x: Math.max(8, x - 6), y: Math.max(8, y - 6), w: Math.min(width - 16, w + 12), h: h + 12 };
      setRect(old => old && Object.keys(next).every(k => Math.abs(old[k] - next[k]) < 1) ? old : next);
    });
    const timer = setInterval(measure, 200);
    measure();
    return () => { active = false; clearInterval(timer); };
  }, [current, navigate, width, height]);
  const below = rect && rect.y + rect.h + cardHeight + 28 < height;
  const top = rect ? Math.max(12, Math.min(height - cardHeight - 16, below ? rect.y + rect.h + 14 : rect.y - cardHeight - 14)) : Math.max(12, height - cardHeight - 24);
  const bottom = rect ? Math.min(height, rect.y + rect.h) : 0;
  return <TourContext.Provider value={context}>
    {children}
    <Modal visible={step != null} transparent animationType="fade" onRequestClose={finish}>
      <View style={styles.overlay}>
        {rect ? <>
          <View style={[styles.scrim, {top:0,left:0,right:0,height:rect.y}]} />
          <View style={[styles.scrim, {top:rect.y,left:0,width:rect.x,height:rect.h}]} />
          <View style={[styles.scrim, {top:rect.y,left:rect.x+rect.w,right:0,height:rect.h}]} />
          <View style={[styles.scrim, {top:bottom,left:0,right:0,bottom:0}]} />
          <View testID="tour-highlight" style={[styles.focus, {left:rect.x,top:rect.y,width:rect.w,height:rect.h}]} />
        </> : <View style={[styles.scrim,StyleSheet.absoluteFill]} />}
        {current && <View onLayout={e => setCardHeight(e.nativeEvent.layout.height)} style={[styles.card,{top,left:16,width:width-32}]}>
          <View style={styles.topline}><Text style={styles.eyebrow}>KTS QUICK TOUR · {step+1} / {TOUR_STEPS.length}</Text><TouchableOpacity onPress={finish} accessibilityLabel="Skip guided tour" hitSlop={10}><Icon name="close" size={20} color="#92A0AB" /></TouchableOpacity></View>
          <View style={styles.heading}><View style={styles.icon}><Icon name={current.icon} size={21} color="#D8B459" /></View><Text style={styles.title}>{current.title}</Text></View>
          <Text style={styles.description}>{rect ? current.text : 'Opening this feature…'}</Text>
          <View style={styles.progress}>{TOUR_STEPS.map((item,i)=><View key={item.id} style={[styles.segment,i<=step && styles.activeSegment]} />)}</View>
          <View style={styles.footer}><TouchableOpacity accessibilityLabel="Previous tour step" onPress={()=>{setRect(null);setStep(n=>Math.max(0,n-1));}} disabled={step===0} style={styles.back}><Text style={[styles.backText,step===0 && {opacity:0.3}]}>Back</Text></TouchableOpacity><TouchableOpacity onPress={step===TOUR_STEPS.length-1 ? finish : ()=>{setRect(null);setStep(n=>n+1);}} style={styles.next} accessibilityLabel={step===TOUR_STEPS.length-1 ? 'Finish guided tour' : 'Next tour step'}><Text style={styles.nextText}>{step===TOUR_STEPS.length-1 ? 'Finish tour' : 'Next'}</Text><Icon name="arrow-right" size={17} color="#111417" /></TouchableOpacity></View>
        </View>}
      </View>
    </Modal>
  </TourContext.Provider>;
};

// Existing launch buttons hand off to the global tour so changing tabs cannot close it.
export const InteractiveTourGuide = ({visible,onClose}) => {
  const context = useContext(TourContext);
  const launched = useRef(false);
  useEffect(()=>{
    if (!visible) { launched.current=false; return; }
    if (context && !launched.current) { launched.current=true; context.start(); onClose(); }
  },[visible,context,onClose]);
  return null;
};
const styles=StyleSheet.create({
 overlay:{flex:1},scrim:{position:'absolute',backgroundColor:'rgba(3,6,9,0.78)'},focus:{position:'absolute',borderWidth:2,borderColor:'#D8B459',borderRadius:16},card:{position:'absolute',backgroundColor:'#171D22',borderWidth:1,borderColor:'#354049',borderRadius:20,padding:20},topline:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:18},eyebrow:{fontSize:9,letterSpacing:1.1,fontWeight:'600',color:'#C9B47A'},heading:{flexDirection:'row',alignItems:'center',gap:11},icon:{width:38,height:38,borderRadius:12,backgroundColor:'#2B291F',alignItems:'center',justifyContent:'center'},title:{flex:1,fontSize:19,lineHeight:25,color:'#EDF1F4',fontWeight:'600'},description:{fontSize:13,lineHeight:21,color:'#A0ADB7',marginTop:14},progress:{flexDirection:'row',gap:5,marginTop:20,marginBottom:17},segment:{flex:1,height:3,borderRadius:2,backgroundColor:'#303A43'},activeSegment:{backgroundColor:'#D8B459'},footer:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},back:{paddingVertical:12,paddingHorizontal:8},backText:{fontSize:12,color:'#A9B5BE'},next:{flexDirection:'row',alignItems:'center',gap:14,paddingVertical:12,paddingHorizontal:20,borderRadius:11,backgroundColor:'#D8B459'},nextText:{fontSize:13,fontWeight:'600',color:'#111417'}
});
