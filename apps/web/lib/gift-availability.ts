type Item={id:string;parentId?:string;stock:number;unlimitedStock?:boolean};
type Cart=Record<string,{name:string;quantity:number}>;
export function giftAdditionLimit(items:Item[],cart:Cart,id:string){
 const item=items.find(row=>row.id===id);if(!item||!cart[id]&&Object.keys(cart).length>=20)return 0;
 const used=items.filter(row=>(row.parentId||row.id)===(item.parentId||item.id)).reduce((sum,row)=>sum+(cart[row.id]?.quantity||0),0);
 return Math.max(0,Math.min(50-(cart[id]?.quantity||0),item.unlimitedStock?50:item.stock-used));
}
export function giftCartAvailable(items:Item[],cart:Cart){
 return Object.entries(cart).every(([id,line])=>{const item=items.find(row=>row.id===id);if(!item||!Number.isInteger(line.quantity)||line.quantity<1||line.quantity>50)return false;const used=items.filter(row=>(row.parentId||row.id)===(item.parentId||item.id)).reduce((sum,row)=>sum+(cart[row.id]?.quantity||0),0);return item.unlimitedStock||used<=item.stock;});
}
