import {AdminFrame} from '../shared/admin-frame';
import {EngagementAdmin} from './engagement-admin';
import '../admin.css';
import './engagement-admin.css';
export const metadata={title:'Gợi ý xe & đánh giá',robots:{index:false,follow:false}};
export default function Page(){return <AdminFrame title="Gợi ý xe & đánh giá khách hàng" active="engagement"><EngagementAdmin/></AdminFrame>;}
