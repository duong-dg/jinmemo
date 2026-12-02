import type {Pool,PoolClient} from 'pg';
import {financialChecks} from './financial-queries';
export type QueryCheck={key:string;label:string;ok:boolean;code?:string;message?:string};
const messages:Record<string,string>={'42883':'Kiểu dữ liệu hoặc hàm SQL chưa tương thích.','42P01':'Thiếu bảng dữ liệu. Kiểm tra bản cập nhật API.','42703':'Thiếu cột dữ liệu. Kiểm tra bản cập nhật API.','57014':'Truy vấn kiểm tra quá thời gian.','55P03':'Dữ liệu đang được cập nhật cấu trúc. Thử lại sau.','42501':'Tài khoản cơ sở dữ liệu thiếu quyền kiểm tra.','22P02':'Kiểu tham số truy vấn không phù hợp.'};
function failure(error:unknown){const raw=(error as {code?:unknown})?.code,code=typeof raw==='string'&&/^[A-Z0-9]{5}$/.test(raw)?raw:'UNAVAILABLE';return {code,message:messages[code]||'Chưa kiểm tra được truy vấn. Xem log API để chẩn đoán.'};}
export async function checkFinancialQueries(pool:Pick<Pool,'connect'>){
 let client:PoolClient|undefined;const checks:QueryCheck[]=[];
 try{client=await pool.connect();await client.query('BEGIN READ ONLY');await client.query("SET LOCAL statement_timeout='3s'");await client.query("SET LOCAL lock_timeout='1s'");
  for(const check of financialChecks){await client.query('SAVEPOINT financial_query_check');try{await client.query('EXPLAIN '+check.sql,[...check.values]);checks.push({key:check.key,label:check.label,ok:true});}catch(error){await client.query('ROLLBACK TO SAVEPOINT financial_query_check');checks.push({key:check.key,label:check.label,ok:false,...failure(error)});}await client.query('RELEASE SAVEPOINT financial_query_check');}
 }catch(error){checks.push({key:'database',label:'Kết nối và phiên kiểm tra PostgreSQL',ok:false,...failure(error)});}finally{if(client){let broken=false;try{await client.query('ROLLBACK');}catch{broken=true;}client.release(broken?new Error('PostgreSQL diagnostic rollback failed'):undefined);}}
 return {ok:checks.length===financialChecks.length&&checks.every(check=>check.ok),checkedAt:new Date().toISOString(),checks};
}
