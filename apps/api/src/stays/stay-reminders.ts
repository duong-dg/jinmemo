import type {PoolClient} from 'pg';
import {z} from 'zod';

export const stayReminderInput=z.object({version:z.number().int().nonnegative(),enabled:z.boolean(),daysBefore:z.number().int().min(1).max(7),sendHour:z.number().int().min(6).max(20)}).strict();
export type StayReminderSettings=z.infer<typeof stayReminderInput>;
type Database=Pick<PoolClient,'query'>;
export async function readStayReminders(client:Database):Promise<StayReminderSettings>{
 const row=(await client.query("SELECT data,version FROM jinmemo_settings WHERE id='stay-reminders'")).rows[0];
 return row?{...row.data,version:row.version}:{version:0,enabled:false,daysBefore:1,sendHour:9};
}
const localDay=(now:Date)=>new Date(+now+7*3600000).toISOString().slice(0,10);
const addDays=(day:string,days:number)=>new Date(Date.parse(day+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);
export const stayReminderId=(id:string,checkIn:string)=>'REMINDER:'+id+':'+checkIn;
export function stayReminderAt(checkIn:string,settings:StayReminderSettings){return new Date(Date.parse(checkIn+'T00:00:00+07:00')-settings.daysBefore*86400000+settings.sendHour*3600000);}

export async function enqueueStayReminders(client:Database,now=new Date()){
 const settings=await readStayReminders(client);
 if(!settings.enabled||new Date(+now+7*3600000).getUTCHours()<settings.sendHour)return;
 const checkIn=addDays(localDay(now),settings.daysBefore);
 await client.query("INSERT INTO jinmemo_stay_mail(id,booking_id,event) SELECT 'REMINDER:'||id::text||':'||check_in,id,'REMINDER' FROM jinmemo_stay_bookings WHERE status='CONFIRMED' AND check_in=$1 ON CONFLICT(id) DO NOTHING",[checkIn]);
}

export function stayReminderDecision(row:{id:string;status:string;check_in:string},jobId:string,settings:StayReminderSettings,now=new Date()):{action:'SEND'}|{action:'SKIP';reason:string}|{action:'WAIT';nextAt:Date}{
 if(jobId!==stayReminderId(row.id,row.check_in))return {action:'SKIP',reason:'Ngày nhận phòng đã thay đổi.'};
 if(row.status!=='CONFIRMED')return {action:'SKIP',reason:'Đơn không còn ở trạng thái đã xác nhận phòng.'};
 if(localDay(now)>=row.check_in)return {action:'SKIP',reason:'Đã đến hoặc qua ngày nhận phòng; không gửi nhắc muộn.'};
 if(!settings.enabled)return {action:'WAIT',nextAt:new Date(+now+5*60000)};
 const due=stayReminderAt(row.check_in,settings);
 if(+now<+due)return {action:'WAIT',nextAt:due};
 return {action:'SEND'};
}
