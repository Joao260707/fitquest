import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Lembretes do treinador: notificações locais diárias (só no celular). */
export const remindersSupported = Platform.OS !== 'web';

export interface ReminderMessage {
  date: Date;
  title: string;
  body: string;
}

/**
 * Agenda os próximos lembretes (um por dia, no horário escolhido), já com o recado
 * do treinador de cada dia. Chamado sempre que o app abre, para os recados ficarem atualizados.
 */
export async function scheduleReminders(messages: ReminderMessage[]): Promise<'ok' | 'sem-permissao' | 'indisponivel'> {
  if (!remindersSupported) return 'indisponivel';
  const perm = await Notifications.getPermissionsAsync();
  let granted = perm.granted;
  if (!granted && perm.canAskAgain) granted = (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return 'sem-permissao';
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const m of messages) {
    if (m.date.getTime() <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      content: { title: m.title, body: m.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: m.date },
    });
  }
  return 'ok';
}

export async function cancelReminders(): Promise<void> {
  if (!remindersSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/** Mostra a notificação mesmo com o app aberto. */
export function setupNotificationHandler() {
  if (!remindersSupported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}
