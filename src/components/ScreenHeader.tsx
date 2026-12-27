import { ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, TOP_INSET } from '../constants/theme';

type Props = {
  title: string;
  /** Leave out on a tab screen, which has nothing to go back to. */
  onBack?: () => void;
  right?: ReactNode;
};

export default function ScreenHeader({ title, onBack, right }: Props) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  return (
    <View style={[styles.header, { borderBottomColor: c.border }]}>
      <View style={styles.side}>
        {onBack && (
          <TouchableOpacity onPress={onBack} accessibilityLabel="Back" hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={c.text} />
          </TouchableOpacity>
        )}
      </View>
      <Text style={[styles.title, { color: c.text }]} numberOfLines={1}>{title}</Text>
      <View style={[styles.side, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: TOP_INSET,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  side: { width: 48 },
  title: { flex: 1, fontSize: 18, fontWeight: '700', textAlign: 'center' },
});
