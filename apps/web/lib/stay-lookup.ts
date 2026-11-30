export type StayLookupAuth={code:string;accessKey?:string;email?:string};
export function validStayLookup(value:unknown):StayLookupAuth|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Record<string,unknown>;
 if(typeof v.code!=='string'||!/^JH[A-F0-9]{10}$/.test(v.code))return null;
 if(v.accessKey!==undefined)return typeof v.accessKey==='string'&&/^[a-f0-9]{64}$/.test(v.accessKey)?{code:v.code,accessKey:v.accessKey}:null;
 if(typeof v.email!=='string')return null;
 const email=v.email.trim().toLowerCase();
 return email.length<=200&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?{code:v.code,email}:null;
}
export function restoreStayLookup(fragment:string,saved:string|null):StayLookupAuth|null{
 if(fragment){const parts=fragment.replace(/^#/,'').split(':');return parts.length===2?validStayLookup({code:parts[0],accessKey:parts[1]}):null;}
 try{return validStayLookup(JSON.parse(saved||'null'));}catch{return null;}
}
export function stayLookupIdentity(auth:StayLookupAuth|null){return auth?JSON.stringify([auth.code,auth.accessKey||'',auth.email?.trim().toLowerCase()||'']):'';}
