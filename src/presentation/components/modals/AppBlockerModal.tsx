import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  appBlockerService,
  BlockableApp,
} from '../../../services/appBlockerService';
import { hapticsService } from '../../../services/haptics';
import { CheckmarkIcon, ShieldIcon, TrashIcon } from '../common/SvgIcons';
import { useThemeColors } from '../../theme/ThemeContext';
import { BrandAppIcon } from '../common/BrandAppIcon';

interface AppBlockerModalProps {
  visible: boolean;
  onClose: () => void;
}

export function AppBlockerModal({ visible, onClose }: AppBlockerModalProps) {
  const colors = useThemeColors();
  const [allApps, setAllApps] = useState<BlockableApp[]>(() => appBlockerService.getAllApps());
  const [blockedIds, setBlockedIds] = useState<string[]>(() => appBlockerService.getBlockedAppIds());
  const [customAppName, setCustomAppName] = useState('');
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [isMasterEnabled, setIsMasterEnabled] = useState<boolean>(() =>
    appBlockerService.isMasterEnabled()
  );

  useEffect(() => {
    const unsub = appBlockerService.subscribe(() => {
      setIsMasterEnabled(appBlockerService.isMasterEnabled());
      setAllApps(appBlockerService.getAllApps());
      setBlockedIds(appBlockerService.getBlockedAppIds());
    });
    return unsub;
  }, []);

  const handleToggleMaster = async () => {
    hapticsService.light();
    const next = await appBlockerService.toggleMasterEnabled();
    setIsMasterEnabled(next);
  };

  const handleToggle = (id: string) => {
    hapticsService.light();
    appBlockerService.toggleApp(id);
  };

  const handleSelectDefaults = () => {
    hapticsService.light();
    appBlockerService.setBlockedApps(['instagram', 'facebook', 'twitter']);
  };

  const handleSelectAll = () => {
    hapticsService.light();
    appBlockerService.setBlockedApps(allApps.map((a) => a.id));
  };

  const handleClearAll = () => {
    hapticsService.light();
    appBlockerService.setBlockedApps([]);
  };

  const handleAddCustom = async () => {
    if (!customAppName.trim()) return;
    hapticsService.medium();
    await appBlockerService.addCustomApp(customAppName.trim());
    setCustomAppName('');
    setIsAddingCustom(false);
  };

  const handleRemoveCustom = async (id: string) => {
    hapticsService.light();
    await appBlockerService.removeCustomApp(id);
  };

  const blockedCount = blockedIds.length;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
          ]}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerTitleBox}>
              <View style={[styles.shieldBadge, { backgroundColor: '#10B98118' }]}>
                <ShieldIcon size={18} color="#10B981" strokeWidth={2.4} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.textPrimary }]}>
                  App Blocker Shield
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  Block distracting apps during focus
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.buttonBackground }]}
              accessibilityRole="button"
              accessibilityLabel="Close app blocker">
              <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '700' }}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Master Toggle Switch */}
          <Pressable
            onPress={handleToggleMaster}
            style={[
              styles.masterRow,
              { backgroundColor: colors.buttonBackground, borderColor: colors.borderSubtle },
            ]}
            accessibilityRole="switch"
            accessibilityState={{ checked: isMasterEnabled }}
            accessibilityLabel="Toggle Focus App Blocker Shield">
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}>
                {isMasterEnabled ? '🛡️ Focus Shield Active' : '🛡️ Focus Shield Disabled'}
              </Text>
              <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                {isMasterEnabled
                  ? `${blockedCount} apps shielded during focus`
                  : 'Toggle ON to block distracting apps'}
              </Text>
            </View>
            <View
              style={[
                styles.switchTrack,
                { backgroundColor: isMasterEnabled ? '#4CAF50' : colors.cardBackground },
              ]}>
              <View
                style={[
                  styles.switchThumb,
                  { left: isMasterEnabled ? 23 : 3 },
                ]}
              />
            </View>
          </Pressable>

          {/* Quick Filter / Selection Action Pills */}
          <View style={styles.quickActionsRow}>
            <TouchableOpacity
              onPress={handleSelectDefaults}
              style={[styles.quickPill, { backgroundColor: colors.buttonBackground }]}>
              <Text style={[styles.quickPillText, { color: colors.textPrimary }]}>
                🎯 Defaults (IG, FB, X)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSelectAll}
              style={[styles.quickPill, { backgroundColor: colors.buttonBackground }]}>
              <Text style={[styles.quickPillText, { color: colors.textSecondary }]}>
                Select All
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleClearAll}
              style={[styles.quickPill, { backgroundColor: colors.buttonBackground }]}>
              <Text style={[styles.quickPillText, { color: colors.textSecondary }]}>
                Clear
              </Text>
            </TouchableOpacity>
          </View>

          {/* List of Apps */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.appListScroll}
            contentContainerStyle={styles.appListContent}>
            {allApps.map((app) => {
              const isChecked = blockedIds.includes(app.id);
              const isCustom = app.category === 'custom';

              return (
                <Pressable
                  key={app.id}
                  onPress={() => handleToggle(app.id)}
                  style={[
                    styles.appRow,
                    {
                      backgroundColor: isChecked ? `${app.color}10` : colors.buttonBackground,
                      borderColor: isChecked ? app.color : colors.borderSubtle,
                    },
                  ]}>
                  <View style={styles.appLeft}>
                    <BrandAppIcon
                      appId={app.id}
                      name={app.name}
                      size={38}
                      installedIconUri={app.installedIconUri}
                      fallbackEmoji={app.icon}
                      fallbackColor={app.color}
                    />
                    <View style={{ marginLeft: 12 }}>
                      <Text style={[styles.appName, { color: colors.textPrimary }]}>
                        {app.name}
                      </Text>
                      <Text style={[styles.appCategory, { color: colors.textSecondary }]}>
                        {app.isDefault
                          ? 'Social • Blocked by Default'
                          : app.category.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.appRight}>
                    {isCustom && (
                      <TouchableOpacity
                        onPress={(e) => {
                          e.stopPropagation();
                          handleRemoveCustom(app.id);
                        }}
                        style={styles.trashBtn}
                        accessibilityLabel={`Remove ${app.name}`}>
                        <TrashIcon size={16} color="#EF4444" />
                      </TouchableOpacity>
                    )}

                    <View
                      style={[
                        styles.checkbox,
                        {
                          borderColor: isChecked ? app.color : colors.borderInactive,
                          backgroundColor: isChecked ? app.color : 'transparent',
                        },
                      ]}>
                      {isChecked && <CheckmarkIcon size={12} color="#FFFFFF" strokeWidth={3} />}
                    </View>
                  </View>
                </Pressable>
              );
            })}

            {/* Custom App Addition Form */}
            {isAddingCustom ? (
              <View
                style={[
                  styles.addCustomCard,
                  { backgroundColor: colors.buttonBackground, borderColor: colors.borderSubtle },
                ]}>
                <Text style={[styles.addCustomTitle, { color: colors.textPrimary }]}>
                  Add App or Game to Block
                </Text>
                <TextInput
                  style={[
                    styles.customInput,
                    {
                      backgroundColor: colors.cardBackground,
                      color: colors.textPrimary,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                  placeholder="e.g. Discord, Telegram, Candy Crush..."
                  placeholderTextColor={colors.textSecondary}
                  value={customAppName}
                  onChangeText={setCustomAppName}
                  autoFocus
                />
                <View style={styles.customBtnRow}>
                  <TouchableOpacity
                    onPress={() => setIsAddingCustom(false)}
                    style={[styles.cancelBtn, { borderColor: colors.borderSubtle }]}>
                    <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600' }}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleAddCustom}
                    disabled={!customAppName.trim()}
                    style={[
                      styles.confirmAddBtn,
                      { opacity: customAppName.trim() ? 1 : 0.5 },
                    ]}>
                    <Text style={{ color: '#0E0F12', fontSize: 13, fontWeight: '700' }}>
                      Add to Blocklist
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setIsAddingCustom(true)}
                style={[
                  styles.addCustomTrigger,
                  { borderColor: colors.borderSubtle, backgroundColor: colors.buttonBackground },
                ]}>
                <Text style={[styles.addCustomTriggerText, { color: colors.textSecondary }]}>
                  + Add another app or game
                </Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          {/* Bottom Done Action */}
          <TouchableOpacity
            onPress={onClose}
            style={styles.doneBtn}
            activeOpacity={0.8}>
            <Text style={styles.doneBtnText}>
              Done ({blockedCount} {blockedCount === 1 ? 'App' : 'Apps'} Blocked)
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  card: {
    width: '100%',
    maxHeight: '88%',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  shieldBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  masterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  switchTrack: {
    width: 46,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    position: 'relative',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  quickPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  quickPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  appListScroll: {
    maxHeight: 380,
    marginVertical: 4,
  },
  appListContent: {
    gap: 8,
    paddingBottom: 8,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  appLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  appEmojiBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontSize: 15,
    fontWeight: '600',
  },
  appCategory: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  appRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  trashBtn: {
    padding: 6,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCustomCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
    marginTop: 4,
  },
  addCustomTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  customInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  customBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 4,
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  confirmAddBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  addCustomTrigger: {
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  addCustomTriggerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  doneBtn: {
    backgroundColor: '#10B981',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  doneBtnText: {
    color: '#0E0F12',
    fontSize: 15,
    fontWeight: '700',
  },
});
