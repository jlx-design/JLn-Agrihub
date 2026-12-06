import { useState } from 'react';
import { Eye, EyeOff, MailCheck } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { Link, navigate } from '../lib/router';
import { auth } from '../lib/neon';
import { emailOk } from '../lib/format';
import { Button, ErrorBox, Field, Input, Logo } from '../components/ui';
import { LanguagePicker } from '../components/Layout';
import { FieldsArt } from '../components/art';

function Shell({ title, subtitle, children, footer }) {
  const t = useT();
  return (
    <div className="min-h-dvh grid lg:grid-cols-2">
      <div className="hidden lg:flex bg-forest-900 hero-pattern text-cream p-10 flex-col justify-between">
        <Link to="/"><Logo size={44} light /></Link>
        <FieldsArt className="w-full max-w-md mx-auto" />
        <p className="text-lg font-semibold text-gold-400">{t('brand.tagline')}</p>
      </div>
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden"><Logo size={36} /></Link>
          <div className="lg:ml-auto text-forest-900"><LanguagePicker compact /></div>
        </div>
        <div className="flex-1 flex flex-col justify-center w-full max-w-sm mx-auto py-8">
          <h1 className="text-3xl font-extrabold text-forest-900 tracking-tight">{title}</h1>
          {subtitle && <p className="text-muted mt-1">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-6 text-sm text-center text-muted">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

function PasswordInput({ value, onChange, autoComplete }) {
  const t = useT();
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} className="pr-12" />
      <button type="button" onClick={() => setShow(!show)} className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center text-muted" aria-label={show ? t('auth.hide') : t('auth.show')}>
        {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </div>
  );
}

export function SignIn({ query }) {
  const t = useT();
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    if (!emailOk(email)) return setErr(t('val.email'));
    if (!pw) return setErr(t('val.password'));
    setBusy(true); setErr(null);
    try {
      const r = await signIn(email, pw);
      const next = query.next ? decodeURIComponent(query.next) : '/';
      navigate(r.profile ? next : '/welcome?next=' + encodeURIComponent(next), { replace: true });
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  return (
    <Shell title={t('auth.welcome')} subtitle={t('auth.signInSub')}
      footer={<>{t('auth.noAccount')} <Link to={'/signup' + (query.next ? '?next=' + encodeURIComponent(query.next) : '')} className="font-semibold text-leaf-600">{t('nav.join')}</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t('form.email')}><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" /></Field>
        <Field label={t('form.password')}><PasswordInput value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></Field>
        <div className="text-right -mt-1"><Link to="/reset" className="text-sm font-semibold text-leaf-600">{t('auth.forgot')}</Link></div>
        <ErrorBox error={err} />
        <Button type="submit" size="lg" className="w-full" loading={busy}>{t('nav.signIn')}</Button>
      </form>
    </Shell>
  );
}

export function SignUp({ query }) {
  const t = useT();
  const { signUp } = useSession();
  const [v, setV] = useState({ name: '', email: '', pw: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    if (v.name.trim().length < 2) return setErr(t('val.name'));
    if (!emailOk(v.email)) return setErr(t('val.email'));
    if (v.pw.length < 8) return setErr(t('auth.err.short'));
    setBusy(true); setErr(null);
    try {
      if (query.role) { try { localStorage.setItem('jln.role', query.role); } catch { /* ignore */ } }
      await signUp(v.name, v.email, v.pw);
      navigate('/welcome' + (query.next ? '?next=' + encodeURIComponent(query.next) : ''), { replace: true });
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  return (
    <Shell title={t('auth.create')} subtitle={t('auth.createSub')}
      footer={<>{t('auth.haveAccount')} <Link to="/signin" className="font-semibold text-leaf-600">{t('nav.signIn')}</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t('form.fullName')}><Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoComplete="name" /></Field>
        <Field label={t('form.email')}><Input type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} autoComplete="email" inputMode="email" /></Field>
        <Field label={t('form.password')} hint={t('auth.pwHint')}><PasswordInput value={v.pw} onChange={(e) => setV({ ...v, pw: e.target.value })} autoComplete="new-password" /></Field>
        <ErrorBox error={err} />
        <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.createBtn')}</Button>
        <p className="text-xs text-muted text-center">{t('auth.terms')}</p>
      </form>
    </Shell>
  );
}

export function Reset({ query }) {
  const t = useT();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [done, setDone] = useState(false);
  const token = query.token;

  const request = async (e) => {
    e.preventDefault();
    if (!emailOk(email)) return setErr(t('val.email'));
    setBusy(true); setErr(null);
    try {
      const base = window.location.href.split('#')[0].split('?')[0];
      await auth.requestPasswordReset({ email: email.trim().toLowerCase(), redirectTo: base + '#/reset' });
      setDone(true);
    } catch (e2) { setErr(e2.message || 'err.generic'); } finally { setBusy(false); }
  };
  const change = async (e) => {
    e.preventDefault();
    if (pw.length < 8) return setErr(t('auth.err.short'));
    setBusy(true); setErr(null);
    try {
      await auth.resetPassword({ newPassword: pw, token });
      navigate('/signin', { replace: true });
    } catch (e2) { setErr(e2.message || 'err.generic'); } finally { setBusy(false); }
  };

  if (token) {
    return (
      <Shell title={t('auth.newPassword')}>
        <form onSubmit={change} className="space-y-4" noValidate>
          <Field label={t('form.password')} hint={t('auth.pwHint')}><PasswordInput value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field>
          <ErrorBox error={err} />
          <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.savePassword')}</Button>
        </form>
      </Shell>
    );
  }
  return (
    <Shell title={t('auth.resetTitle')} subtitle={t('auth.resetSub')} footer={<Link to="/signin" className="font-semibold text-leaf-600">{t('auth.backToSignIn')}</Link>}>
      {done ? (
        <div className="rounded-2xl bg-leaf-50 border border-leaf-200 p-5 text-center">
          <MailCheck className="h-10 w-10 text-leaf-600 mx-auto" />
          <p className="mt-2 font-semibold text-forest-900">{t('auth.resetSent')}</p>
        </div>
      ) : (
        <form onSubmit={request} className="space-y-4" noValidate>
          <Field label={t('form.email')}><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <ErrorBox error={err} />
          <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.sendLink')}</Button>
        </form>
      )}
    </Shell>
  );
}
