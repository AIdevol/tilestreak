const { withAndroidManifest, withStringsXml } = require('@expo/config-plugins');

/**
 * Expo Config Plugin for Tilestreak Kotlin Native App Blocker
 */
const withAppBlocker = (config) => {
  // Ensure AndroidManifest.xml has permissions & AccessibilityService
  config = withAndroidManifest(config, async (config) => {
    const manifest = config.modResults.manifest;

    if (!manifest['uses-permission']) {
      manifest['uses-permission'] = [];
    }

    if (!manifest.queries) {
      manifest.queries = [];
    }
    const hasLauncherQuery = manifest.queries.some(
      (q) =>
        q.intent &&
        q.intent.some(
          (i) =>
            i.action?.some((a) => a.$['android:name'] === 'android.intent.action.MAIN') &&
            i.category?.some((c) => c.$['android:name'] === 'android.intent.category.LAUNCHER')
        )
    );
    if (!hasLauncherQuery) {
      manifest.queries.push({
        intent: [
          {
            action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
            category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
          },
        ],
      });
    }

    const requiredPermissions = [
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.PACKAGE_USAGE_STATS',
      'android.permission.VIBRATE',
    ];

    for (const perm of requiredPermissions) {
      if (!manifest['uses-permission'].some((p) => p.$['android:name'] === perm)) {
        manifest['uses-permission'].push({
          $: { 'android:name': perm },
        });
      }
    }

    const application = manifest.application?.[0];
    if (application) {
      if (!application.service) {
        application.service = [];
      }

      const hasService = application.service.some(
        (s) => s.$['android:name'] === '.TilestreakAccessibilityService'
      );

      if (!hasService) {
        application.service.push({
          $: {
            'android:name': '.TilestreakAccessibilityService',
            'android:permission': 'android.permission.BIND_ACCESSIBILITY_SERVICE',
            'android:label': '@string/accessibility_service_name',
            'android:exported': 'true',
          },
          'intent-filter': [
            {
              action: [
                {
                  $: {
                    'android:name':
                      'android.accessibilityservice.AccessibilityService',
                  },
                },
              ],
            },
          ],
          'meta-data': [
            {
              $: {
                'android:name': 'android.accessibilityservice',
                'android:resource': '@xml/accessibility_service_config',
              },
            },
          ],
        });
      }

      if (!application.receiver) {
        application.receiver = [];
      }
      const hasWidget = application.receiver.some(
        (r) => r.$['android:name'] === '.TilestreakWidgetProvider'
      );
      if (!hasWidget) {
        application.receiver.push({
          $: {
            'android:name': '.TilestreakWidgetProvider',
            'android:label': '@string/app_name',
            'android:exported': 'true',
          },
          'intent-filter': [
            {
              action: [
                { $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } },
                { $: { 'android:name': 'com.anonymous.tilestreak.ACTION_WIDGET_TOGGLE_CHECKIN' } },
              ],
            },
          ],
          'meta-data': [
            {
              $: {
                'android:name': 'android.appwidget.provider',
                'android:resource': '@xml/tilestreak_widget_info',
              },
            },
          ],
        });
      }
    }

    return config;
  });

  // Ensure strings.xml has service name and description
  config = withStringsXml(config, (config) => {
    const strings = config.modResults.resources.string || [];

    if (!strings.some((s) => s.$.name === 'accessibility_service_name')) {
      strings.push({
        $: { name: 'accessibility_service_name' },
        _: 'Tilestreak Focus Shield',
      });
    }

    if (!strings.some((s) => s.$.name === 'accessibility_service_description')) {
      strings.push({
        $: { name: 'accessibility_service_description' },
        _: 'Protects your focus sessions by automatically intercepting blocked apps (such as Instagram, Facebook, and Twitter) during active Focus Lockdown.',
      });
    }

    config.modResults.resources.string = strings;
    return config;
  });

  return config;
};

module.exports = withAppBlocker;

