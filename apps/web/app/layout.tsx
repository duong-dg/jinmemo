import {UiIcon} from './components/ui-icon';
import {NumberInputWheelGuard} from './components/number-input-wheel-guard';
import {GoogleAnalytics} from './components/google-analytics';
import {loadSiteSeo} from '../lib/site-seo';
import{PageMenu}from'./components/page-menu';import{contentApi}from'../lib/content-api';import type{PageNav}from'../lib/site-pages';
import{PublicMotion}from'./components/public-motion';
import'./motion.css';
import { CartDrawer } from './components/cart-drawer';
import{CartLink}from'./components/cart-link';
import'./gio-hang/cart.css';
import { requestLocale } from '../lib/request-locale';
import { translator, localizedPath } from '../lib/i18n';
import { LocaleContext } from './components/locale-context';
import {LanguageSwitcher}from'./components/language-switcher';
import type { Metadata } from 'next';
import Link from 'next/link';
import {MobileMenu}from'./components/mobile-menu';
import { SkipLink } from './skip-link';
import './styles.css';
import './content.css';
export const metadata: Metadata = {
    metadataBase: new URL(process.env.PUBLIC_BASE_URL || 'http://localhost:3000'),
    title: { default: 'JinMemo — Mỗi chuyến đi, một câu chuyện', template: '%s | JinMemo' },
    applicationName:'JinMemo',
    description: 'Khám phá vé tham quan, show diễn và tour địa phương cùng JinMemo.',
    robots: { index: false, follow: false }
};
export default async function RootLayout({ children }: {
    children: React.ReactNode;
}) {
    const locale = await requestLocale(), t = translator(locale);let pageLinks:PageNav[]=[];try{pageLinks=await contentApi<PageNav[]>('site/navigation',locale);}catch{}const menuLinks=pageLinks.filter(p=>p.menu),contactLink=menuLinks.find(p=>p.href===localizedPath('/lien-he',locale)),infoLinks=menuLinks.filter(p=>p!==contactLink);
    const [seo,features]=await Promise.all([loadSiteSeo(),contentApi<{giftsEnabled:boolean;staysEnabled:boolean}>('site/features',locale).catch(()=>null)]);
    const giftLink=features?.giftsEnabled?{href:localizedPath('/qua-luu-niem',locale),label:locale==='en'?'Souvenirs':'Quà lưu niệm'}:null;
    const stayLink=features?.staysEnabled?{href:localizedPath('/dat-phong',locale),label:locale==='en'?'Stays':'Đặt phòng'}:null;
    const analyticsId=seo.analyticsEnabled&&/^G-[A-Z0-9]+$/.test(seo.analyticsId||'')?seo.analyticsId:undefined;
    return <html lang={locale} data-scroll-behavior="smooth"><body><LocaleContext value={locale}>
    {analyticsId&&<GoogleAnalytics key={analyticsId} id={analyticsId}/>}<NumberInputWheelGuard/><PublicMotion/><SkipLink /><CartDrawer/>
    <header className="header"><div className="header-inner"><MobileMenu label={locale==='en'?'Main navigation':'Điều hướng chính'} links={[{href:localizedPath('/',locale)+'#experiences',label:t('Vé & trải nghiệm')},{href:localizedPath('/dat-xe',locale),label:locale==='en'?'Transfers':'Đặt xe'},...(stayLink?[stayLink]:[]),...(giftLink?[giftLink]:[]),{href:localizedPath('/cam-nang',locale),label:t('Cẩm nang')},...infoLinks.map(p=>({href:p.href,label:p.label})),{href:localizedPath('/yeu-thich',locale),label:locale==='en'?'Saved tickets':'Vé yêu thích'},{href:localizedPath('/tra-cuu',locale),label:locale==='en'?'Find your booking':'Tra cứu đơn hàng'},...(contactLink?[{href:contactLink.href,label:contactLink.label}]:[])]}/><Link className="logo" href={localizedPath('/', locale)}>jin<span>memo</span><i><UiIcon size={22}/></i></Link>
      <nav className="public-desktop-nav" aria-label={locale==='en'?'Main navigation':'Điều hướng chính'}><Link href={localizedPath('/', locale) + '#experiences'}>{t("Vé & trải nghiệm")}</Link><Link href={localizedPath('/dat-xe',locale)}>{locale==='en'?'Transfers':'Đặt xe'}</Link><Link href={localizedPath('/cam-nang', locale)}>{t("Cẩm nang")}</Link>{stayLink&&<Link href={stayLink.href}>{stayLink.label}</Link>}{giftLink&&<Link href={giftLink.href}>{giftLink.label}</Link>}<PageMenu links={infoLinks} label={locale==='en'?'Information':'Thông tin'}/>{contactLink&&<Link href={contactLink.href}>{contactLink.label}</Link>}</nav>
      <LanguageSwitcher/><CartLink/><span className="header-note">{t("Đi gần hơn. Trải nghiệm nhiều hơn.")}</span>
    </div></header>
    {false && <div className="demo-banner">{t("Đặt vé trực tuyến · Nhận vé qua email sau khi xử lý")}</div>}
    {children}
    <footer><Link className="logo" href={localizedPath('/',locale)}>jin<span>memo</span><UiIcon size={22}/></Link><p>{t("Những hành trình đáng nhớ, bắt đầu từ đây.")}</p><Link href={localizedPath('/tra-cuu', locale)}>{locale==='en'?'Find your booking':'Tra cứu đơn hàng'} <UiIcon size={16}/></Link>{pageLinks.some(p=>p.footer)&&<nav className="public-footer-links" aria-label={locale==='en'?'Information and policies':'Thông tin và chính sách'}>{pageLinks.filter(p=>p.footer).map(p=><Link key={p.id} href={p.href}>{p.label}</Link>)}</nav>}</footer>
  </LocaleContext></body></html>;
}
