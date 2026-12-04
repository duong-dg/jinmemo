import {saleWindowAlerts,type WindowVariant} from '../../../lib/sale-window-alerts';
export function SaleWindowBadge({variants}:{variants:WindowVariant[]}){
 const {ending,expired}=saleWindowAlerts(variants);
 if(!ending.length&&!expired.length)return null;
 return <span className="sale-window-badges">{expired.length>0&&<small className="window-expired">{expired.length} gói đã hết ngày sử dụng</small>}{ending.length>0&&<small className="window-ending">{ending.length} gói hết hạn trong 30 ngày</small>}</span>;
}
export function VariantSaleWindowNotice({variant}:{variant:WindowVariant}){
 const row=saleWindowAlerts([variant]).rows[0];if(!row)return null;
 return <p className={'variant-window-notice '+(row.expired?'window-expired':'window-ending')}>Giới hạn ngày sử dụng đến {row.endDate.split('-').reverse().join('/')} · {row.expired?'Đã qua '+Math.abs(row.daysLeft)+' ngày':row.daysLeft===0?'Hết hạn hôm nay':'Còn '+row.daysLeft+' ngày'}. Kiểm tra giá và cập nhật ngày giới hạn nếu được nhà cung cấp xác nhận.</p>;
}
