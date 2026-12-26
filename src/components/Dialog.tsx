import { useEffect, useState } from 'react';
import { Alert, Modal, Platform, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { Colors } from '../constants/theme';

export type DialogButton = {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
};

type DialogState = { title: string; message?: string; buttons: DialogButton[] };

let present: ((dialog: DialogState) => void) | null = null;

/** Same call shape as Alert.alert, which does nothing on the web. */
export function showDialog(title: string, message?: string, buttons?: DialogButton[]) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }
  present?.({ title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] });
}

/** Renders dialogs on the web. Mount once, at the root of the app. */
export function DialogHost() {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;

  useEffect(() => {
    present = setDialog;
    return () => {
      present = null;
    };
  }, []);

  if (!dialog) return null;

  const close = (button?: DialogButton) => {
    setDialog(null);
    button?.onPress?.();
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => close(dialog.buttons.find(b => b.style === 'cancel'))}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.title, { color: c.text }]}>{dialog.title}</Text>
          {!!dialog.message && <Text style={[styles.message, { color: c.textSecondary }]}>{dialog.message}</Text>}
          <View style={styles.buttons}>
            {dialog.buttons.map((button, i) => {
              const filled = button.style !== 'cancel';
              const bg = button.style === 'destructive' ? '#dc2626' : filled ? Colors.amber : c.surface;
              const fg = button.style === 'destructive' ? '#fff' : filled ? '#000' : c.text;
              return (
                <Pressable key={i} onPress={() => close(button)} style={[styles.button, { backgroundColor: bg }]} accessibilityRole="button">
                  <Text style={[styles.buttonText, { color: fg }]}>{button.text}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 380, borderRadius: 20, borderWidth: 1, padding: 24 },
  title: { fontSize: 19, fontWeight: '700' },
  message: { fontSize: 15, lineHeight: 22, marginTop: 8 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 },
  button: { flexGrow: 1, flexBasis: 120, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { fontSize: 15, fontWeight: '700' },
});
