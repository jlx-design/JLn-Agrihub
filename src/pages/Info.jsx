import { Sprout, ShoppingBag, Wrench, GraduationCap, Mail, MessageCircle, HandHeart, Target, Eye } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useSession } from '../lib/session';
import { BRAND } from '../lib/config';
import { Card, LinkButton, PageHeader } from '../components/ui';
import { FieldsArt } from '../components/art';

export function About() {
  const t = useT();
  return (
    <div className="max-w-5xl mx-auto px-4 pt-5">
      <div className="grid gap-6 md:grid-cols-2 items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-forest-900 tracking-tight">{t('about.title')}</h1>
          <p className="mt-2 text-gold-600 font-semibold">{t('brand.tagline')}</p>
          <p className="mt-4 text-ink/85 leading-relaxed">{t('about.p1')}</p>
          <p className="mt-3 text-ink/85 leading-relaxed">{t('about.p2')}</p>
        </div>
        <FieldsArt className="w-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3 mt-8">
        {[
          { icon: Target, title: t('about.mission'), text: t('about.missionText') },
          { icon: Eye, title: t('about.vision'), text: t('about.visionText') },
          { icon: HandHeart, title: t('about.values'), text: t('about.valuesText') },
        ].map((x) => <Card key={x.title} className="p-5"><x.icon className="h-6 w-6 text-leaf-600" /><h2 className="font-bold text-forest-900 mt-2">{x.title}</h2><p className="text-sm text-muted mt-1">{x.text}</p></Card>)}
      </div>
      <h2 className="text-xl font-extrabold text-forest-900 mt-10 mb-4">{t('about.who')}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Sprout, title: t('welcome.farmer'), text: t('welcome.farmerText') },
          { icon: ShoppingBag, title: t('welcome.buyer'), text: t('welcome.buyerText') },
          { icon: Wrench, title: t('welcome.supplier'), text: t('welcome.supplierText') },
          { icon: GraduationCap, title: t('nav.academy'), text: t('academy.subtitle') },
        ].map((x) => <Card key={x.title} className="p-5"><x.icon className="h-6 w-6 text-gold-500" /><h3 className="font-bold text-forest-900 mt-2">{x.title}</h3><p className="text-sm text-muted mt-1">{x.text}</p></Card>)}
      </div>
      <div className="mt-8 rounded-2xl bg-sand/70 p-4 text-sm text-ink/80">{t('footer.noPayments')}</div>
    </div>
  );
}

export function Contact() {
  const t = useT();
  const { user, isAdmin } = useSession();
  return (
    <div className="max-w-3xl mx-auto px-4 pt-5">
      <PageHeader title={t('contact.title')} subtitle={t('contact.subtitle')} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="p-5">
          <Mail className="h-6 w-6 text-leaf-600" />
          <h2 className="font-bold text-forest-900 mt-2">{t('contact.email')}</h2>
          <a href={'mailto:' + BRAND.email + '?subject=' + encodeURIComponent('JLn AgriHub')} className="text-forest-800 font-semibold break-all">{BRAND.email}</a>
          <p className="text-sm text-muted mt-1">{t('contact.emailText')}</p>
        </Card>
        <Card className="p-5">
          <MessageCircle className="h-6 w-6 text-leaf-600" />
          <h2 className="font-bold text-forest-900 mt-2">{t('contact.inApp')}</h2>
          <p className="text-sm text-muted mt-1">{t('contact.inAppText')}</p>
          {!user && <LinkButton href="#/signup" size="sm" className="mt-3">{t('nav.join')}</LinkButton>}
          {user && !isAdmin && <LinkButton href="#/messages" size="sm" variant="soft" className="mt-3">{t('nav.messages')}</LinkButton>}
        </Card>
      </div>
      <Card className="p-5 mt-3">
        <h2 className="font-bold text-forest-900">{t('contact.faq')}</h2>
        <dl className="mt-3 space-y-3 text-sm">
          {[1, 2, 3, 4].map((i) => <div key={i}><dt className="font-semibold text-forest-900">{t('faq.' + i + '.q')}</dt><dd className="text-muted mt-0.5">{t('faq.' + i + '.a')}</dd></div>)}
        </dl>
      </Card>
    </div>
  );
}
