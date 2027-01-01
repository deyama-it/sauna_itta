import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { displayDate } from '../utils/displayDate';
import { localToday, monthGrid, shiftMonth, visitDateError } from '../utils/visitDate';
import { themedStyles } from './SettingsProvider';

type Props = { value: string; error?: string; onChange: (date: string) => void };

export function VisitDateField({ value, error, onChange }: Props) {
  const styles = useStyles();
  const [month, setMonth] = useState<string>();
  const today = localToday();
  const lastMonth = today.slice(0, 7);
  const choose = (date: string) => {
    onChange(date);
    setMonth(undefined);
  };

  function arrow(label: string, symbol: string, offset: number) {
    if (!month) return null;
    const target = shiftMonth(month, offset);
    const disabled = target < '0001-01' || target > lastMonth;
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label}
        disabled={disabled} onPress={() => setMonth(target)} style={styles.cell}>
        <Text style={[styles.arrow, disabled && styles.disabled]}>{symbol}</Text>
      </Pressable>
    );
  }

  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: !!month }}
        accessibilityLabel={`日付：${displayDate(value)}`}
        style={[styles.field, !!error && styles.invalid]}
        onPress={() => setMonth(month ? undefined : error ? lastMonth : value.slice(0, 7))}>
        <Text style={styles.value}>{displayDate(value)}</Text>
        <Text style={styles.action}>{month ? '閉じる' : '変更'}</Text>
      </Pressable>
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      {month && (
        <View style={styles.calendar}>
          <View style={styles.header}>
            {arrow('前年', '«', -12)}
            {arrow('前月', '‹', -1)}
            <Text accessibilityLiveRegion="polite" style={styles.title}>
              {month.slice(0, 4)}年{Number(month.slice(5))}月
            </Text>
            {arrow('翌月', '›', 1)}
            {arrow('翌年', '»', 12)}
          </View>
          <View style={styles.grid}>
            {Array.from('日月火水木金土', day => (
              <Text key={day} style={styles.weekday}>{day}</Text>
            ))}
            {monthGrid(month).map((date, index) => {
              if (!date) return <View key={index} style={styles.cell} />;
              const selected = date === value;
              const disabled = date > today;
              return (
                <Pressable key={date} accessibilityRole="button" accessibilityLabel={displayDate(date)}
                  accessibilityState={{ selected, disabled }} disabled={disabled}
                  style={styles.cell} onPress={() => choose(date)}>
                  <Text style={[styles.day, date === today && styles.today,
                    selected && styles.selected, disabled && styles.disabled]}>
                    {Number(date.slice(8))}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable accessibilityRole="button" style={styles.shortcut} onPress={() => choose(localToday())}>
            <Text style={styles.action}>今日を選ぶ</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(c => StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderBottomWidth: 1.5, borderColor: c.ink, paddingHorizontal: 4, minHeight: 44 },
  value: { fontSize: 18, fontWeight: '600', color: c.ink, flexShrink: 1 },
  action: { color: c.blue, fontWeight: '700', fontSize: 15 },
  invalid: { borderColor: c.red },
  error: { color: c.red, marginTop: 6, fontSize: 14 },
  calendar: { marginTop: 8, paddingHorizontal: 6, borderRadius: 16, backgroundColor: c.blue + '0c' },
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, fontWeight: '800', textAlign: 'center', color: c.ink, fontSize: 16 },
  arrow: { fontSize: 26, color: c.blue },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: '14.2857%', color: c.muted, textAlign: 'center', paddingVertical: 5 },
  cell: { width: '14.2857%', height: 44, alignItems: 'center', justifyContent: 'center' },
  day: { color: c.ink, textAlign: 'center', fontSize: 16, fontWeight: '600',
    width: 36, lineHeight: 34, borderRadius: 18, borderWidth: 1, borderColor: 'transparent' },
  today: { borderColor: c.blue, color: c.blue },
  selected: { backgroundColor: c.fill, borderColor: c.fill, color: '#fff' },
  disabled: { opacity: 0.35 },
  shortcut: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
}));
