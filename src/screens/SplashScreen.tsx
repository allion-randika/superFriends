import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as NativeSplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

// One heartbeat cycle is 550ms up + 550ms down + 600ms pause = 1700ms;
// show at least a full pulse before navigating away.
const MIN_DISPLAY_MS = 2200;
const MAX_WAIT_MS = 5000;

function HeartbeatLogo({ onLoadEnd }: { onLoadEnd: () => void }) {
  const beat = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(beat, {
          toValue: 1,
          duration: 550,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(beat, {
          toValue: 0,
          duration: 550,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(600),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [beat]);

  const logoScale = beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });

  return (
    <Animated.Image
      source={require('../../assets/logo.png')}
      style={[styles.logo, { transform: [{ scale: logoScale }] }]}
      resizeMode="contain"
      onLoadEnd={onLoadEnd}
    />
  );
}

const TITLE = 'Ragama Super Friends';
const TYPE_CHAR_DELAY_MS = 45;

function TypewriterTitle() {
  const [visibleCount, setVisibleCount] = useState(0);
  const [typingDone, setTypingDone] = useState(false);
  const cursorOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const interval = setInterval(() => {
      setVisibleCount((prev) => {
        const next = prev + 1;
        if (next >= TITLE.length) {
          clearInterval(interval);
          setTypingDone(true);
        }
        return next;
      });
    }, TYPE_CHAR_DELAY_MS);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
        Animated.timing(cursorOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [cursorOpacity]);

  return (
    <Text style={styles.title}>
      {TITLE.slice(0, visibleCount)}
      {!typingDone && <Animated.Text style={{ opacity: cursorOpacity }}>|</Animated.Text>}
    </Text>
  );
}

export default function SplashScreen({ navigation }: Props) {
  const [imageReady, setImageReady] = useState(false);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  useEffect(() => {
    const minTimer = setTimeout(() => setMinTimeElapsed(true), MIN_DISPLAY_MS);
    const safetyTimer = setTimeout(() => setImageReady(true), MAX_WAIT_MS);
    return () => {
      clearTimeout(minTimer);
      clearTimeout(safetyTimer);
    };
  }, []);

  useEffect(() => {
    if (imageReady) {
      NativeSplashScreen.hideAsync();
    }
  }, [imageReady]);

  useEffect(() => {
    if (imageReady && minTimeElapsed) {
      navigation.replace('ClubMatches');
    }
  }, [imageReady, minTimeElapsed, navigation]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.centerContent}>
        <HeartbeatLogo onLoadEnd={() => setImageReady(true)} />
        <TypewriterTitle />
      </View>
      <Text style={styles.footer}>Developed by Randika Nonis</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  centerContent: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logo: {
    width: 180,
    height: 180,
  },
  title: {
    marginTop: 16,
    fontSize: 22,
    lineHeight: 28,
    includeFontPadding: false,
    fontFamily: 'Inter_700Bold',
    color: colors.ink,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 16,
    fontSize: 12,
    lineHeight: 16,
    includeFontPadding: false,
    fontFamily: 'Inter_400Regular',
    color: colors.inkMuted,
    textAlign: 'center',
  },
});
