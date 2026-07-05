export const GOOGLE_WEB_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || '';
export const ANDROID_PACKAGE_NAME = import.meta.env.VITE_ANDROID_PACKAGE_NAME || 'com.streamreview.app';

export async function getAuthPlatform() {
  try {
    const { Capacitor } = await import('@capacitor/core');
    return Capacitor.getPlatform?.() || (Capacitor.isNativePlatform?.() ? 'native' : 'web');
  } catch {
    return 'web';
  }
}

export async function signInWithNativeGoogle() {
  if (!GOOGLE_WEB_CLIENT_ID) throw new Error('VITE_GOOGLE_CLIENT_ID ausente.');
  const { SocialLogin } = await import('@capgo/capacitor-social-login');
  await SocialLogin.initialize({
    google: {
      webClientId: GOOGLE_WEB_CLIENT_ID,
      mode: 'online',
    },
  });
  const login = await SocialLogin.login({
    provider: 'google',
    options: {
      scopes: ['email', 'profile'],
      filterByAuthorizedAccounts: false,
      autoSelectEnabled: false,
    },
  });
  const result = login?.result;
  if (!result || result.responseType === 'offline') throw new Error('Resposta Google sem perfil. Use mode online para login local.');
  const profile = result.profile || {};
  const name = profile.name || [profile.givenName, profile.familyName].filter(Boolean).join(' ') || profile.email || 'Usuário Google';
  return {
    id: `google-${profile.id || profile.email || Date.now()}`,
    name,
    email: profile.email || '',
    avatar: String(name || 'G').trim()[0].toUpperCase(),
    picture: profile.imageUrl || '',
    provider: 'google-android',
    bio: 'Conta Google conectada ao Stream Review no Android.',
  };
}

export async function logoutNativeGoogle() {
  try {
    const { SocialLogin } = await import('@capgo/capacitor-social-login');
    await SocialLogin.logout({ provider: 'google' });
  } catch {
    // Web sessions continue to use Google Identity Services disableAutoSelect.
  }
}

export function decodeGoogleCredential(credential) {
  const [, payload = ''] = String(credential || '').split('.');
  const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + (4 - normalized.length % 4) % 4, '=');
  return JSON.parse(decodeURIComponent(atob(padded).split('').map(c => `%${('00' + c.charCodeAt(0).toString(16)).slice(-2)}`).join('')));
}

export function profileFromGoogleCredential(credential) {
  const payload = decodeGoogleCredential(credential);
  return {
    id: `google-${payload.sub}`,
    name: payload.name || payload.given_name || 'Usuário Google',
    email: payload.email || '',
    avatar: (payload.name || payload.email || 'G').trim()[0].toUpperCase(),
    picture: payload.picture || '',
    provider: 'google-web',
    bio: 'Conta Google conectada ao Stream Review.',
  };
}
