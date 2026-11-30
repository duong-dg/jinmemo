import type {StayConfirmationSheet} from './stay-print';
import {validStayDay} from './stay-forms';
const escapeText=(value:string)=>value.replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
const stamp=(date:Date)=>date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
function localTime(day:string,time:string){
 if(!validStayDay(day)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new Error('Invalid stay date or time');
 return new Date(day+'T'+time+':00+07:00');
}
// RFC 5545 content lines: fold at 75 UTF-8 octets without splitting a code point.
function fold(line:string){
 const lines:string[]=[],encoder=new TextEncoder();let current='',bytes=0;
 for(const char of line){const length=encoder.encode(char).length;if(bytes+length>75){lines.push(current);current=' ';bytes=1;}current+=char;bytes+=length;}
 lines.push(current);return lines.join('\r\n');
}
export function stayCalendar(sheet:StayConfirmationSheet,en=false,now=new Date()){
 if(!['CONFIRMED','CHECKED_IN'].includes(sheet.status)||!/^JH[A-F0-9]{10}$/.test(sheet.code)||!Number.isInteger(sheet.version)||sheet.version<1)throw new Error('A current confirmed stay is required');
 const start=localTime(sheet.checkIn,sheet.checkInTime),end=localTime(sheet.checkOut,sheet.checkOutTime);if(end<=start)throw new Error('Invalid stay range');
 const description=[(en?'Booking reference: ':'Mã đặt phòng: ')+sheet.code,(en?'Room: ':'Loại phòng: ')+sheet.roomName,...(sheet.confirmation.reference?[(en?'Property confirmation: ':'Mã khách sạn: ')+sheet.confirmation.reference]:[]),(en?'Times shown in Vietnam time (UTC+7). Calendar entries do not update automatically.':'Giờ sử dụng theo Việt Nam (UTC+7). Lịch đã lưu không tự cập nhật.')].join('\n');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//JinMemo//Stay Calendar//'+(en?'EN':'VI'),'CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+sheet.code+'@stays.jinmemo','DTSTAMP:'+stamp(now),'SEQUENCE:'+sheet.version,'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:'+escapeText((en?'Stay · ':'Lưu trú · ')+sheet.hotelName),'LOCATION:'+escapeText(sheet.address),'DESCRIPTION:'+escapeText(description),'STATUS:CONFIRMED','TRANSP:OPAQUE','END:VEVENT','END:VCALENDAR'];
 return {filename:'jinmemo-'+sheet.code+'.ics',content:lines.map(fold).join('\r\n')+'\r\n'};
}
