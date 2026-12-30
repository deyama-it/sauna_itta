import { FacilityField } from './FacilityField';
import { HatImage } from '../components/HatImage';
import { themedStyles, useSettings } from '../components/SettingsProvider';
import { moodImages } from '../constants/appearance';
import { displayDate } from '../utils/displayDate';
import { useState } from 'react';
import { Picker } from '@react-native-picker/picker';
import {
  KeyboardAvoidingView,
  useWindowDimensions,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  moodOptions,
  saunaTypeOptions,
  setCountOptions,
} from '../constants/saunaOptions';
import type {
  SaunaLogInput,
  SaunaMood,
  SaunaType,
  SetCount,
} from '../types/saunaLog';

type Props = {
  initialValues?: Partial<SaunaLogInput>;
  submitLabel: string;
  onSubmit: (input: SaunaLogInput) => Promise<void>;
};

const getToday = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const SaunaLogForm = ({
  initialValues,
  submitLabel,
  onSubmit,
}: Props) => {
  const styles = useStyles();
  const { colors, dark } = useSettings();
  const { width } = useWindowDimensions();
  const iconSize = Math.min(74, Math.floor((width - 36) / 5));
  const [editingDate, setEditingDate] = useState(false);
  const [date, setDate] = useState(initialValues?.date ?? getToday());
  const [facilityName, setFacilityName] = useState(
    initialValues?.facilityName ?? '',
  );
  const [mood, setMood] = useState<SaunaMood | undefined>(
    initialValues?.mood,
  );
  const [setCount, setSetCount] = useState<SetCount | undefined>(
    initialValues?.setCount,
  );
  const [saunaType, setSaunaType] = useState<SaunaType | undefined>(
    initialValues?.saunaType,
  );
  const [memo, setMemo] = useState(initialValues?.memo ?? '');
  const [dateError, setDateError] = useState<string>();
  const [facilityError, setFacilityError] = useState<string>();
  const [moodError, setMoodError] = useState<string>();
  const [submitError, setSubmitError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    const normalizedDate = date.trim();
    const normalizedFacilityName = facilityName.trim();
    const nextDateError = normalizedDate ? undefined : '日付を入力してください';
    const nextFacilityError = normalizedFacilityName
      ? undefined
      : '施設名を入力してください';
    const nextMoodError = mood ? undefined : 'ととのい度を選んでください';

    setDateError(nextDateError);
    setFacilityError(nextFacilityError);
    setMoodError(nextMoodError);
    setSubmitError(undefined);

    if (nextDateError || nextFacilityError || nextMoodError || !mood) {
      return;
    }

    setIsSubmitting(true);

    try {
      await onSubmit({
        date: normalizedDate,
        facilityName: normalizedFacilityName,
        mood,
        setCount,
        saunaType,
        memo: memo.trim() || undefined,
      });
    } catch {
      setSubmitError('保存できませんでした。もう一度お試しください。');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={96}
      style={styles.flex}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.field}>
          <Text style={styles.label}>日付</Text>
          <TextInput
            accessibilityLabel="日付"
            autoCapitalize="none"
            onChangeText={(value) => {
              setDate(value);
              if (dateError) {
                setDateError(undefined);
              }
            }}
            placeholderTextColor={colors.muted}
            placeholder="2026-06-06"
            style={[styles.textInput, dateError && styles.inputError]}
            onFocus={() => setEditingDate(true)}
            onBlur={() => setEditingDate(false)}
            selectTextOnFocus
            value={editingDate ? date : displayDate(date)}
          />
          {!editingDate && !dateError && (
            <Text pointerEvents="none" aria-hidden style={styles.pencil}>✎</Text>
          )}
          {dateError ? (
            <Text style={styles.errorText}>{dateError}</Text>
          ) : null}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>施設名</Text>
          <FacilityField
            accessibilityLabel="施設名"
            autoCorrect={false}
            onChangeText={(value) => {
              setFacilityName(value);
              if (facilityError) {
                setFacilityError(undefined);
              }
            }}
            placeholder="〇〇温泉"
            placeholderTextColor={dark ? colors.muted : '#929BA9'}
            style={[styles.textInput, facilityError && styles.inputError]}
            value={facilityName}
          />
          {facilityError ? (
            <Text style={styles.errorText}>{facilityError}</Text>
          ) : null}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>ととのい度</Text>
          <View style={styles.moodOptions}>
            {moodOptions.map((option) => {
              const isSelected = mood === option.value;

              return (
                <Pressable
                  accessibilityLabel={option.label}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  key={option.value}
                  onPress={() => {
                    setMood(option.value);
                    setMoodError(undefined);
                  }}
                  style={styles.moodButton}
                >
                  <HatImage
                    source={moodImages[option.value]}
                    style={[
                      { width: iconSize, height: iconSize, borderRadius: iconSize / 2 },
                      isSelected && styles.highlight,
                    ]}
                  />
                  <Text
                    style={[
                      styles.moodLabel,
                      width < 350 && styles.compactLabel,
                      isSelected && styles.moodLabelSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {moodError ? (
            <Text style={styles.errorText}>{moodError}</Text>
          ) : null}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>セット数</Text>
          <View style={styles.segments}>
            {setCountOptions.map(({ value, label }, index) => {
              const selected = setCount === value;
              return (
                <Pressable
                  key={value}
                  accessibilityLabel={label}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityHint="もう一度押すと選択を解除します"
                  onPress={() => setSetCount(selected ? undefined : value)}
                  style={[
                    styles.segment,
                    index > 0 && styles.divider,
                    value === 'unknown' && styles.wide,
                    selected && styles.selected,
                  ]}
                >
                  <Text style={[
                    styles.count,
                    (value === 'unknown' || value === '5_or_more') && styles.small,
                    selected && styles.selectedText,
                  ]}>
                    {label.replace('セット', '')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>サウナの種類</Text>
          <View style={styles.pickerContainer}>
            <Picker
              itemStyle={{ color: colors.ink }}
              accessibilityLabel="サウナの種類"
              onValueChange={(value) =>
                setSaunaType(value ? (value as SaunaType) : undefined)
              }
              selectedValue={saunaType ?? ''}
              style={Platform.OS === 'web' ? styles.webPicker : undefined}
            >
              <Picker.Item label="選択しない" value="" />
              {saunaTypeOptions.map((option) => (
                <Picker.Item
                  key={option.value}
                  label={option.label}
                  value={option.value}
                />
              ))}
            </Picker>
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>ひとことメモ</Text>
          <TextInput
            accessibilityLabel="ひとことメモ"
            multiline
            onChangeText={setMemo}
            placeholderTextColor={colors.muted}
            placeholder="書かなくてもOK"
            style={[styles.textInput, styles.memoInput]}
            textAlignVertical="top"
            value={memo}
          />
        </View>

        {submitError ? (
          <Text style={styles.submitError}>{submitError}</Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={isSubmitting}
          onPress={() => void handleSubmit()}
          style={({ pressed }) => [
            styles.submitButton,
            (pressed || isSubmitting) && styles.submitButtonPressed,
          ]}
        >
          <Text style={styles.submitButtonText}>
            {isSubmitting ? '保存中...' : submitLabel}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const useStyles = themedStyles((colors) => StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 40 },
  field: { marginBottom: 18 },
  label: { color: colors.ink, fontSize: 16, fontWeight: '800', marginBottom: 5 },
  textInput: {
    borderBottomWidth: 1.5,
    borderColor: colors.ink,
    color: colors.ink,
    fontSize: 18,
    fontWeight: '600',
    minHeight: 44,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  pencil: { position: 'absolute', right: 6, bottom: 8, color: colors.red, fontSize: 24 },
  inputError: { borderColor: colors.red },
  errorText: { color: colors.red, fontSize: 13, marginTop: 5 },
  moodOptions: { flexDirection: 'row', marginTop: 4 },
  moodButton: { alignItems: 'center', flex: 1, minWidth: 0 },
  highlight: { backgroundColor: colors.peach },
  moodLabel: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 3,
    paddingBottom: 4,
    borderBottomWidth: 3,
    borderColor: 'transparent',
  },
  compactLabel: { fontSize: 11 },
  moodLabelSelected: { borderColor: colors.red },
  segments: {
    flexDirection: 'row',
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: 8,
    overflow: 'hidden',
  },
  segment: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  divider: { borderLeftWidth: 1, borderColor: colors.ink },
  wide: { flex: 2 },
  selected: { backgroundColor: colors.fill },
  count: { fontSize: 18, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  small: { fontSize: 13 },
  selectedText: { color: 'white' },
  pickerContainer: {
    borderColor: colors.ink,
    borderRadius: 8,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  webPicker: {
    backgroundColor: colors.paper,
    borderWidth: 0,
    color: colors.ink,
    fontSize: 16,
    fontWeight: '600',
    minHeight: 44,
    paddingHorizontal: 10,
    width: '100%',
  },
  memoInput: {
    minHeight: 84,
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: '400',
  },
  submitError: { color: colors.red, marginBottom: 12, textAlign: 'center' },
  submitButton: {
    alignItems: 'center',
    backgroundColor: colors.fill,
    borderRadius: 12,
    padding: 15,
  },
  submitButtonPressed: { opacity: 0.75 },
  submitButtonText: { color: 'white', fontSize: 20, fontWeight: '700' },
}));
