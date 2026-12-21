import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  DeviceEventEmitter,
  Easing,
  Linking,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from '../../theme/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from '../../theme/Icon';
import { COLORS } from '../../theme/darkTheme';
import { triggerHaptic } from '../../utils/haptics';
import { REVIEW_PROMPT_EVENT } from '../../services/reviewPrompt';
import { cancelReviewReminderNotification } from '../../services/reviewReminder';

const REVIEW_STATE_KEY = '@kts_review_prompt_state';
const APP_USAGE_DELAY_MS = 3 * 60 * 1000;
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.ktsmarkets';
const PLAY_STORE_APP_URL = 'market://details?id=com.ktsmarkets';

const readReviewState = async () => {
  try {
    const value = await AsyncStorage.getItem(REVIEW_STATE_KEY);
    return value ? JSON.parse(value) : {};
  } catch (_) {
    return {};
  }
};

const writeReviewState = async (nextState) => {
  try {
    await AsyncStorage.setItem(REVIEW_STATE_KEY, JSON.stringify(nextState));
  } catch (_) {
    // A storage failure should not break the review flow.
  }
};

export const ReviewPrompt = ({ enabled }) => {
  const [visible, setVisible] = useState(false);
  const [rating, setRating] = useState(0);
  const openingRef = useRef(false);
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.86)).current;
  const translateY = useRef(new Animated.Value(28)).current;

  const canShowPrompt = useCallback(async () => {
    if (!enabled) {
      return false;
    }

    const state = await readReviewState();
    if (state.storeOpenedAt) {
      return false;
    }

    if (state.lastDismissedAt && Date.now() - state.lastDismissedAt < DISMISS_COOLDOWN_MS) {
      return false;
    }

    return true;
  }, [enabled]);

  const showPrompt = useCallback(async () => {
    if (visible || openingRef.current) {
      return;
    }

    openingRef.current = true;
    const allowed = await canShowPrompt();
    if (allowed) {
      setRating(0);
      setVisible(true);
    }
    openingRef.current = false;
  }, [canShowPrompt, visible]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const timer = setTimeout(showPrompt, APP_USAGE_DELAY_MS);
    const subscription = DeviceEventEmitter.addListener(REVIEW_PROMPT_EVENT, showPrompt);

    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [enabled, showPrompt]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    opacity.setValue(0);
    scale.setValue(0.86);
    translateY.setValue(28);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        damping: 14,
        stiffness: 170,
        mass: 0.8,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 340,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, scale, translateY, visible]);

  const dismiss = async () => {
    const state = await readReviewState();
    await writeReviewState({ ...state, lastDismissedAt: Date.now() });

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0.94,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => setVisible(false));
  };

  const selectRating = (value) => {
    triggerHaptic('light');
    setRating(value);
  };

  const openPlayStore = async () => {
    if (!rating) {
      return;
    }

    triggerHaptic('medium');
    const state = await readReviewState();
    await writeReviewState({
      ...state,
      selectedRating: rating,
      storeOpenedAt: Date.now(),
    });
    await cancelReviewReminderNotification();
    setVisible(false);

    if (Platform.OS === 'android') {
      try {
        await Linking.openURL(PLAY_STORE_APP_URL);
        return;
      } catch (_) {
        // Fall through to the browser listing when the Play Store app is unavailable.
      }
    }

    Linking.openURL(PLAY_STORE_URL).catch(() => {});
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={dismiss}
    >
      <Animated.View style={[styles.backdrop, { opacity }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} />
        <Animated.View
          style={[
            styles.card,
            {
              opacity,
              transform: [{ scale }, { translateY }],
            },
          ]}
        >
          <View style={styles.glow} />
          <TouchableOpacity
            style={styles.closeButton}
            onPress={dismiss}
            accessibilityRole="button"
            accessibilityLabel="Close rating prompt"
          >
            <Icon name="close" size={21} color="#9AA3AB" />
          </TouchableOpacity>

          <View style={styles.logoBadge}>
            <Image source={require('../../../assets/kts-app-icon.png')} style={styles.appIcon} accessibilityLabel="KTS Markets app icon" />
          </View>
          <Text style={styles.eyebrow}>KTS MARKETS</Text>
          <Text style={styles.title}>Enjoying the experience?</Text>
          <Text style={styles.subtitle}>
            Your honest rating helps us improve KTS Markets for every trader.
          </Text>

          <View style={styles.starsRow} accessibilityRole="radiogroup">
            {[1, 2, 3, 4, 5].map((_, index) => {
              const value = index + 1;
              const selected = value <= rating;
              return (
                <View key={value}>
                  <TouchableOpacity
                    style={styles.starButton}
                    onPress={() => selectRating(value)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: rating === value }}
                    accessibilityLabel={`${value} star${value === 1 ? '' : 's'}`}
                  >
                    <Icon
                      name={selected ? 'star' : 'star-outline'}
                      size={39}
                      color={selected ? COLORS.gold : '#65707A'}
                    />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>

          <Text style={[styles.ratingHint, rating > 0 && styles.ratingHintSelected]}>
            {rating > 0
              ? `${rating} star${rating === 1 ? '' : 's'} selected — finish on Google Play`
              : 'Tap a star to choose your rating'}
          </Text>

          <TouchableOpacity
            style={[styles.rateButton, !rating && styles.rateButtonDisabled]}
            onPress={openPlayStore}
            disabled={!rating}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Icon name="google-play" size={20} color="#0B0D10" />
            <Text style={styles.rateButtonText}>Rate on Google Play</Text>
            <Icon name="arrow-right" size={19} color="#0B0D10" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.laterButton} onPress={dismiss}>
            <Text style={styles.laterButtonText}>Maybe later</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(1, 3, 5, 0.86)',
    paddingHorizontal: 22
  },
  card: {
    width: '100%',
    maxWidth: 390,
    overflow: 'hidden',
    alignItems: 'center',
    backgroundColor: '#15191D',
    borderWidth: 1,
    borderColor: 'rgba(216, 180, 89, 0.35)',
    paddingHorizontal: 22,
    paddingTop: 32,
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 14
    },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 24,
    "borderRadius": 24
  },
  glow: {
    position: 'absolute',
    top: -95,
    width: 230,
    height: 180,
    borderRadius: 115,
    backgroundColor: 'rgba(216, 180, 89, 0.12)'
  },
  closeButton: {
    position: 'absolute',
    top: 15,
    right: 15,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#20262C'
  },
  appIcon: {
    "width": 64,
    "height": 64,
    "borderRadius": 16
  },
  logoBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'rgba(216, 180, 89, 0.18)',
    "width": 64,
    "height": 64,
    "borderRadius": 16,
    "backgroundColor": "#101214",
    "overflow": "hidden",
    "borderWidth": 0
  },
  eyebrow: {
    marginTop: 14,
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2.2
  },
  title: {
    marginTop: 8,
    color: COLORS.white,
    textAlign: 'center',
    "fontSize": 22,
    "lineHeight": 29,
    "fontWeight": "600"
  },
  subtitle: {
    maxWidth: 305,
    marginTop: 9,
    color: '#98A3AD',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center'
  },
  starsRow: {
    "flexDirection": "row",
    "justifyContent": "center",
    "alignItems": "center",
    "marginTop": 22,
    "gap": 3
  },
  starButton: {
    "paddingHorizontal": 3,
    "paddingVertical": 6
  },
  ratingHint: {
    minHeight: 20,
    marginTop: 4,
    color: '#737F89',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center'
  },
  ratingHintSelected: {
    color: '#C9A95A'
  },
  rateButton: {
    width: '100%',
    height: 52,
    marginTop: 19,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: COLORS.gold
  },
  rateButtonDisabled: {
    opacity: 0.38
  },
  rateButtonText: {
    color: '#0B0D10',
    fontSize: 15,
    fontWeight: '800'
  },
  laterButton: {
    marginTop: 7,
    paddingHorizontal: 20,
    paddingVertical: 10
  },
  laterButtonText: {
    color: '#89949D',
    fontSize: 13,
    fontWeight: '600'
  }
});
