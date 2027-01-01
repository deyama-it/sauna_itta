import { useEffect, useRef } from 'react';
import { Animated, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useIsFocused } from '@react-navigation/native';
import { expo } from '../../app.json';
import { HatImage } from '../components/HatImage';
import { SettingsIcon, type IconName } from '../components/SettingsIcon';
import { themedStyles, useSettings } from '../components/SettingsProvider';
import { moodImages, patterns, type Pattern } from '../constants/appearance';
import type { RootStackParamList } from '../navigation/types';
import { displayModes, type DisplayMode } from '../utils/displayMode';
import { unlockedCount } from '../utils/unlocks';

const contact = 'https://www.deyama-it.com/contact';
const repo = 'https://github.com/deyama-it/sauna_itta';

type RowProps = { icon: IconName; label: string; detail?: string } &
  ({ url: string } | { open: () => void });

function Row(props: RowProps) {
  const styles = useStyles();
  const external = 'url' in props;
  const content = <>
    <SettingsIcon name={props.icon} />
    <Text style={styles.label}>{props.label}</Text>
    {props.detail && <Text style={styles.detail}>{props.detail}</Text>}
    <Text style={styles.arrow}>{external ? '↗' : '›'}</Text>
  </>;
  if (external && Platform.OS === 'web') {
    return (
      <a href={props.url} target="_blank" rel="noopener noreferrer"
        style={{ textDecoration: 'none', display: 'block' }}>
        <View style={styles.row}>{content}</View>
      </a>
    );
  }
  return (
    <Pressable accessibilityRole={external ? 'link' : 'button'} accessibilityLabel={props.label}
      onPress={() => external ? Linking.openURL(props.url) : props.open()} style={styles.row}>
      {content}
    </Pressable>
  );
}

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export function SettingsScreen({ navigation }: Props) {
  const styles = useStyles();
  const { mode, total, extras, error } = useSettings();
  const keys = Object.keys(patterns) as Pattern[];
  const count = unlockedCount(total, extras);
  const focused = useIsFocused();
  const menu = useRef<React.ComponentRef<typeof SafeAreaView>>(null);
  const closeButton = useRef<React.ComponentRef<typeof Pressable>>(null);
  const slide = useRef(new Animated.Value(374)).current;

  useEffect(() => {
    if (!focused) return;
    const web = Platform.OS === 'web';
    const reduced = web && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animation = Animated.timing(slide, {
      toValue: 0, duration: reduced ? 0 : 220, useNativeDriver: !web,
    });
    animation.start();
    if (!web) return () => animation.stop();

    // The close button starts offscreen. Focusing it must not pan the mobile viewport.
    const frame = requestAnimationFrame(() => {
      const button = closeButton.current;
      if (button instanceof HTMLElement) button.focus({ preventScroll: true });
    });
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        navigation.goBack();
        return;
      }
      if (event.key !== 'Tab' || !(menu.current instanceof HTMLElement)) return;
      const items = Array.from(menu.current.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), [tabindex="0"]',
      )).filter(item => item.tabIndex >= 0 && item.getClientRects().length);
      if (!items.length) return;
      const index = items.findIndex(item => item === document.activeElement);
      const next = index < 0 ? 0 : (index + (event.shiftKey ? -1 : 1) + items.length) % items.length;
      event.preventDefault();
      items[next].focus();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      animation.stop();
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [focused, navigation, slide]);

  return (
    <View style={styles.overlay}>
      <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => navigation.goBack()} />
      <Animated.View style={[styles.drawer, { transform: [{ translateX: slide }] }]}>
        <SafeAreaView ref={menu} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.menu}>
            <View style={styles.header}>
              <Text accessibilityRole="header" style={styles.title}>設定</Text>
              <Pressable ref={closeButton} accessibilityRole="button" accessibilityLabel="設定を閉じる"
                style={styles.close} onPress={() => navigation.goBack()}>
                <Text style={styles.title}>×</Text>
              </Pressable>
            </View>
            {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
            <HatImage source={moodImages.good} style={styles.hat} />
            <Row icon="light" label="表示モード" detail={mode === 'system' ? 'OS連動' : displayModes[mode]}
              open={() => navigation.navigate('DisplayMode')} />
            {Platform.OS === 'web' && <Row icon="hat" label="着せ替え" detail={`${count} / ${keys.length}`}
              open={() => navigation.navigate('Wardrobe')} />}
            <Row icon="info" label="このアプリについて" open={() => navigation.navigate('About')} />
            <Row icon="mail" label="ご意見・ご要望はこちら" url={contact} />
            <Text style={styles.footer}>サウナ行った　v{expo.version}{'\n'}© 2027 Deyama IT Office</Text>
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    </View>
  );
}

export function DisplayModeScreen() {
  const { mode, update, saving, error } = useSettings();
  const styles = useStyles();
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <HatImage source={moodImages.good} style={[styles.hat, { marginVertical: 38 }]} />
      {(Object.keys(displayModes) as DisplayMode[]).map(key => (
        <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: mode === key }}
          disabled={saving} onPress={() => update({ mode: key })}
          style={[styles.row, styles.option, mode === key && styles.selected]}>
          <SettingsIcon name={key} />
          <Text style={styles.label}>{displayModes[key]}</Text>
          {mode === key && <Text style={styles.arrow}>✓</Text>}
        </Pressable>
      ))}
      {error && <Text accessibilityRole="alert" style={styles.body}>{error}</Text>}
      <Text style={styles.body}>「OSに合わせる」を選ぶと、端末の設定に合わせてライトモードとダークモードが切り替わります。</Text>
    </ScrollView>
  );
}

export function AboutScreen() {
  const styles = useStyles();
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <HatImage source={moodImages.good} style={[styles.hat, { width: 110, height: 110 }]} />
      <Text style={styles.title}>サウナ行った　v{expo.version}</Text>
      <Text style={[styles.body, { textAlign: 'center' }]}>サウナ記録をがんばらない。{'\n'}開発　出山IT事務所</Text>
      <Text style={styles.heading}>動作環境</Text>
      <Text style={styles.body}>スマホやPCのブラウザで利用できます。{'\n'}表示確認済み：PC版 Chrome（スマホ幅・PC幅）</Text>
      <Text style={styles.heading}>記録の保存について</Text>
      <Text style={[styles.body, styles.note]}>記録と設定はこのブラウザに保存されます。端末間の同期やバックアップはありません。サイトデータを消すと記録と設定も消えます。</Text>
      <Text style={styles.heading}>ライセンス</Text>
      <Text style={styles.body}>コードと技術文書はMITライセンスです。イラストやロゴには別の利用条件があります。</Text>
      <Row icon="info" label="MITライセンス" url={repo + '/blob/web-app/LICENSE'} />
      <Row icon="hat" label="画像素材とブランドの利用条件" url={repo + '/blob/web-app/ASSETS_LICENSE.md'} />
      <Row icon="github" label="GitHubで見る" url={repo} />
    </ScrollView>
  );
}

const useStyles = themedStyles(c => StyleSheet.create({
  overlay: { flex: 1, overflow: 'hidden', backgroundColor: '#06163575', alignItems: 'flex-end' },
  drawer: { width: '87%', maxWidth: 374, flex: 1, backgroundColor: c.paper },
  menu: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 26 },
  header: { height: 66, justifyContent: 'center', alignItems: 'center' },
  close: { position: 'absolute', right: 0, width: 46, height: 46, justifyContent: 'center' },
  title: { fontWeight: '800', fontSize: 20, textAlign: 'center', color: c.ink },
  hat: { width: 142, height: 142, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 72,
    borderBottomColor: c.ink + '26', borderBottomWidth: 1 },
  label: { flex: 1, fontWeight: '700', fontSize: 16, color: c.ink },
  detail: { color: c.muted, fontSize: 13 },
  arrow: { color: c.blue, fontSize: 22, fontWeight: '700' },
  error: { color: c.red, fontSize: 14, lineHeight: 22, marginBottom: 8 },
  footer: { color: c.muted, fontSize: 12, lineHeight: 24, textAlign: 'center', marginTop: 'auto', paddingTop: 36 },
  content: { paddingHorizontal: 22, paddingBottom: 36 },
  option: { paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: c.ink + '26', marginBottom: 8 },
  selected: { backgroundColor: c.blue + '12', borderColor: c.blue, borderBottomColor: c.blue, borderWidth: 2, borderBottomWidth: 2 },
  heading: { color: c.ink, fontSize: 18, fontWeight: '800', marginTop: 20 },
  body: { color: c.ink, fontSize: 14, lineHeight: 25, marginVertical: 10 },
  note: { backgroundColor: c.blue + '12', borderRadius: 15, padding: 14 },
}));
