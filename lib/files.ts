import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

type Downloads = { save: (f: { filename: string; data: Blob | string }) => Promise<unknown> };
type ClaudeHost = { use?: (name: string) => Promise<unknown> };

/** Quando o app roda como artefato do Claude, o download passa pela plataforma. */
async function hostDownloads(): Promise<Downloads | null> {
  const host = (globalThis as { claude?: ClaudeHost }).claude;
  if (!host?.use) return null;
  try {
    const ns = await Promise.race([host.use('downloads'), new Promise((r) => setTimeout(() => r(null), 4000))]);
    return (ns as Downloads | null) ?? null;
  } catch {
    return null;
  }
}

export type SaveOutcome = 'salvo' | 'compartilhado' | 'cancelado' | 'indisponivel';

/** Salva (web) ou compartilha (celular) um arquivo de texto. */
export async function saveTextFile(filename: string, text: string, mime: string): Promise<SaveOutcome> {
  if (Platform.OS === 'web') {
    const blob = new Blob([text], { type: mime });
    const host = await hostDownloads();
    if (host) {
      try {
        await host.save({ filename, data: blob });
        return 'salvo';
      } catch {
        return 'cancelado';
      }
    }
    if (typeof document === 'undefined') return 'indisponivel';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return 'salvo';
  }
  const file = new File(Paths.cache, filename);
  if (file.exists) file.delete();
  file.create();
  file.writeSync(text);
  if (!(await Sharing.isAvailableAsync())) return 'indisponivel';
  await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: filename });
  return 'compartilhado';
}

/** Escolhe um arquivo de texto (backup) e devolve o conteúdo, ou null se cancelou. */
export async function pickTextFile(): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  const asset = res.canceled ? null : res.assets?.[0];
  if (!asset) return null;
  if (asset.file) return asset.file.text();
  return new File(asset.uri).text();
}
