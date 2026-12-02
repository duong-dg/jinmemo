import './home-mobile.css';
import './home-redesign.css';
import {loadSiteSeo,homeMetadata,homeSchema} from '../lib/site-seo';
import {homeDefaults,type HomeLayout} from '../lib/home-layout';
import type {DestinationNode} from '../lib/destinations';
import type {GiftConfig} from './qua-luu-niem/shop';
import type {StayCatalog} from '../lib/stays';
import {requestLocale} from '../lib/request-locale';
import {type Product,type ProductType,type Post,type RideLink,contentApi,siteBase,indexing,jsonLd} from '../lib/content-api';
import {HomeContent,type HomeReview} from './components/home-content';
import type {Metadata} from 'next';
export async function generateMetadata():Promise<Metadata>{const locale=await requestLocale();return homeMetadata(await loadSiteSeo(),locale,siteBase(),indexing());}
export default async function Home(){
 const locale=await requestLocale(),config=await contentApi<HomeLayout>('site/home',locale).catch(()=>homeDefaults),enabled=(key:string)=>config.sections.some(section=>section.key===key&&section.enabled);
 // Independent failures must not hide tickets when an optional homepage block is unavailable.
 const [products,types,destinations,rides,posts,gifts,stays,reviews]=await Promise.allSettled([
 contentApi<Product[]>('products',locale),contentApi<ProductType[]>('product-types',locale),contentApi<DestinationNode[]>('destinations',locale),
 enabled('rides')?contentApi<RideLink[]>('rides/links',locale):Promise.resolve([] as RideLink[]),
 enabled('journal')?contentApi<Post[]>('posts',locale):Promise.resolve([] as Post[]),
 enabled('gifts')?contentApi<GiftConfig>('gifts',locale):Promise.resolve(null),
 enabled('stays')?contentApi<StayCatalog>('stays',locale):Promise.resolve(null),
 enabled('reviews')?contentApi<HomeReview[]>('engagement/highlights',locale):Promise.resolve([] as HomeReview[])
 ]);
 return <main id="main" className="home-page home-redesign"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(homeSchema(siteBase(),locale))}}/><HomeContent config={config} locale={locale} products={products.status==='fulfilled'?products.value.filter(p=>!p.transport):[]} types={types.status==='fulfilled'?types.value:[]} destinations={destinations.status==='fulfilled'?destinations.value:[]} rides={rides.status==='fulfilled'?rides.value:[]} posts={posts.status==='fulfilled'?posts.value:[]} gifts={gifts.status==='fulfilled'?gifts.value:null} stays={stays.status==='fulfilled'?stays.value:null} reviews={reviews.status==='fulfilled'?reviews.value:[]} unavailable={products.status==='rejected'}/></main>;
}
