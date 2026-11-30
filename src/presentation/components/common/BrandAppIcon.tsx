import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';

interface BrandAppIconProps {
  appId: string;
  name?: string;
  size?: number;
  installedIconUri?: string | null;
  fallbackEmoji?: string;
  fallbackColor?: string;
}

export function BrandAppIcon({
  appId,
  name = '',
  size = 40,
  installedIconUri,
  fallbackEmoji,
  fallbackColor = '#6366F1',
}: BrandAppIconProps) {
  // 1. If we have a real icon from the installed app on the device (e.g. Android PackageManager base64), render it!
  if (installedIconUri) {
    return (
      <View
        style={[
          styles.container,
          { width: size, height: size, borderRadius: size * 0.28 },
        ]}>
        <Image
          source={{ uri: installedIconUri }}
          style={{ width: size, height: size, borderRadius: size * 0.28 }}
          resizeMode="cover"
        />
      </View>
    );
  }

  const normalizedId = appId.toLowerCase().trim();

  // 2. Official SVG Brand Icons
  switch (normalizedId) {
    case 'instagram':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="igGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#FFDC80" />
              <Stop offset="25%" stopColor="#F77737" />
              <Stop offset="50%" stopColor="#F56040" />
              <Stop offset="75%" stopColor="#FD1D1D" />
              <Stop offset="100%" stopColor="#C13584" />
            </LinearGradient>
          </Defs>
          <Rect width="100" height="100" rx="26" fill="url(#igGrad)" />
          <Rect
            x="20"
            y="20"
            width="60"
            height="60"
            rx="18"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="7"
          />
          <Circle
            cx="50"
            cy="50"
            r="15"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="7"
          />
          <Circle cx="67" cy="33" r="4.5" fill="#FFFFFF" />
        </Svg>
      );

    case 'facebook':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Circle cx="50" cy="50" r="48" fill="#1877F2" />
          <Path
            d="M60 48.5H53.5V78H41.5V48.5H35.8V38.2H41.5V31.5C41.5 24.2 45.4 20 53.6 20C57 20 59.8 20.3 59.8 20.3V30H55.2C51.6 30 50.8 31.8 50.8 34.5V38.2H59.5L60 48.5Z"
            fill="#FFFFFF"
          />
        </Svg>
      );

    case 'twitter':
    case 'x':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Rect width="100" height="100" rx="24" fill="#000000" />
          <Path
            d="M74 24H63.6L51 40.5L37.8 24H25L44.4 49.3L24 76H34.4L48 58.2L62.2 76H75L54.6 49.3L74 24ZM60.2 70.3H54.6L36.8 27H42.4L60.2 70.3Z"
            fill="#FFFFFF"
          />
        </Svg>
      );

    case 'tiktok':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Rect width="100" height="100" rx="24" fill="#010101" />
          <Path
            d="M68 39.5C62.8 39.5 58.2 36.5 56 32V60C56 68.3 49.3 75 41 75C32.7 75 26 68.3 26 60C26 51.7 32.7 45 41 45C42.4 45 43.8 45.2 45 45.6V54.4C43.8 53.8 42.4 53.5 41 53.5C37.4 53.5 34.5 56.4 34.5 60C34.5 63.6 37.4 66.5 41 66.5C44.6 66.5 47.5 63.6 47.5 60V23H56C56 28.5 61.4 31 68 31V39.5Z"
            fill="#25F4EE"
          />
          <Path
            d="M66 37.5C60.8 37.5 56.2 34.5 54 30V58C54 66.3 47.3 73 39 73C30.7 73 24 66.3 24 58C24 49.7 30.7 43 39 43C40.4 43 41.8 43.2 43 43.6V52.4C41.8 51.8 40.4 51.5 39 51.5C35.4 51.5 32.5 54.4 32.5 58C32.5 61.6 35.4 64.5 39 64.5C42.6 64.5 45.5 61.6 45.5 58V21H54C54 26.5 59.4 29 66 29V37.5Z"
            fill="#FE2C55"
          />
          <Path
            d="M67 38.5C61.8 38.5 57.2 35.5 55 31V59C55 67.3 48.3 74 40 74C31.7 74 25 67.3 25 59C25 50.7 31.7 44 40 44C41.4 44 42.8 44.2 44 44.6V53.4C42.8 52.8 41.4 52.5 40 52.5C36.4 52.5 33.5 55.4 33.5 59C33.5 62.6 36.4 65.5 40 65.5C43.6 65.5 46.5 62.6 46.5 59V22H55C55 27.5 60.4 30 67 30V38.5Z"
            fill="#FFFFFF"
          />
        </Svg>
      );

    case 'youtube':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Rect width="100" height="100" rx="24" fill="#FF0000" />
          <Polygon points="40,32 70,50 40,68" fill="#FFFFFF" />
        </Svg>
      );

    case 'reddit':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Circle cx="50" cy="50" r="48" fill="#FF4500" />
          <Circle cx="50" cy="53" r="23" fill="#FFFFFF" />
          <Circle cx="24" cy="50" r="8" fill="#FFFFFF" />
          <Circle cx="76" cy="50" r="8" fill="#FFFFFF" />
          <Circle cx="41" cy="50" r="4.5" fill="#FF4500" />
          <Circle cx="59" cy="50" r="4.5" fill="#FF4500" />
          <Path
            d="M42 63C46 66 54 66 58 63"
            stroke="#FF4500"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <Path
            d="M50 30L56 16L67 19"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <Circle cx="67" cy="19" r="4.5" fill="#FFFFFF" />
        </Svg>
      );

    case 'snapchat':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Rect width="100" height="100" rx="24" fill="#FFFC00" />
          <Path
            d="M50 22C41.7 22 35 28.7 35 37C35 40.5 36.2 43.6 38.3 46C37 47 34 49 31 49C29.5 49 28.5 50 28.5 51C28.5 52.3 30 53 32 53C35 53 37.5 51.5 39 50.5C40 52 42.5 53.5 46 54C44 56 36 62 31 63.5C29 64 28 65 28 66.5C28 68.5 30.5 69.5 34 69.5C38 69.5 43 67 47 67C48 67 49 67.5 50 67.5C51 67.5 52 67 53 67C57 67 62 69.5 66 69.5C69.5 69.5 72 68.5 72 66.5C72 65 71 64 69 63.5C64 62 56 56 54 54C57.5 53.5 60 52 61 50.5C62.5 51.5 65 53 68 53C70 53 71.5 52.3 71.5 51C71.5 50 70.5 49 69 49C66 49 63 47 61.7 46C63.8 43.6 65 40.5 65 37C65 28.7 58.3 22 50 22Z"
            fill="#FFFFFF"
            stroke="#000000"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </Svg>
      );

    case 'whatsapp':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Circle cx="50" cy="50" r="48" fill="#25D366" />
          <Path
            d="M50 22C34.5 22 22 34.5 22 50C22 55.4 23.5 60.5 26.2 64.8L23 77L35.5 73.8C39.7 76.2 44.7 78 50 78C65.5 78 78 65.5 78 50C78 34.5 65.5 22 50 22ZM63.2 60.5C62.4 62.7 58.7 64.5 56.4 64.8C54.8 65 52.8 65.1 46.2 62.3C38.6 59.2 33.6 51.4 33.2 50.8C32.8 50.2 30 46.5 30 42.6C30 38.7 32 36.8 32.8 35.9C33.6 35 34.7 34.6 35.5 34.6C36.1 34.6 36.7 34.6 37.2 34.6C37.8 34.6 38.6 34.4 39.3 36.1C40 37.8 41.7 42 41.9 42.4C42.1 42.8 42.2 43.4 41.8 44.2C41.4 45 41 45.6 40.4 46.3C39.8 47 39.2 47.6 39.8 48.6C40.4 49.6 42.5 53 45.6 55.8C49.6 59.4 52.8 60.5 53.8 60.9C54.8 61.3 55.4 61.2 56 60.5C56.6 59.8 58.6 57.5 59.3 56.5C60 55.5 60.7 55.7 61.5 56C62.3 56.3 66.5 58.4 67.3 58.8C68.1 59.2 68.6 59.4 68.8 59.7C69 60.1 69 61.8 68.2 64.1L63.2 60.5Z"
            fill="#FFFFFF"
          />
        </Svg>
      );

    case 'linkedin':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Rect width="100" height="100" rx="22" fill="#0A66C2" />
          <Circle cx="32" cy="32" r="7.5" fill="#FFFFFF" />
          <Rect x="25" y="44" width="14" height="32" rx="2" fill="#FFFFFF" />
          <Path
            d="M46 44H59V49C61 45.5 66 43 72 43C82 43 85 49 85 60V76H71V62C71 57.5 70 53.5 65 53.5C59.5 53.5 58 57.5 58 62V76H46V44Z"
            fill="#FFFFFF"
          />
        </Svg>
      );

    case 'netflix':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Rect width="100" height="100" rx="24" fill="#000000" />
          <Path d="M26 20H38V77C33.8 78 29.5 79 26 80V20Z" fill="#B81D24" />
          <Path d="M62 20H74V80C70.5 79 66.2 78 62 77V20Z" fill="#B81D24" />
          <Path d="M26 20H39L74 79H61L26 20Z" fill="#E50914" />
        </Svg>
      );

    case 'telegram':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Circle cx="50" cy="50" r="48" fill="#24A1DE" />
          <Path
            d="M74 29L22 49C20 50 20 52 23 53L36 57L66 38C67 37 68 38 67 39L43 61L42 73C44 73 45 72 46 71L54 63L65 71C67 72 69 71 70 69L77 32C78 29 76 28 74 29Z"
            fill="#FFFFFF"
          />
        </Svg>
      );

    case 'discord':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Rect width="100" height="100" rx="24" fill="#5865F2" />
          <Path
            d="M71 30C66 27.5 60.5 25.8 54.8 25C54.1 26.2 53.3 27.8 52.8 29C46.8 28.1 40.8 28.1 34.8 29C34.3 27.8 33.5 26.2 32.8 25C27.1 25.8 21.6 27.5 16.6 30C6.8 44.5 4.1 58.7 5.4 72.6C12 77.5 18.4 80.5 24.6 82.5C26.1 80.4 27.5 78.1 28.7 75.7C26.4 74.8 24.3 73.7 22.3 72.4C22.8 72 23.3 71.6 23.8 71.2C36.3 77 50.3 77 62.8 71.2C63.3 71.6 63.8 72 64.3 72.4C62.3 73.7 60.2 74.8 57.9 75.7C59.1 78.1 60.5 80.4 62 82.5C68.2 80.5 74.6 77.5 81.2 72.6C82.8 56.6 78.6 42.6 71 30ZM28.5 64C24.6 64 21.4 60.4 21.4 56C21.4 51.6 24.5 48 28.5 48C32.5 48 35.7 51.6 35.6 56C35.6 60.4 32.5 64 28.5 64ZM58.1 64C54.2 64 51 60.4 51 56C51 51.6 54.1 48 58.1 48C62.1 48 65.3 51.6 65.2 56C65.2 60.4 62.1 64 58.1 64Z"
            fill="#FFFFFF"
          />
        </Svg>
      );

    case 'pinterest':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Circle cx="50" cy="50" r="48" fill="#E60023" />
          <Path
            d="M50 20C33.4 20 20 33.4 20 50C20 62.8 28 73.7 39.4 78C39.1 75.6 38.9 72 39.5 69.4L43.8 51.2C43.8 51.2 42.7 49 42.7 45.8C42.7 40.8 45.6 37 49.3 37C52.4 37 53.9 39.3 53.9 42.1C53.9 45.2 51.9 49.9 50.8 54.4C50 58 52.6 61 56.1 61C62.5 61 67.4 54.3 67.4 44.5C67.4 35.8 61.1 29.8 52.3 29.8C42 29.8 36 37.5 36 45.4C36 48.5 37.2 51.8 38.7 53.6C39 54 39.1 54.4 39 54.8L38 58.8C37.8 59.5 37.2 59.8 36.5 59.5C32.1 57.5 29.4 51 29.4 45C29.4 33.8 37.5 23.5 53 23.5C65.4 23.5 75 32.3 75 44.2C75 56.5 67.3 66.4 56.5 66.4C52.9 66.4 49.5 64.5 48.3 62.3L46.3 70C45.2 74.2 42.5 79.5 40.8 82.3C43.7 83.2 46.8 83.7 50 83.7C68.6 83.7 83.7 68.6 83.7 50C83.7 31.4 68.6 20 50 20Z"
            fill="#FFFFFF"
          />
        </Svg>
      );

    case 'twitch':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Rect width="100" height="100" rx="24" fill="#9146FF" />
          <Path
            d="M24 20L18 36V76H32V86L42 76H50L68 58V20H24ZM62 54L52 64H40L32 72V64H24V26H62V54ZM50 36H44V50H50V36ZM38 36H32V50H38V36Z"
            fill="#FFFFFF"
          />
        </Svg>
      );

    default:
      // Custom / Unrecognized App Fallback
      return (
        <View
          style={[
            styles.customFallback,
            {
              width: size,
              height: size,
              borderRadius: size * 0.28,
              backgroundColor: fallbackColor,
            },
          ]}>
          {fallbackEmoji ? (
            <Text style={{ fontSize: size * 0.45 }}>{fallbackEmoji}</Text>
          ) : (
            <Text
              style={[
                styles.initialText,
                { fontSize: Math.round(size * 0.42) },
              ]}>
              {name ? name.charAt(0).toUpperCase() : '📱'}
            </Text>
          )}
        </View>
      );
  }
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  customFallback: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});

