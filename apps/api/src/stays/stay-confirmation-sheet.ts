import {ConflictException} from '@nestjs/common';
import {visibleStayConfirmation} from './stay-confirmation';

export function stayConfirmationSheet(row:{code:string;status:string;version:number;data:any}){
 const d=row.data,confirmation=visibleStayConfirmation(row.status,d);
 if(!confirmation)throw new ConflictException('Chỉ in phiếu cho đơn đã xác nhận phòng, đang ở hoặc đã hoàn tất. Vui lòng kiểm tra lại trạng thái.');
 // This is a guest document. Never spread the booking data or include private lookup/payment credentials.
 return {code:row.code,version:row.version,status:row.status,paymentStatus:d.paymentStatus,total:d.total,hotelName:d.hotelName,roomName:d.roomName,address:d.address,checkIn:d.checkIn,checkOut:d.checkOut,checkInTime:d.checkInTime,checkOutTime:d.checkOutTime,rooms:d.rooms,adults:d.adults,children:d.children,nights:d.nights.length,guest:{name:d.contact.name,email:d.contact.email,phone:d.contact.phone,note:d.contact.note||''},policy:d.policy||'',confirmation};
}
