import { Platform, Share } from 'react-native';
import { Alert } from './alert';

declare const navigator: { clipboard?: { writeText(text: string): Promise<void> } };

export async function shareInviteCode(code: string, listName: string) {
  const message = `Entre na minha lista "${listName}" no Smart Grocery List!\nCódigo: ${code}\nsmartgrocery://lists/join?code=${code}`;

  // The native share sheet doesn't exist on web: copy to the clipboard instead
  if (Platform.OS === 'web') {
    await navigator.clipboard?.writeText(message);
    Alert.alert('Copiado', `Convite copiado. Código: ${code}`);
    return;
  }

  await Share.share({ message });
}
