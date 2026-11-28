const key='jinmemo-gift-checkout-handoff';
type Draft={name:string;phone:string;address:string;signature:string;expiresAt:number};
export function parseGiftHandoff(raw:string|null,signature:string,now=Date.now()):Draft|null{
 try{const data=JSON.parse(raw||'null');if(!data||data.signature!==signature||!Number.isFinite(data.expiresAt)||data.expiresAt<=now||data.expiresAt>now+1800000||typeof data.name!=='string'||data.name.length>120||typeof data.phone!=='string'||data.phone.length>25||typeof data.address!=='string'||data.address.length<8||data.address.length>500)return null;return data;}catch{return null;}
}
export function saveGiftHandoff(data:Omit<Draft,'expiresAt'>){try{sessionStorage.setItem(key,JSON.stringify({...data,expiresAt:Date.now()+1800000}));}catch{}}
export function readGiftHandoff(signature:string){try{return parseGiftHandoff(sessionStorage.getItem(key),signature);}catch{return null;}}
export function clearGiftHandoff(){try{sessionStorage.removeItem(key);}catch{}}
