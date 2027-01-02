import { byVisitDate } from '../utils/visitDate';
import { XShareDialog } from '../components/XShareDialog';
import { HatImage } from '../components/HatImage';
import { themedStyles, useSettings } from '../components/SettingsProvider';
import { moodImages } from '../constants/appearance';
import { displayDate } from '../utils/displayDate';
import { useCallback, useLayoutEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  moodOptions,
  saunaTypeOptions,
  setCountOptions,
} from '../constants/saunaOptions';
import type { RootStackParamList } from '../navigation/types';
import {
  deleteSaunaLog,
  loadHistory,
} from '../storage/saunaLogStorage';
import type { SaunaLog } from '../types/saunaLog';
import { generateXPostText } from '../utils/generateXPostText';

type Props = NativeStackScreenProps<RootStackParamList, 'LogDetail'>;

export const LogDetailScreen = ({ navigation, route }: Props) => {
  const styles = useStyles();
  const { colors, pattern } = useSettings();
  const [logs, setLogs] = useState<SaunaLog[]>([]);
  const index = logs.findIndex((item) => item.id === route.params.logId);
  const log = logs[index];
  const [isLoading, setIsLoading] = useState(true);
  const [unreadableCount, setUnreadableCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string>();
  const [showShare, setShowShare] = useState(false);
  const [actionError, setActionError] = useState<string>();
  const [isDeleting, setIsDeleting] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => log && !errorMessage && !isLoading ? (
        <Pressable
          accessibilityRole="button"
          disabled={isDeleting}
          onPress={() => navigation.navigate('EditLog', { logId: log.id })}
          style={styles.edit}
        >
          <Text style={styles.editText}>編集する</Text>
        </Pressable>
      ) : null,
    });
  }, [navigation, log, errorMessage, isLoading, isDeleting, styles]);

  const loadLog = useCallback(async () => {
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
      void loadLog();
    }, [loadLog, pattern]),
  );

  const deleteLog = async () => {
    setActionError(undefined);
    setIsDeleting(true);

    try {
      await deleteSaunaLog(route.params.logId);
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    } catch {
      if (Platform.OS === 'web') {
        setActionError('削除できませんでした。もう一度お試しください。');
      } else {
        Alert.alert('削除できませんでした', 'もう一度お試しください。');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmDelete = () => {
    const title = 'この記録を削除しますか？';
    const message = '削除すると元に戻せません。';

    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n\n${message}`)) {
        void deleteLog();
      }
      return;
    }

    Alert.alert(
      title,
      message,
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除する',
          style: 'destructive',
          onPress: () => void deleteLog(),
        },
      ],
    );
  };

  const shareLog = async () => {
    if (!log) {
      return;
    }

    if (Platform.OS === 'web') {
      setShowShare(true);
      return;
    }
    try {
      await Share.share({ message: generateXPostText(log) });
    } catch {
      Alert.alert('共有画面を開けませんでした', 'もう一度お試しください。');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.blue} size="large" />
      </View>
    );
  }

  if (!log || errorMessage) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorMessage}>{errorMessage ?? 'この記録は見つかりませんでした。'}</Text>
        {unreadableCount > 0 && (
          <Text accessibilityRole="alert" style={styles.actionError}>
            {unreadableCount}件の記録を読み込めませんでした。元のデータは残っています。
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => void loadLog()}
          style={styles.outlineButton}
        >
          <Text style={styles.outlineButtonText}>もう一度読み込む</Text>
        </Pressable>
      </View>
    );
  }

  const renderArrow = (direction: 'older' | 'newer') => {
    const older = direction === 'older';
    const target = logs[index + (older ? 1 : -1)];
    const disabled = !target || isDeleting;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={older ? '前の記録' : '次の記録'}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => navigation.replace('LogDetail', { logId: target.id })}
        style={({ pressed }) => [
          styles.arrow,
          disabled && styles.disabled,
          pressed && styles.buttonPressed,
        ]}
      >
        <Text style={styles.arrowText}>{older ? '←' : '→'}</Text>
      </Pressable>
    );
  };

  const facility = log.facilityName.trim();
  const visits = logs.filter((item) => item.facilityName.trim() === facility).length;
  const mood = moodOptions.find((option) => option.value === log.mood);
  const setCount = setCountOptions.find(
    (option) => option.value === log.setCount,
  );
  const saunaType = saunaTypeOptions.find(
    (option) => option.value === log.saunaType,
  );

  const details = [setCount?.label, saunaType?.label].filter(Boolean).join(' / ');

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {unreadableCount > 0 && (
        <Text accessibilityRole="alert" style={styles.actionError}>
          {unreadableCount}件の記録を読み込めませんでした。通算回数は読み込めた記録のみで計算しています。
        </Text>
      )}
      <View style={styles.dateRow}>
        {renderArrow('older')}
        <Text style={styles.date}>{displayDate(log.date)}</Text>
        {renderArrow('newer')}
      </View>
      <Text style={styles.facilityName}>{log.facilityName}</Text>
      {visits >= 2 && (
        <Text style={styles.visits}>通算{visits}回行きました！</Text>
      )}
      <Text style={styles.mood}>{mood?.label}</Text>
      <HatImage preview={log.pattern} style={styles.illustration} source={moodImages[log.mood]} />
      {details ? <Text style={styles.details}>{details}</Text> : null}
      {log.memo ? <Text style={styles.memo}>{log.memo}</Text> : null}

      <View style={styles.actions}>
        {showShare && <XShareDialog key={log.id} log={log} onClose={() => setShowShare(false)} />}
        {actionError ? (
          <Text accessibilityRole="alert" style={styles.actionError}>
            {actionError}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => void shareLog()}
          style={({ pressed }) => [
            styles.shareButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.shareButtonText}>記録を共有する</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={isDeleting}
          onPress={() => navigation.popTo('Home')}
          style={({ pressed }) => [styles.homeButton, pressed && styles.buttonPressed]}
        >
          <Text style={styles.homeText}>ホームに戻る</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={isDeleting}
          onPress={confirmDelete}
          style={({ pressed }) => [
            styles.deleteButton,
            (pressed || isDeleting) && styles.buttonPressed,
          ]}
        >
          <Text style={styles.deleteButtonText}>
            {isDeleting ? '削除中...' : '削除する'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
};

const useStyles = themedStyles((colors) => StyleSheet.create({
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  content: { padding: 20, paddingBottom: 36, flexGrow: 1 },
  edit: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  editText: { color: colors.blue, fontWeight: '700', fontSize: 16 },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -12 },
  arrow: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  arrowText: { color: colors.blue, fontSize: 28, fontWeight: '700' },
  disabled: { opacity: 0.25 },
  date: { flex: 1, color: colors.ink, textAlign: 'center', fontSize: 17 },
  facilityName: {
    textAlign: 'center',
    color: colors.ink,
    fontSize: 32,
    fontWeight: '800',
    marginTop: 8,
  },
  visits: {
    textAlign: 'center',
    color: colors.blue,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
  },
  mood: {
    alignSelf: 'center',
    color: colors.blue,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 20,
    transform: [{ rotate: '-6deg' }],
    borderBottomWidth: 3,
    borderColor: colors.blue,
  },
  illustration: { alignSelf: 'center', width: 252, height: 252, marginVertical: 10 },
  details: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.ink,
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
    paddingVertical: 15,
  },
  memo: { color: colors.ink, fontSize: 17, lineHeight: 27, marginVertical: 18 },
  actions: { marginTop: 'auto', paddingTop: 24, gap: 8 },
  actionError: {
    color: colors.red,
    fontSize: 14,
    textAlign: 'center',
  },
  shareButton: {
    alignItems: 'center',
    borderColor: colors.blue,
    borderWidth: 2,
    borderRadius: 12,
    padding: 13,
  },
  shareButtonText: { color: colors.blue, fontSize: 20, fontWeight: '700' },
  homeButton: {
    alignItems: 'center',
    backgroundColor: colors.fill,
    borderRadius: 12,
    padding: 14,
  },
  homeText: { color: 'white', fontSize: 18, fontWeight: '700' },
  deleteButton: { alignItems: 'center', padding: 12 },
  deleteButtonText: {
    color: colors.red,
    fontSize: 16,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.75,
  },
  errorMessage: {
    color: colors.muted,
    fontSize: 16,
    textAlign: 'center',
  },
  outlineButton: {
    borderColor: colors.blue,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 20,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  outlineButtonText: {
    color: colors.blue,
    fontWeight: '700',
  },
}));
