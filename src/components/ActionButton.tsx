import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'amber';
  style?: ViewStyle;
};

export default function ActionButton({ label, onPress, variant = 'primary', style }: Props) {
  const bg =
    variant === 'primary'
      ? '#000'
      : variant === 'amber'
        ? '#f59e0b'
        : '#f5f5f5';
  const textColor =
    variant === 'secondary' ? '#000' : variant === 'amber' ? '#000' : '#fff';

  return (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: bg }, style]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={[styles.text, { color: textColor }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  text: {
    fontSize: 16,
    fontWeight: '700',
  },
});
