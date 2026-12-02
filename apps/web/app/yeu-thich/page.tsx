import {requestLocale} from '../../lib/request-locale';
import {contentApi,type Product} from '../../lib/content-api';
import {FavoriteTickets} from '../components/favorites';
export const metadata={title:'Vé yêu thích | Saved tickets',robots:{index:false,follow:false}};
export default async function Page(){const locale=await requestLocale();let products:Product[]=[];try{products=await contentApi<Product[]>('products',locale);}catch{}return <main id="main" className="section"><h1>{locale==='en'?'Saved tickets':'Vé yêu thích'}</h1><FavoriteTickets products={products.filter(p=>!p.transport)}/></main>;}
