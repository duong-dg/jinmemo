import {AdminFrame} from '../../shared/admin-frame';
import {GiftPromotions} from '../gift-promotions';
import '../../admin.css';
import '../../shared/content-admin.css';
export const metadata={title:'Ưu đãi tặng quà',robots:{index:false,follow:false}};
export default function Page(){return <AdminFrame active="gift-promotions" title="Ưu đãi tặng quà"><GiftPromotions/></AdminFrame>;}
