import { Redirect } from 'expo-router';

/** Qualquer endereço desconhecido volta para o início. */
export default function NotFound() {
  return <Redirect href="/" />;
}
