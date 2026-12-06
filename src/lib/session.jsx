import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { auth, neon, q, cleanError } from './neon';
import { useI18n, hasLang } from './i18n';
import { guard, isAdminVerified } from './guard';

const SessionCtx = createContext(null);

function authMessage(err) {
  const code = err?.code || '';
  const msg = err?.message || '';
  if (code === 'invalid_credentials' || /invalid (email|password)|credentials/i.test(msg)) return 'auth.err.invalid';
  if (/already exists|already registered|USER_ALREADY_EXISTS/i.test(code + msg)) return 'auth.err.exists';
  if (/password.*(short|least)/i.test(msg)) return 'auth.err.short';
  if (/fetch|network/i.test(msg)) return 'err.network';
  return cleanError(msg) || 'err.generic';
}

export function SessionProvider({ children }) {
  const { setLang } = useI18n();
  const [state, setState] = useState({ loading: true, user: null, profile: null, seller: null, verified: false });

  const loadProfile = useCallback(async (user) => {
    if (!user) return { profile: null, seller: null };
    let [profile] = await q(neon.from('profiles').select('*').eq('id', user.id).limit(1));
    if (profile && profile.role !== 'admin') {
      try {
        const r = await neon.rpc('is_bootstrap_admin');
        if (r?.data === true) {
          await q(neon.from('profiles').update({ role: 'admin' }).eq('id', user.id));
          [profile] = await q(neon.from('profiles').select('*').eq('id', user.id).limit(1));
        }
      } catch { /* not the owner account; ignore */ }
    }
    let seller = null;
    if (profile && (profile.role === 'farmer' || profile.role === 'supplier' || profile.role === 'admin')) {
      const rows = await q(neon.from('sellers').select('*').eq('user_id', user.id).limit(1));
      seller = rows[0] || null;
    }
    // A language chosen on this device wins; the saved profile language is only used on a device that has never chosen one.
    let chosen = null; try { chosen = localStorage.getItem('jln.langChosen') && localStorage.getItem('jln.lang'); } catch { /* ignore */ }
    if (chosen && hasLang(chosen)) {
      if (profile && profile.language !== chosen) { try { await neon.from('profiles').update({ language: chosen }).eq('id', user.id); } catch { /* ignore */ } }
    } else if (profile?.language && hasLang(profile.language)) setLang(profile.language);
    return { profile: profile || null, seller };
  }, [setLang]);

  const refresh = useCallback(async () => {
    try {
      const res = await auth.getSession();
      const user = res?.data?.user || null;
      const extra = user ? await loadProfile(user) : { profile: null, seller: null };
      const verified = extra.profile?.role === 'admin' ? await isAdminVerified() : false;
      setState({ loading: false, user, ...extra, verified });
      return { user, ...extra, verified };
    } catch (e) {
      console.warn('session', e);
      setState({ loading: false, user: null, profile: null, seller: null, verified: false });
      return { user: null };
    }
  }, [loadProfile]);

  useEffect(() => { refresh(); }, [refresh]);

  const signIn = useCallback(async (email, password) => {
    const g = await guard('login', { email: email.trim().toLowerCase(), password });
    if (!g.ok && !g.offline && g.status >= 400 && g.status < 500) throw new Error(g.data.error || 'Could not sign in');
    try {
      await auth.signIn.email({ email: email.trim().toLowerCase(), password });
    } catch (e) { throw new Error(authMessage(e)); }
    return refresh();
  }, [refresh]);

  const signUp = useCallback(async (name, email, password) => {
    try {
      await auth.signUp.email({ name: name.trim(), email: email.trim().toLowerCase(), password });
    } catch (e) { throw new Error(authMessage(e)); }
    return refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    try { if (state.profile?.role === 'admin') await guard('otp_end', {}, true); } catch { /* ignore */ }
    try { await auth.signOut(); } catch { /* ignore */ }
    setState({ loading: false, user: null, profile: null, seller: null, verified: false });
  }, [state.profile]);

  const value = useMemo(() => {
    const role = state.profile?.role || null;
    return {
      ...state,
      role,
      isAdmin: role === 'admin' && state.profile?.account_status === 'active',
      isSeller: role === 'farmer' || role === 'supplier' || (role === 'admin' && !!state.seller),
      canLearn: (role === 'farmer' || role === 'admin') && state.profile?.account_status === 'active',
      needs2fa: role === 'admin' && !state.verified,
      suspended: state.profile?.account_status === 'suspended',
      refresh, signIn, signUp, signOut,
    };
  }, [state, refresh, signIn, signUp, signOut]);

  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}

export const useSession = () => useContext(SessionCtx);
