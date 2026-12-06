import { useEffect, useState } from 'react';
import { Bell, ClipboardList, MessageCircle, Package, UserCheck, CheckCheck } from 'lucide-react';
import { useT } from '../lib/i18n';
import { navigate } from '../lib/router';
import { neon, q } from '../lib/neon';
import { num, timeAgo } from '../lib/format';
import { Button, Card, Empty, ErrorBox, Loading, PageHeader, cx } from '../components/ui';
import { refreshCounts } from '../components/Layout';

const ICON = { enquiry_new: ClipboardList, enquiry_status: ClipboardList, message: MessageCircle, listing: Package, account: UserCheck };

export function noteText(n, t) {
  const d = n.data || {};
  switch (n.kind) {
    case 'enquiry_new': return t('note.enquiryNew', { product: d.product, qty: num(d.quantity), unit: d.unit || '' });
    case 'enquiry_status': return t('note.enquiryStatus', { ref: d.ref, product: d.product, status: t('status.' + d.status) });
    case 'message': return t('note.message', { name: d.name || '' });
    case 'listing': return d.moderation === 'hidden' ? t('note.listingHidden', { product: d.product }) : t('note.listingRestored', { product: d.product });
    case 'account':
      if (d.event === 'verification') return t('note.verification.' + d.status);
      return d.status === 'suspended' ? t('note.suspended') : t('note.reactivated');
    default: return '';
  }
}

export default function Notifications() {
  const t = useT();
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const load = async () => {
    setError(null);
    try { setItems(await q(neon.from('notifications').select('*').order('created_at', { ascending: false }).limit(100))); } catch (e) { setError(e); }
  };
  useEffect(() => { load(); }, []);
  const open = async (n) => {
    if (!n.read_at) { await neon.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id); refreshCounts(); }
    if (n.link) navigate(n.link);
  };
  const readAll = async () => {
    await neon.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null);
    refreshCounts(); load();
  };
  return (
    <div className="max-w-2xl mx-auto px-4 pt-5">
      <PageHeader title={t('notes.title')} action={items?.some((n) => !n.read_at) && <Button size="sm" variant="ghost" onClick={readAll}><CheckCheck className="h-4 w-4" />{t('notes.readAll')}</Button>} />
      <ErrorBox error={error} onRetry={load} />
      {!items ? <Loading /> : items.length === 0 ? <Card><Empty icon={Bell} title={t('notes.none')} text={t('notes.noneText')} /></Card> : (
        <Card className="divide-y divide-line/70 overflow-hidden">
          {items.map((n) => {
            const I = ICON[n.kind] || Bell;
            return (
              <button key={n.id} onClick={() => open(n)} className={cx('w-full text-left flex gap-3 p-4 hover:bg-leaf-50', !n.read_at && 'bg-gold-100/40')}>
                <span className="h-10 w-10 rounded-full bg-leaf-100 text-forest-700 flex items-center justify-center shrink-0"><I className="h-5 w-5" /></span>
                <span className="flex-1 min-w-0"><span className={cx('block text-sm', !n.read_at ? 'font-semibold text-forest-900' : 'text-ink/85')}>{noteText(n, t)}</span><span className="block text-xs text-muted mt-0.5">{timeAgo(n.created_at)}</span></span>
                {!n.read_at && <span className="h-2.5 w-2.5 rounded-full bg-gold-500 mt-1.5" aria-label={t('notes.unread')} />}
              </button>
            );
          })}
        </Card>
      )}
    </div>
  );
}
