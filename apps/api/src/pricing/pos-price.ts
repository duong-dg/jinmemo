import {BadRequestException} from '@nestjs/common';
import {z} from 'zod';
export const posPriceInput=z.record(z.string().regex(/^(ADULT|CHILD|SENIOR|LOCAL_ADULT|LOCAL_CHILD|LOCAL_SENIOR)$/),z.number().int().min(0).max(100000000));
export function applyPosPrices<T extends {total:number;lines:{customerType:string;quantity:number;unitPrice:number;subtotal:number;originalUnitPrice?:number;unitDiscount?:number}[]}>(quote:T,prices?:Record<string,number>):T{
 if(!prices||!Object.keys(prices).length)return quote;
 const parsed=posPriceInput.safeParse(prices);if(!parsed.success)throw new BadRequestException('Giá bán tại quầy phải là số nguyên từ 0 đến 100.000.000đ.');
 if(Object.keys(prices).some(key=>!quote.lines.some(line=>line.customerType===key)))throw new BadRequestException('Chỉ chỉnh giá nhóm khách đang mua.');
 const lines=quote.lines.map(line=>prices[line.customerType]===undefined?line:{...line,originalUnitPrice:line.unitPrice,unitPrice:prices[line.customerType],unitDiscount:Math.max(0,line.unitPrice-prices[line.customerType]),subtotal:prices[line.customerType]*line.quantity});
 return {...quote,lines,total:lines.reduce((sum,line)=>sum+line.subtotal,0)};
}
