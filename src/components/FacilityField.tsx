import { useState } from 'react';
import { Platform, Pressable, Text, TextInput, type TextInputProps } from 'react-native';
import { getSaunaLogs } from '../storage/saunaLogStorage';
import { facilitySuggestions } from '../utils/facilitySuggestions';
import { useSettings } from './SettingsProvider';

export function FacilityField(props: TextInputProps) {
  const { colors } = useSettings();
  const [history, setHistory] = useState<{ facilityName: string }[]>([]);
  const [open, setOpen] = useState(false);
  if (Platform.OS !== 'web') return <TextInput {...props} />;

  return (
    <div
      style={{ display: "flex", flexDirection: "column" }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      <TextInput
        {...props}
        autoComplete="off"
        onFocus={() => {
          setOpen(true);
          getSaunaLogs().then(setHistory).catch(() => setHistory([]));
        }}
        onChangeText={(value) => {
          setOpen(true);
          props.onChangeText?.(value);
        }}
      />
      {open && facilitySuggestions(history, props.value ?? '').map((name) => (
        <Pressable
          key={name}
          accessibilityRole="button"
          onPress={() => {
            props.onChangeText?.(name);
            setOpen(false);
          }}
          style={({ pressed }) => ({
            minHeight: 44, padding: 10, justifyContent: 'center',
            borderBottomWidth: 1, borderColor: colors.muted,
            backgroundColor: pressed ? colors.peach : colors.paper,
          })}
        >
          <Text style={{ color: colors.ink, fontSize: 16 }}>{name}</Text>
        </Pressable>
      ))}
    </div>
  );
}
