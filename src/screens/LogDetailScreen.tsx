import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Alert,
  Linking,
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
  getSaunaLogById,
} from '../storage/saunaLogStorage';
import type { SaunaLog } from '../types/saunaLog';
import { generateXPostText } from '../utils/generateXPostText';

type Props = NativeStackScreenProps<RootStackParamList, 'LogDetail'>;

const DetailItem = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.detailItem}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);

export const LogDetailScreen = ({ navigation, route }: Props) => {
  const [log, setLog] = useState<SaunaLog>();
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string>();
  const [actionError, setActionError] = useState<string>();
  const [isDeleting, setIsDeleting] = useState(false);

  const loadLog = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(undefined);

    try {
      const storedLog = await getSaunaLogById(route.params.logId);

      if (!storedLog) {
        setErrorMessage('この記録は見つかりませんでした。');
        return;
      }

      setLog(storedLog);
    } catch {
      setErrorMessage('記録を読み込めませんでした。');
    } finally {
      setIsLoading(false);
    }
  }, [route.params.logId]);

  useFocusEffect(
    useCallback(() => {
      void loadLog();
    }, [loadLog]),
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

    const message = generateXPostText(log);
    setActionError(undefined);

    try {
      if (Platform.OS === 'web') {
        const query = new URLSearchParams({ text: message });
        await Linking.openURL(`https://twitter.com/intent/tweet?${query}`);
      } else {
        await Share.share({ message });
      }
    } catch {
      if (Platform.OS === 'web') {
        setActionError('Xの投稿画面を開けませんでした。もう一度お試しください。');
      } else {
        Alert.alert('共有画面を開けませんでした', 'もう一度お試しください。');
      }
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#c96f45" size="large" />
      </View>
    );
  }

  if (!log || errorMessage) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorMessage}>{errorMessage}</Text>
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

  const mood = moodOptions.find((option) => option.value === log.mood);
  const setCount = setCountOptions.find(
    (option) => option.value === log.setCount,
  );
  const saunaType = saunaTypeOptions.find(
    (option) => option.value === log.saunaType,
  );

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.date}>{log.date.replaceAll('-', '/')}</Text>
      <Text style={styles.facilityName}>{log.facilityName}</Text>
      <Text style={styles.mood}>
        {mood?.icon} {mood?.label}
      </Text>

      <View style={styles.details}>
        {setCount ? (
          <DetailItem label="セット数" value={setCount.label} />
        ) : null}
        {saunaType ? (
          <DetailItem label="サウナの種類" value={saunaType.label} />
        ) : null}
        {log.memo ? <DetailItem label="メモ" value={log.memo} /> : null}
      </View>

      <View style={styles.actions}>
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
          <Text style={styles.shareButtonText}>Xに投稿する</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            navigation.navigate('EditLog', { logId: route.params.logId })
          }
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.primaryButtonText}>編集する</Text>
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

const styles = StyleSheet.create({
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    padding: 24,
    paddingBottom: 48,
  },
  date: {
    color: '#7b827d',
    fontSize: 15,
  },
  facilityName: {
    color: '#2f3a34',
    fontSize: 28,
    fontWeight: '700',
    marginTop: 10,
  },
  mood: {
    color: '#3f4943',
    fontSize: 22,
    marginTop: 20,
  },
  details: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    marginTop: 28,
    padding: 20,
  },
  detailItem: {
    marginBottom: 20,
  },
  detailLabel: {
    color: '#7b827d',
    fontSize: 13,
    marginBottom: 6,
  },
  detailValue: {
    color: '#2f3a34',
    fontSize: 17,
    lineHeight: 25,
  },
  actions: {
    gap: 12,
    marginTop: 32,
  },
  actionError: {
    color: '#bd3d3d',
    fontSize: 14,
    textAlign: 'center',
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#c96f45',
    borderRadius: 14,
    padding: 16,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  shareButton: {
    alignItems: 'center',
    backgroundColor: '#2f3a34',
    borderRadius: 14,
    padding: 16,
  },
  shareButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  deleteButton: {
    alignItems: 'center',
    borderColor: '#bd3d3d',
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  deleteButtonText: {
    color: '#bd3d3d',
    fontSize: 16,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.75,
  },
  errorMessage: {
    color: '#667069',
    fontSize: 16,
    textAlign: 'center',
  },
  outlineButton: {
    borderColor: '#c96f45',
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 20,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  outlineButtonText: {
    color: '#c96f45',
    fontWeight: '700',
  },
});
