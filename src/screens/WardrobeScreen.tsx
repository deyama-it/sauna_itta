import { codeError } from '../utils/inputLimits';
import { SettingsIcon } from '../components/SettingsIcon';
import { useState } from 'react';
import { unlockedCount, available, goals, progress, redeem } from '../utils/unlocks';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { HatImage } from '../components/HatImage';
import { themedStyles, useSettings } from '../components/SettingsProvider';
import { moodImages, patterns, type Pattern } from '../constants/appearance';

export function WardrobeScreen() {
  const { pattern, update, error, saving, total, extras, showReward, colors } = useSettings();
  const styles = useStyles();
  const keys = Object.keys(patterns) as Pattern[];
  const count = unlockedCount(total, extras);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [checking, setChecking] = useState(false);

  const invalidCode = codeError(code);
  const feedback = invalidCode || message;
  const disabled = checking || saving || !code || !!invalidCode;

  async function submit() {
    if (disabled) return;
    setChecking(true);
    setMessage('');
    setCode('');
    try {
      const key = await redeem(code);
      if (!key) setMessage('コードが違います。もう一度お試しください。');
      else if (extras.includes(key)) setMessage('このデザインは解放済みです。');
      else if (await update({ extras: [...extras, key] })) showReward(key);
      else setMessage('保存できませんでした。もう一度お試しください。');
    } catch {
      setMessage('コードを確認できません。HTTPSまたはlocalhostで開いてください。');
    } finally {
      setChecking(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.preview}>
        <HatImage source={moodImages.good} style={{ width: 112, height: 112 }} />
        <View style={{ flexShrink: 1 }}>
          <Text style={styles.progress}>着用中</Text>
          <Text style={styles.label}>{patterns[pattern]}</Text>
        </View>
      </View>
      {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      <View style={styles.summary}>
        <Text style={styles.heading}>ハットさんの模様</Text>
        <Text style={styles.label}>{count} / {keys.length} 種類</Text>
      </View>
      <View style={styles.track}>
        <View style={{ height: 7, width: `${100 * count / keys.length}%`, backgroundColor: '#fe9b26' }} />
      </View>
      <Text style={styles.progress}>{progress(total, extras)}</Text>
      <View style={styles.grid}>
        {keys.map((key) => {
          const selected = pattern === key;
          const locked = !available(key, total, extras);
          const wide = goals[key] === null;
          const label = locked ? (goals[key] === null ? '秘密のコード' : `${goals[key]}回で解放`) : patterns[key];
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={locked ? `未解放、${label}` : label}
              accessibilityState={{ selected }}
              disabled={saving || locked}
              onPress={() => update({ pattern: key })}
              style={[styles.tile, wide && styles.wide, locked && styles.locked, selected && styles.activeTile]}
            >
              {locked ? <SettingsIcon name="lock" /> :
                <HatImage source={moodImages.normal} preview={key} style={styles.hat} />}
              <Text style={[styles.label, locked && styles.muted]}>{label}</Text>
              {selected && <Text style={styles.tick}>✓</Text>}
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.heading}>秘密のコード</Text>
      <View style={styles.row}>
        <TextInput
          accessibilityLabel="秘密のコード"
          autoCapitalize="none" autoCorrect={false} autoComplete="off"
          placeholder="半角英数字30文字まで" placeholderTextColor={colors.muted}
          style={styles.input} value={code} editable={!checking}
          onChangeText={value => { setCode(value); setMessage(''); }}
          onSubmitEditing={submit}
        />
        <Pressable accessibilityRole="button" onPress={submit}
          disabled={disabled}
          style={[styles.submit, disabled && styles.dim]}>
          <Text style={[styles.label, styles.white]}>解放する</Text>
        </Pressable>
      </View>
      {!!feedback && <Text accessibilityRole="alert" style={styles.error}>{feedback}</Text>}
      <Text style={styles.note}>変更はこのブラウザに自動で保存されます。</Text>
    </ScrollView>
  );
}

const useStyles = themedStyles((colors) => StyleSheet.create({
  content: { paddingHorizontal: 16, paddingBottom: 48 },
  heading: { fontSize: 18, fontWeight: '800', color: colors.ink, marginTop: 24, marginBottom: 12 },
  preview: { backgroundColor: colors.blue + '12', borderRadius: 22, padding: 8, flexDirection: 'row', gap: 16, justifyContent: 'center', alignItems: 'center' },
  summary: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline' },
  track: { overflow: 'hidden', backgroundColor: colors.ink + '18', borderRadius: 6, marginBottom: 10 },
  label: { color: colors.ink, fontSize: 13, flexShrink: 1, fontWeight: '700', textAlign: 'center' },
  white: { color: 'white' },
  row: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, minWidth: 0, fontSize: 16, color: colors.ink, borderColor: colors.muted, borderWidth: 1, borderRadius: 10, padding: 12 },
  submit: { backgroundColor: colors.fill, borderRadius: 10, padding: 14 },
  dim: { opacity: 0.6 },
  muted: { color: colors.muted, fontSize: 12 },
  locked: { backgroundColor: colors.ink + '0b' },
  progress: { color: colors.blue, fontSize: 15, fontWeight: '700', marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, columnGap: '2%' },
  tile: { width: '32%', justifyContent: 'center', alignItems: 'center', minHeight: 98, paddingVertical: 4, gap: 4, borderWidth: 2, borderColor: 'transparent', borderRadius: 14 },
  wide: { width: '49%', minHeight: 64, flexDirection: 'row', flexWrap: 'wrap' },
  activeTile: { borderColor: colors.blue },
  hat: { width: 64, height: 64 },
  tick: { position: 'absolute', right: 6, top: 3, color: colors.blue, fontWeight: '800', fontSize: 18 },
  note: { color: colors.muted, fontSize: 13, marginTop: 24 },
  error: { color: colors.red, marginTop: 12 },
}));
