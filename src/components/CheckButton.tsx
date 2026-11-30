import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

interface CheckButtonProps {
  done: boolean;
  color: string;
  label: string;
  onPress: () => void;
}

export function CheckButton({ done, color, label, onPress }: CheckButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    // eslint-disable-next-line react-hooks/immutability
    scale.value = withSequence(
      withTiming(1.15, { duration: 100 }),
      withTiming(1, { duration: 100 }),
    );
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ checked: done }}
      hitSlop={8}>
      <Animated.View
        style={[
          styles.container,
          {
            backgroundColor: done ? color : 'transparent',
            borderWidth: done ? 0 : 2,
            borderColor: '#7A7E89',
          },
          animatedStyle,
        ]}>
        {done && (
          <Svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#0E0F12"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round">
            <Path d="M5 12.5l4.5 4.5L19 7.5" />
          </Svg>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
