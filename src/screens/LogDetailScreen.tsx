import { colors, moodImages } from '../constants/appearance';
import { displayDate } from '../utils/displayDate';
import { useCallback, useLayoutEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Alert,
  Image,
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

export const LogDetailScreen = ({ navigation, route }: Props) => {
  const [log, setLog] = useState<SaunaLog>();
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string>();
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
  }, [navigation, log, errorMessage, isLoading, isDeleting]);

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
        <ActivityIndicator color={colors.blue} size="large" />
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

  const details = [setCount?.label, saunaType?.label].filter(Boolean).join(' / ');

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.date}>{displayDate(log.date)}</Text>
      <Text style={styles.facilityName}>{log.facilityName}</Text>
      <Text style={styles.mood}>{mood?.label}</Text>
      <Image style={styles.illustration} source={moodImages[log.mood]} />
      {details ? <Text style={styles.details}>{details}</Text> : null}
      {log.memo ? <Text style={styles.memo}>{log.memo}</Text> : null}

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
  content: { padding: 20, paddingBottom: 36, flexGrow: 1 },
  edit: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  editText: { color: colors.blue, fontWeight: '700', fontSize: 16 },
  date: { color: colors.ink, textAlign: 'center', fontSize: 17 },
  facilityName: {
    textAlign: 'center',
    color: colors.ink,
    fontSize: 32,
    fontWeight: '800',
    marginTop: 8,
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
});
