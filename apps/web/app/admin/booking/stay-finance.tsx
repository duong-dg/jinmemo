'use client';
import {useEffect,useState} from 'react';
import {adminApi} from '../shared/admin-api';
import {DatePicker} from '../../components/date-picker';
import {stayDay,stayMoney} from '../../../lib/stays';
import type {StayFinance as Finance} from '../../../lib/stay-finance';

export function StayFinance({reload}:{reload:number}){
 const [from,setFrom]=useState(()=>stayDay().slice(0,7)+'-01'),[to,setTo]=useState(stayDay),[range,setRange]=useState(()=>({from:stayDay().slice(0,7)+'-01',to:stayDay()}));
 const [result,setResult]=useState<Finance|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let active=true;setBusy(true);setError('');setResult(null);adminApi('stays/finance?'+new URLSearchParams(range)).then(data=>{if(active)setResult(data);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[range,reload]);
 return <details className="stay-finance-report"><summary>Giá vốn & lãi gộp phòng</summary><form className="stay-admin-toolbar" onSubmit={e=>{e.preventDefault();setRange({from,to});}}><DatePicker label="Ngày đặt từ" value={from} max={to} onChange={setFrom}/><DatePicker label="Đến ngày đặt" value={to} min={from} onChange={setTo}/><button className="outline-button" disabled={busy}>Xem báo cáo</button></form>{busy&&<p role="status">Đang tải báo cáo…</p>}{error&&<p className="admin-error" role="alert">{error}</p>}{result&&<><p className="admin-hint">Theo ngày tạo đơn {result.from} → {result.to}, giờ Việt Nam. Báo cáo độc lập với bộ lọc danh sách bên dưới.</p><div className="stay-finance-grid"><div><span>Giá trị {result.orders} đơn còn hiệu lực</span><strong>{stayMoney(result.revenue)}</strong></div><div><span>Doanh số {result.pricedOrders} đơn đủ giá vốn</span><strong>{stayMoney(result.revenueWithCost)}</strong></div><div><span>Giá vốn các đơn đã đủ</span><strong>{stayMoney(result.cost)}</strong></div><div className={result.grossProfit<0?'is-loss':''}><span>Lãi gộp dự kiến</span><strong>{result.pricedOrders?stayMoney(result.grossProfit):'Chưa đủ dữ liệu'}</strong></div></div><p className="admin-hint">{result.unknownOrders} đơn chưa đủ giá vốn được loại khỏi phép tính lãi. Không tính đơn hủy/hết hạn. Lãi dự kiến = giá trị đơn sau ưu đãi − giá vốn đã chốt; chưa trừ hoàn tiền, phí thanh toán và chi phí vận hành.</p></>}</details>;
}
