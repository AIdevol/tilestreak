const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const BRAND_DIR = path.resolve(ROOT, 'assets/brand');
const IMAGES_DIR = path.resolve(ROOT, 'assets/images');
const ANDROID_RES = path.resolve(ROOT, 'android/app/src/main/res');
const IOS_ASSETS = path.resolve(ROOT, 'ios/tilestreak/Images.xcassets');

if (!fs.existsSync(BRAND_DIR)) {
  fs.mkdirSync(BRAND_DIR, { recursive: true });
}

function generateSvgTileGrid({
  canvasSize = 512,
  withPlate = true,
  isRound = false,
  isDark = true,
  monoColor = null,
  onlyStreak = false,
  gridScale = 1.0,
}) {
  const size = canvasSize;
  const plateRadius = isRound ? size / 2 : size * 0.222;
  const plateColor = isDark ? '#14171D' : '#FFFFFF';
  const inactiveColor = isDark ? '#232730' : '#E5E7EB';
  
  const effectiveGridSize = size * 0.72 * gridScale;
  const tileSize = effectiveGridSize * 0.278;
  const gap = effectiveGridSize * 0.083;
  const margin = (size - (3 * tileSize + 2 * gap)) / 2;
  const tileRadius = tileSize * 0.26;

  let streakFills;
  if (monoColor === 'black') {
    streakFills = [
      'rgba(0,0,0,0.38)',
      'rgba(0,0,0,0.54)',
      'rgba(0,0,0,0.70)',
      'rgba(0,0,0,0.85)',
      '#000000',
    ];
  } else if (monoColor === 'white') {
    streakFills = [
      'rgba(255,255,255,0.40)',
      'rgba(255,255,255,0.56)',
      'rgba(255,255,255,0.72)',
      'rgba(255,255,255,0.88)',
      '#FFFFFF',
    ];
  } else if (isDark) {
    streakFills = [
      'rgba(91,214,111,0.42)',
      'rgba(91,214,111,0.58)',
      'rgba(91,214,111,0.74)',
      'rgba(91,214,111,0.88)',
      '#5BD66F',
    ];
  } else {
    streakFills = [
      '#86EFAC',
      '#4ADE80',
      '#22C55E',
      '#16A34A',
      '#15803D',
    ];
  }

  const streakIndices = [
    { row: 2, col: 0, step: 0 },
    { row: 2, col: 1, step: 1 },
    { row: 1, col: 1, step: 2 },
    { row: 1, col: 2, step: 3 },
    { row: 0, col: 2, step: 4 },
  ];

  let rects = '';

  if (withPlate) {
    if (isRound) {
      rects += `  <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${plateColor}"/>\n`;
    } else {
      const strokeAttr = (!isDark && !monoColor) ? ' stroke="#E2E8F0" stroke-width="4"' : '';
      rects += `  <rect width="${size}" height="${size}" rx="${plateRadius.toFixed(1)}" fill="${plateColor}"${strokeAttr}/>\n`;
    }
  }

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const x = (margin + c * (tileSize + gap)).toFixed(1);
      const y = (margin + r * (tileSize + gap)).toFixed(1);
      const w = tileSize.toFixed(1);
      const h = tileSize.toFixed(1);
      const rx = tileRadius.toFixed(1);

      const active = streakIndices.find((s) => s.row === r && s.col === c);
      if (active) {
        rects += `  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${streakFills[active.step]}"/>\n`;
      } else if (!onlyStreak) {
        rects += `  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${inactiveColor}"/>\n`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">\n${rects}</svg>`;
}

function rasterize(svgPath, outPath, width, height) {
  let cmd = `sips -s format png "${svgPath}" --out "${outPath}"`;
  if (width && height) {
    cmd += ` --resampleWidth ${width} --resampleHeight ${height}`;
  }
  execSync(cmd, { stdio: 'pipe' });
}

console.log('1. Generating Base Brand SVGs...');

const appIconDarkSvg = generateSvgTileGrid({ canvasSize: 1024, withPlate: true, isDark: true });
fs.writeFileSync(path.join(BRAND_DIR, 'tilestreak-app-icon-dark.svg'), appIconDarkSvg, 'utf8');

const appIconRoundSvg = generateSvgTileGrid({ canvasSize: 1024, withPlate: true, isRound: true, isDark: true, gridScale: 0.88 });
fs.writeFileSync(path.join(BRAND_DIR, 'tilestreak-app-icon-round.svg'), appIconRoundSvg, 'utf8');

const adaptiveForegroundSvg = generateSvgTileGrid({
  canvasSize: 512,
  withPlate: false,
  isDark: true,
  gridScale: 0.65,
});
fs.writeFileSync(path.join(BRAND_DIR, 'android-icon-foreground.svg'), adaptiveForegroundSvg, 'utf8');

const adaptiveBackgroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
  <rect width="512" height="512" fill="#14171D"/>
</svg>`;
fs.writeFileSync(path.join(BRAND_DIR, 'android-icon-background.svg'), adaptiveBackgroundSvg, 'utf8');

const adaptiveMonochromeSvg = generateSvgTileGrid({
  canvasSize: 432,
  withPlate: false,
  monoColor: 'white',
  onlyStreak: true,
  gridScale: 0.62,
});
fs.writeFileSync(path.join(BRAND_DIR, 'android-icon-monochrome.svg'), adaptiveMonochromeSvg, 'utf8');

const splashIconSvg = generateSvgTileGrid({
  canvasSize: 512,
  withPlate: true,
  isDark: true,
  gridScale: 0.82,
});
fs.writeFileSync(path.join(BRAND_DIR, 'splash-icon.svg'), splashIconSvg, 'utf8');

console.log('2. Updating assets/images/...');

rasterize(path.join(BRAND_DIR, 'tilestreak-app-icon-dark.svg'), path.join(IMAGES_DIR, 'icon.png'), 1024, 1024);
rasterize(path.join(BRAND_DIR, 'android-icon-foreground.svg'), path.join(IMAGES_DIR, 'android-icon-foreground.png'), 512, 512);
rasterize(path.join(BRAND_DIR, 'android-icon-background.svg'), path.join(IMAGES_DIR, 'android-icon-background.png'), 512, 512);
rasterize(path.join(BRAND_DIR, 'android-icon-monochrome.svg'), path.join(IMAGES_DIR, 'android-icon-monochrome.png'), 432, 432);
rasterize(path.join(BRAND_DIR, 'splash-icon.svg'), path.join(IMAGES_DIR, 'splash-icon.png'), 512, 512);
rasterize(path.join(BRAND_DIR, 'tilestreak-app-icon-dark.svg'), path.join(IMAGES_DIR, 'favicon.png'), 48, 48);

// Also overwrite react-logo and expo-logo files so any template reference displays Tilestreak
rasterize(path.join(BRAND_DIR, 'tilestreak-app-icon-dark.svg'), path.join(IMAGES_DIR, 'react-logo.png'), 100, 100);
rasterize(path.join(BRAND_DIR, 'tilestreak-app-icon-dark.svg'), path.join(IMAGES_DIR, 'react-logo@2x.png'), 200, 200);
rasterize(path.join(BRAND_DIR, 'tilestreak-app-icon-dark.svg'), path.join(IMAGES_DIR, 'react-logo@3x.png'), 300, 300);
rasterize(path.join(BRAND_DIR, 'splash-icon.svg'), path.join(IMAGES_DIR, 'expo-logo.png'), 228, 213);

console.log('3. Updating Android Native Mipmaps and Drawables...');

const densities = [
  { name: 'mdpi', iconSize: 48, adaptiveSize: 108, splashSize: 288 },
  { name: 'hdpi', iconSize: 72, adaptiveSize: 162, splashSize: 432 },
  { name: 'xhdpi', iconSize: 96, adaptiveSize: 216, splashSize: 576 },
  { name: 'xxhdpi', iconSize: 144, adaptiveSize: 324, splashSize: 864 },
  { name: 'xxxhdpi', iconSize: 192, adaptiveSize: 432, splashSize: 1152 },
];

for (const d of densities) {
  const mipmapDir = path.join(ANDROID_RES, `mipmap-${d.name}`);
  const drawableDir = path.join(ANDROID_RES, `drawable-${d.name}`);

  if (fs.existsSync(mipmapDir)) {
    // Note: Android accepts PNG format inside .webp named files (which Expo initially generated)
    rasterize(path.join(BRAND_DIR, 'tilestreak-app-icon-dark.svg'), path.join(mipmapDir, 'ic_launcher.webp'), d.iconSize, d.iconSize);
    rasterize(path.join(BRAND_DIR, 'tilestreak-app-icon-round.svg'), path.join(mipmapDir, 'ic_launcher_round.webp'), d.iconSize, d.iconSize);
    rasterize(path.join(BRAND_DIR, 'android-icon-foreground.svg'), path.join(mipmapDir, 'ic_launcher_foreground.webp'), d.adaptiveSize, d.adaptiveSize);
    rasterize(path.join(BRAND_DIR, 'android-icon-background.svg'), path.join(mipmapDir, 'ic_launcher_background.webp'), d.adaptiveSize, d.adaptiveSize);
    rasterize(path.join(BRAND_DIR, 'android-icon-monochrome.svg'), path.join(mipmapDir, 'ic_launcher_monochrome.webp'), d.adaptiveSize, d.adaptiveSize);
    console.log(`Updated mipmap-${d.name}`);
  }

  if (fs.existsSync(drawableDir)) {
    rasterize(path.join(BRAND_DIR, 'splash-icon.svg'), path.join(drawableDir, 'splashscreen_logo.png'), d.splashSize, d.splashSize);
    console.log(`Updated drawable-${d.name}/splashscreen_logo.png`);
  }
}

// Update Android colors.xml
const colorsXmlPath = path.join(ANDROID_RES, 'values/colors.xml');
if (fs.existsSync(colorsXmlPath)) {
  const colorsXml = `<resources>
  <color name="splashscreen_background">#14171D</color>
  <color name="iconBackground">#14171D</color>
  <color name="colorPrimary">#14171D</color>
</resources>
`;
  fs.writeFileSync(colorsXmlPath, colorsXml, 'utf8');
  console.log('Updated android values/colors.xml to #14171D');
}

// Update Android drawable/ic_launcher_background.xml
const launcherBgXmlPath = path.join(ANDROID_RES, 'drawable/ic_launcher_background.xml');
if (fs.existsSync(launcherBgXmlPath)) {
  const launcherBgXml = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android"
    android:shape="rectangle">
    <solid android:color="@color/iconBackground" />
</shape>
`;
  fs.writeFileSync(launcherBgXmlPath, launcherBgXml, 'utf8');
  console.log('Updated android drawable/ic_launcher_background.xml');
}

console.log('4. Updating iOS Native Splash and Icon assets...');

const iosSplashDir = path.join(IOS_ASSETS, 'SplashScreenLogo.imageset');
if (fs.existsSync(iosSplashDir)) {
  rasterize(path.join(BRAND_DIR, 'splash-icon.svg'), path.join(iosSplashDir, 'image.png'), 76, 76);
  rasterize(path.join(BRAND_DIR, 'splash-icon.svg'), path.join(iosSplashDir, 'image@2x.png'), 152, 152);
  rasterize(path.join(BRAND_DIR, 'splash-icon.svg'), path.join(iosSplashDir, 'image@3x.png'), 228, 228);
  console.log('Updated iOS SplashScreenLogo.imageset');
}

const iosSplashBgColor = path.join(IOS_ASSETS, 'SplashScreenBackground.colorset/Contents.json');
if (fs.existsSync(iosSplashBgColor)) {
  const bgJson = {
    colors: [
      {
        color: {
          components: {
            alpha: '1.000',
            blue: '0.1137254901960784',
            green: '0.0901960784313725',
            red: '0.0784313725490196',
          },
          'color-space': 'srgb',
        },
        idiom: 'universal',
      },
    ],
    info: {
      version: 1,
      author: 'expo',
    },
  };
  fs.writeFileSync(iosSplashBgColor, JSON.stringify(bgJson, null, 2), 'utf8');
  console.log('Updated iOS SplashScreenBackground.colorset to #14171D');
}

console.log('All native and app icon assets successfully updated!');
