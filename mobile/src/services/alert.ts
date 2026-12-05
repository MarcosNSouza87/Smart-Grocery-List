import { Alert as NativeAlert, AlertButton, Platform } from 'react-native';

declare const window: { alert(message: string): void; confirm(message: string): boolean };

// React Native Web's Alert does nothing, so use the browser dialogs there.
function webAlert(title: string, message?: string, buttons?: AlertButton[]) {
  const text = [title, message].filter(Boolean).join('\n\n');
  const action = buttons?.find((b) => b.style !== 'cancel');

  if (buttons && buttons.length > 1) {
    if (window.confirm(text)) action?.onPress?.();
    else buttons.find((b) => b.style === 'cancel')?.onPress?.();
    return;
  }

  window.alert(text);
  action?.onPress?.();
}

export const Alert = { alert: Platform.OS === 'web' ? webAlert : NativeAlert.alert };
