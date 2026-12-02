import {requestLocale} from '../../lib/request-locale';
import {contentApi,type Product} from '../../lib/content-api';
import {FavoriteTickets} from '../components/favorites';
export const metadata={title:'Vé yêu thích | Saved tickets',robots:{index:false,follow:false}};
export default async function Page(){const locale=await requestLocale();let products:Product[]=[],unavailable=false;try{products=await contentApi<Product[]>('products',locale);}catch{unavailable=true;}return <main id="main" className="section"><h1>{locale==='en'?'Saved tickets':'Vé yêu thích'}</h1><FavoriteTickets unavailable={unavailable} products={products.filter(p=>!p.transport)}/></main>;}
