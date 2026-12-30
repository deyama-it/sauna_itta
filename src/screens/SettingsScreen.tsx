import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HatImage } from '../components/HatImage';
import { themedStyles, useSettings } from '../components/SettingsProvider';
import { moodImages, patterns, type Pattern } from '../constants/appearance';

export function SettingsScreen() {
  const { dark, pattern, update, error, saving } = useSettings();
  const styles = useStyles();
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
          <View style={styles.grid}>
            {(Object.keys(patterns) as Pattern[]).map((key) => {
              const selected = pattern === key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={patterns[key]}
                  accessibilityState={{ selected }}
                  disabled={saving}
                  onPress={() => update({ pattern: key })}
                  style={[styles.tile, selected && styles.activeTile]}
                >
                  <HatImage source={moodImages.normal} preview={key} style={styles.hat} />
                  <Text style={styles.label}>{patterns[key]}</Text>
                  {selected && <Text style={styles.tick}>✓</Text>}
                </Pressable>
              );
            })}
          </View>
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, columnGap: '2%' },
  tile: { width: '32%', alignItems: 'center', paddingVertical: 12, borderWidth: 2, borderColor: 'transparent', borderRadius: 14 },
  activeTile: { borderColor: colors.blue },
  hat: { width: 84, height: 84, marginBottom: 6 },
  tick: { position: 'absolute', right: 6, top: 3, color: colors.blue, fontWeight: '800', fontSize: 18 },
  note: { color: colors.muted, fontSize: 13, marginTop: 24 },
  error: { color: colors.red, marginTop: 12 },
}));
