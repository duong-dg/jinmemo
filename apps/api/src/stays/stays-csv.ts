import {visibleStayConfirmation} from './stay-confirmation';
import {csvCell} from '../orders/orders-csv';
import {stayCostTotal,type StayCostSnapshot} from './stay-cost';

export type StayCsvRow={code:string;created_at:Date|string;check_in:string;check_out:string;rooms:number;status:string;data:{hotelName?:string;roomName?:string;hotelConfirmation?:string;checkInTime?:string;checkOutTime?:string;nights?:unknown[];adults?:number;children?:number;total:number;paymentStatus?:string;paidAmount?:number;contact?:{name?:string;phone?:string;email?:string;note?:string};costSnapshot?:StayCostSnapshot}};
const states:Record<string,string>={PENDING:'Chờ xác nhận',CONFIRMED:'Đã xác nhận',CHECKED_IN:'Đã nhận phòng',COMPLETED:'Hoàn tất',CANCELLED:'Đã hủy',EXPIRED:'Hết hạn giữ phòng'};
const timestamp=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
// Real numeric values, including losses, stay numeric. Untrusted text goes through formula escaping.
const cell=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)?'"'+value+'"':csvCell(value);
export function staysCsv(rows:StayCsvRow[],includeFinance=false){
 const header=['Mã đơn','Ngày tạo (GMT+7)','Cơ sở lưu trú','Loại phòng','Mã xác nhận khách sạn','Ngày nhận','Ngày trả','Giờ nhận','Giờ trả','Số đêm','Số phòng','Người lớn','Trẻ em','Khách đặt','Điện thoại','Email','Giá trị đơn sau ưu đãi (VND)','Trạng thái đơn','Thanh toán','Ghi chú khách'];
 if(includeFinance)header.push('Tiền đã ghi thu, chưa trừ hoàn (VND)','Giá vốn đã chốt (VND)','Lãi gộp dự kiến, chưa trừ hoàn/phí (VND)','Tình trạng giá vốn');
 const lines=rows.map(row=>{const d=row.data,values:unknown[]=[row.code,timestamp.format(new Date(row.created_at)),d.hotelName,d.roomName,visibleStayConfirmation(row.status,d)?.reference||'',row.check_in,row.check_out,d.checkInTime,d.checkOutTime,d.nights?.length??'',row.rooms,d.adults??'',d.children??'',d.contact?.name,d.contact?.phone?"'"+d.contact.phone:'',d.contact?.email,d.total,states[row.status]||row.status,d.paymentStatus==='PAID'?'Đã thu tiền':'Chưa thu tiền',d.contact?.note];
  if(includeFinance){const cost=stayCostTotal(d),active=!['CANCELLED','EXPIRED'].includes(row.status);values.push(d.paidAmount??'',cost??'',cost!==null&&active?d.total-cost:'',cost===null?'Chưa đủ giá vốn':active?'Đã có giá vốn':'Đã có giá vốn; không tính lãi đơn hủy/hết hạn');}
  return values;
 });
 return '\uFEFF'+[header,...lines].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
