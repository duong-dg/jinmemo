export async function lookupBundlePayment(code:string,accessKey:string,signal?:AbortSignal,request:typeof fetch=fetch):Promise<'PAID'|'UNPAID'>{
 const response=await request('/api/v1/payments/bundles/lookup',{
  method:'POST',headers:{'Content-Type':'application/json','X-JinMemo-Request':'1'},
  body:JSON.stringify({code,accessKey}),cache:'no-store',signal,
 });
 if(!response.ok)throw new Error('Payment status could not be checked.');
 let result:unknown;
 try{result=await response.json();}catch{throw new Error('Invalid payment status response.');}
 if(!result||typeof result!=='object'||!('code' in result)||result.code!==code||!('paymentStatus' in result)||(result.paymentStatus!=='PAID'&&result.paymentStatus!=='UNPAID'))throw new Error('Invalid payment status response.');
 return result.paymentStatus;
}
