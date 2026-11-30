import React, { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { hapticsService } from '../../../services/haptics';
import { CloseIcon } from '../common/SvgIcons';
import { useThemeColors } from '../../theme/ThemeContext';

export interface HeroModalProps {
  visible: boolean;
  onClose: () => void;
  heroColor?: string;
  tagText?: string;
  icon?: React.ReactNode;
  title: string;
  description?: string;
  children?: React.ReactNode;
  primaryButton?: {
    text: string;
    onPress: () => void;
    icon?: React.ReactNode;
    isDestructive?: boolean;
    variant?: 'primary' | 'danger';
  };
  secondaryButton?: {
    text: string;
    onPress?: () => void;
  };
}

export function HeroModal({
  visible,
  onClose,
  heroColor = '#FFB800',
  tagText,
  icon,
  title,
  description,
  children,
  primaryButton,
  secondaryButton,
}: HeroModalProps) {
  const colors = useThemeColors();
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.88));
  const [slideAnim] = useState(new Animated.Value(24));
  const [glowPulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    let pulseLoop: Animated.CompositeAnimation | null = null;

    if (visible) {
      hapticsService.light();
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.88);
      slideAnim.setValue(24);

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 8,
          tension: 70,
          useNativeDriver: true,
        }),
      ]).start();

      glowPulseAnim.setValue(1);
      pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(glowPulseAnim, {
            toValue: 1.15,
            duration: 2200,
            useNativeDriver: true,
          }),
          Animated.timing(glowPulseAnim, {
            toValue: 1.0,
            duration: 2200,
            useNativeDriver: true,
          }),
        ]),
      );
      pulseLoop.start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.88);
      slideAnim.setValue(24);
    }

    return () => {
      if (pulseLoop) pulseLoop.stop();
    };
  }, [visible, fadeAnim, scaleAnim, slideAnim, glowPulseAnim]);

  if (!visible) return null;

  const handleClose = () => {
    hapticsService.light();
    onClose();
  };

  const handlePrimaryPress = () => {
    hapticsService.light();
    if (primaryButton?.onPress) {
      primaryButton.onPress();
    }
  };

  const handleSecondaryPress = () => {
    hapticsService.light();
    if (secondaryButton?.onPress) {
      secondaryButton.onPress();
    } else {
      onClose();
    }
  };

  return (
    <Modal
      transparent
      animationType="none"
      visible={visible}
      onRequestClose={handleClose}>
      <Animated.View
        style={[
          styles.backdrop,
          {
            backgroundColor: colors.isDark ? 'rgba(6, 7, 10, 0.82)' : 'rgba(15, 23, 42, 0.45)',
            opacity: fadeAnim,
          },
        ]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />

        {/* Ambient Hero Glow Backdrop Effect */}
        <View style={styles.heroBackdropEffectContainer} pointerEvents="none">
          <Animated.View
            style={[
              styles.heroGlowOuter,
              {
                backgroundColor: heroColor,
                transform: [{ scale: glowPulseAnim }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.heroGlowInner,
              {
                backgroundColor: heroColor,
                transform: [{ scale: glowPulseAnim }],
              },
            ]}
          />
        </View>

        {/* Pop Up Card */}
        <Animated.View
          style={[
            styles.cardContainer,
            {
              backgroundColor: colors.cardBackground,
              borderColor: `${heroColor}35`,
              shadowColor: heroColor,
              transform: [
                { scale: scaleAnim },
                { translateY: slideAnim },
              ],
            },
          ]}>
          {/* Top header row */}
          <View style={styles.topRow}>
            {tagText ? (
              <View
                style={[
                  styles.tagPill,
                  { backgroundColor: `${heroColor}16`, borderColor: `${heroColor}30` },
                ]}>
                <View style={[styles.liveDot, { backgroundColor: heroColor }]} />
                <Text style={[styles.tagPillText, { color: heroColor }]}>
                  {tagText}
                </Text>
              </View>
            ) : (
              <View />
            )}

            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: colors.buttonBackground }]}
              onPress={handleClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityLabel="Close pop up">
              <CloseIcon size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Hero Center Section */}
          <View style={styles.heroSection}>
            {icon && (
              <View
                style={[
                  styles.heroHaloRing,
                  {
                    backgroundColor: `${heroColor}12`,
                    borderColor: `${heroColor}28`,
                  },
                ]}>
                <View
                  style={[
                    styles.heroMidRing,
                    {
                      backgroundColor: `${heroColor}24`,
                    },
                  ]}>
                  <View
                    style={[
                      styles.heroCoreIcon,
                      {
                        backgroundColor: heroColor,
                        shadowColor: heroColor,
                      },
                    ]}>
                    {icon}
                  </View>
                </View>
              </View>
            )}

            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {title}
            </Text>

            {Boolean(description) && (
              <Text style={[styles.description, { color: colors.textSecondary }]}>
                {description}
              </Text>
            )}
          </View>

          {/* Optional custom children (e.g. stars, bullets, input) */}
          {children && <View style={styles.childrenContainer}>{children}</View>}

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            {primaryButton && (
              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  {
                    backgroundColor: (primaryButton.isDestructive || primaryButton.variant === 'danger') ? '#EF4444' : heroColor,
                    shadowColor: (primaryButton.isDestructive || primaryButton.variant === 'danger') ? '#EF4444' : heroColor,
                  },
                ]}
                activeOpacity={0.85}
                onPress={handlePrimaryPress}>
                {primaryButton.icon}
                <Text style={styles.primaryButtonText}>{primaryButton.text}</Text>
              </TouchableOpacity>
            )}

            {secondaryButton && (
              <TouchableOpacity
                style={[
                  styles.secondaryButton,
                  {
                    backgroundColor: colors.buttonBackground,
                    borderColor: colors.borderSubtle,
                  },
                ]}
                activeOpacity={0.8}
                onPress={handleSecondaryPress}>
                <Text style={[styles.secondaryButtonText, { color: colors.textPrimary }]}>
                  {secondaryButton.text}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 7, 10, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  heroBackdropEffectContainer: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroGlowOuter: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: 180,
    opacity: 0.18,
  },
  heroGlowInner: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    opacity: 0.28,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    borderWidth: 1.5,
    padding: 22,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.38,
    shadowRadius: 30,
    elevation: 20,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tagPillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  heroHaloRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  heroMidRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroCoreIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  childrenContainer: {
    marginBottom: 16,
    width: '100%',
  },
  actionsContainer: {
    gap: 10,
  },
  primaryButton: {
    flexDirection: 'row',
    height: 50,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryButton: {
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
