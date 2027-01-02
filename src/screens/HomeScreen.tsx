import { byVisitDate } from '../utils/visitDate';
import { HatImage } from '../components/HatImage';
import { themedStyles, useSettings } from '../components/SettingsProvider';
import { moodImages } from '../constants/appearance';
import { displayDate } from '../utils/displayDate';
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  moodOptions,
  saunaTypeOptions,
  setCountOptions,
} from '../constants/saunaOptions';
import type { RootStackParamList } from '../navigation/types';
import { loadHistory } from '../storage/saunaLogStorage';
import type { SaunaLog } from '../types/saunaLog';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const SaunaLogRow = ({
  log,
  onPress,
}: {
  log: SaunaLog;
  onPress: () => void;
}) => {
  const styles = useStyles();
  const date = displayDate(log.date, 'home');
  const mood = moodOptions.find((option) => option.value === log.mood);
  const setCount = setCountOptions.find(
    (option) => option.value === log.setCount,
  );
  const saunaType = saunaTypeOptions.find(
    (option) => option.value === log.saunaType,
  );
  const details = [setCount?.label, saunaType?.label]
    .filter(Boolean)
    .join(' / ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[date, log.facilityName, details, mood?.label].filter(Boolean).join('、')}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.summary}>
        <Text style={styles.date}>{date}</Text>
        <Text numberOfLines={1} style={styles.facilityName}>
          {log.facilityName}
        </Text>
        {details ? <Text style={styles.details}>{details}</Text> : null}
      </View>
      <HatImage preview={log.pattern} source={moodImages[log.mood]} style={styles.mood} />
    </Pressable>
  );
};

export const HomeScreen = ({ navigation }: Props) => {
  const styles = useStyles();
  const { colors } = useSettings();
  const settingsButton = useRef<React.ComponentRef<typeof Pressable>>(null);
  const restoreSettingsFocus = useRef(false);
  const logoSize = Math.min(useWindowDimensions().width - 40, 288);
  const [logs, setLogs] = useState<SaunaLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadableCount, setUnreadableCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string>();

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(undefined);

    try {
      const { logs, unreadableCount } = await loadHistory();
      setLogs(byVisitDate(logs));
      setUnreadableCount(unreadableCount);
    } catch {
      setLogs([]);
      setUnreadableCount(0);
      setErrorMessage('記録を読み込めませんでした。');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadLogs();
      if (!restoreSettingsFocus.current) return;
      const frame = requestAnimationFrame(() => {
        settingsButton.current?.focus();
        restoreSettingsFocus.current = false;
      });
      return () => cancelAnimationFrame(frame);
    }, [loadLogs]),
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <FlatList
        contentContainerStyle={[
          styles.content,
          logs.length === 0 && styles.emptyContent,
        ]}
        data={logs}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="設定"
              ref={settingsButton}
              onPress={() => {
                restoreSettingsFocus.current = Platform.OS === 'web';
                navigation.navigate('Settings');
              }}
              style={({ pressed }) => [styles.settings, pressed && styles.buttonPressed]}
            >
              <HatImage source={moodImages.good} style={styles.settingsIcon} />
              <Text style={styles.settingsText}>設定</Text>
            </Pressable>
            <HatImage
              logo
              accessible
              accessibilityLabel="サウナ行った"
              source={require('../../app_logo.png')}
              resizeMode="contain"
              style={[styles.logo, { width: logoSize, height: logoSize }]}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('CreateLog')}
              style={({ pressed }) => [
                styles.addButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <Text style={styles.addButtonText}>＋ 今日のサウナを記録</Text>
            </Pressable>
            <Text style={styles.sectionTitle}>最近の記録</Text>
            {unreadableCount > 0 && (
              <Text accessibilityRole="alert" style={styles.emptyDescription}>
                {unreadableCount}件の記録を読み込めませんでした。元のデータは残っています。
              </Text>
            )}
          </View>
        }
        ListFooterComponent={
          <Text style={styles.credit}>Developed by Deyama IT Office 2027.</Text>
        }
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={colors.blue} size="large" />
          ) : unreadableCount ? undefined : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>
                {errorMessage ?? 'まだ記録がありません'}
              </Text>
              <Text style={styles.emptyDescription}>
                {errorMessage
                  ? 'もう一度読み込んでください。'
                  : '最初のサウナを気軽に残してみましょう。'}
              </Text>
              {errorMessage ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void loadLogs()}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryButtonText}>もう一度読み込む</Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
        renderItem={({ item }) => (
          <SaunaLogRow
            log={item}
            onPress={() =>
              navigation.navigate('LogDetail', { logId: item.id })
            }
          />
        )}
      />
    </SafeAreaView>
  );
};

const useStyles = themedStyles((colors) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    paddingBottom: 32,
    paddingHorizontal: 20,
  },
  emptyContent: {
    flexGrow: 1,
  },
  header: {
    paddingTop: 10,
    gap: 8,
  },
  settings: {
    alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center',
    minHeight: 46, paddingLeft: 8, paddingRight: 15, gap: 5,
    borderWidth: 2, borderColor: colors.blue, borderRadius: 24,
  },
  settingsIcon: { width: 34, height: 34 },
  credit: { textAlign: 'center', color: colors.muted, fontSize: 13, marginTop: 32 },
  settingsText: { color: colors.blue, fontWeight: '700', fontSize: 16 },
  logo: {
    alignSelf: 'center',
    borderRadius: 16,
  },
  addButton: {
    alignItems: 'center',
    backgroundColor: colors.fill,
    borderRadius: 14,
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.8,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '700',
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderColor: colors.ink,
    marginTop: 24,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: colors.ink,
    minHeight: 86,
    paddingVertical: 8,
  },
  cardPressed: { backgroundColor: colors.peach },
  date: {
    marginBottom: 3,
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  summary: {
    flex: 1,
    paddingRight: 12,
  },
  facilityName: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  details: { color: colors.ink, fontSize: 13, marginTop: 4 },
  mood: { width: 68, height: 68 },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  emptyTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDescription: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    textAlign: 'center',
  },
  retryButton: {
    borderColor: colors.blue,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 20,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  retryButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '700',
  },
}));
