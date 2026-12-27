import { View, Text, TextInput, TextInputProps, StyleSheet, useColorScheme } from 'react-native';
import { Colors } from '../constants/theme';

type Props = TextInputProps & { label: string; hint?: string };

/** A text input with its label above it. */
export default function Field({ label, hint, style, ...input }: Props) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: c.textSecondary }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.textSecondary}
        autoCorrect={false}
        style={[styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.border }, style]}
        {...input}
      />
      {!!hint && <Text style={[styles.hint, { color: c.textSecondary }]}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600' },
  input: { fontSize: 16, paddingHorizontal: 14, paddingVertical: 13, borderRadius: 12, borderWidth: 1 },
  hint: { fontSize: 12, lineHeight: 17 },
});
