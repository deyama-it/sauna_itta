import { useState } from 'react';
import { available, goals, progress, redeem } from '../utils/unlocks';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { HatImage } from '../components/HatImage';
import { themedStyles, useSettings } from '../components/SettingsProvider';
import { moodImages, patterns, type Pattern } from '../constants/appearance';

export function SettingsScreen() {
  const { dark, pattern, update, error, saving, total, extras, showReward, colors } = useSettings();
  const styles = useStyles();
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [checking, setChecking] = useState(false);

  async function submit() {
    if (!code.trim() || checking || saving) return;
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
      <Text style={styles.heading}>表示モード</Text>
      <View style={styles.modes}>
        {['ライト', 'ダーク'].map((label, index) => {
          const selected = dark === (index === 1);
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              disabled={saving}
              onPress={() => update({ dark: index === 1 })}
              style={[styles.mode, selected && styles.activeMode]}
            >
              <Text style={[styles.label, selected && styles.white]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      {Platform.OS === 'web' && (
        <>
          <Text style={styles.heading}>ハットさんの模様</Text>
          <Text style={styles.progress}>{progress(total, extras)}</Text>
          <View style={styles.grid}>
            {(Object.keys(patterns) as Pattern[]).map((key) => {
              const selected = pattern === key;
              const locked = !available(key, total, extras);
              const wide = key === 'paw' || key === 'spring' || goals[key] === null;
              const label = locked ? (goals[key] === null ? '秘密のコード' : `${goals[key]}回で解放`) : patterns[key];
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={locked ? `未解放、${label}` : label}
                  accessibilityState={{ selected }}
                  disabled={saving || locked}
                  onPress={() => update({ pattern: key })}
                  style={[styles.tile, wide && styles.wide, selected && styles.activeTile]}
                >
                  {locked ? <Text style={styles.lock}>🔒</Text> :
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
              placeholder="コードを入力" placeholderTextColor={colors.muted}
              style={styles.input} value={code} editable={!checking}
              onChangeText={value => { setCode(value); setMessage(''); }}
              onSubmitEditing={submit}
            />
            <Pressable accessibilityRole="button" onPress={submit}
              disabled={checking || saving || !code.trim()}
              style={[styles.submit, !code.trim() && styles.dim]}>
              <Text style={[styles.label, styles.white]}>解放する</Text>
            </Pressable>
          </View>
          {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
        </>
      )}
      <Text style={styles.note}>変更はこの{Platform.OS === 'web' ? 'ブラウザ' : '端末'}に自動で保存されます。</Text>
    </ScrollView>
  );
}

const useStyles = themedStyles((colors) => StyleSheet.create({
  content: { paddingHorizontal: 16, paddingBottom: 48 },
  heading: { fontSize: 18, fontWeight: '800', color: colors.ink, marginTop: 24, marginBottom: 12 },
  modes: { flexDirection: 'row', borderWidth: 1, borderRadius: 10, overflow: 'hidden', borderColor: colors.blue },
  mode: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  activeMode: { backgroundColor: colors.fill },
  label: { color: colors.ink, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  white: { color: 'white' },
  row: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, minWidth: 0, fontSize: 16, color: colors.ink, borderColor: colors.muted, borderWidth: 1, borderRadius: 10, padding: 12 },
  submit: { backgroundColor: colors.fill, borderRadius: 10, padding: 14 },
  dim: { opacity: 0.6 },
  muted: { color: colors.muted, fontSize: 12 },
  lock: { height: 84, lineHeight: 84, fontSize: 28, marginBottom: 6 },
  progress: { color: colors.blue, fontSize: 15, fontWeight: '700', marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, columnGap: '2%' },
  tile: { width: '32%', alignItems: 'center', paddingVertical: 12, borderWidth: 2, borderColor: 'transparent', borderRadius: 14 },
  wide: { width: '49%' },
  activeTile: { borderColor: colors.blue },
  hat: { width: 84, height: 84, marginBottom: 6 },
  tick: { position: 'absolute', right: 6, top: 3, color: colors.blue, fontWeight: '800', fontSize: 18 },
  note: { color: colors.muted, fontSize: 13, marginTop: 24 },
  error: { color: colors.red, marginTop: 12 },
}));
