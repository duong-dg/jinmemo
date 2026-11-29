export type StayConfirmationSheet={code:string;version:number;status:string;paymentStatus:string;total:number;hotelName:string;roomName:string;address:string;checkIn:string;checkOut:string;checkInTime:string;checkOutTime:string;rooms:number;adults:number;children:number;nights:number;guest:{name:string;email:string;phone:string;note:string};policy:string;confirmation:{reference:string;instructions:string;instructionsEn:string;confirmedAt:string|null}};

type PrintPage={location:{pathname:string;search:string;hash:string};history:{state:unknown;replaceState:(data:unknown,unused:string,url?:string|URL|null)=>void};print:()=>void;addEventListener:(event:'beforeprint'|'afterprint',listener:()=>void)=>void;removeEventListener:(event:'beforeprint'|'afterprint',listener:()=>void)=>void};
// Browser headers/footers may print the page URL. Strip query/hash before opening the print dialog.
export function installStayPrintPrivacy(page:PrintPage,document:{title:string},title:string){
 let previous:{path:string;url:string;title:string}|null=null;
 const prepare=()=>{if(previous)return;const {pathname,search,hash}=page.location;previous={path:pathname,url:pathname+search+hash,title:document.title};page.history.replaceState(page.history.state,'',pathname);document.title=title;};
 const restore=()=>{if(!previous)return;const saved=previous;previous=null;if(page.location.pathname===saved.path&&!page.location.search&&!page.location.hash)page.history.replaceState(page.history.state,'',saved.url);if(document.title===title)document.title=saved.title;};
 page.addEventListener('beforeprint',prepare);page.addEventListener('afterprint',restore);
 return {print(){prepare();try{page.print();}catch(error){restore();throw error;}},dispose(){page.removeEventListener('beforeprint',prepare);page.removeEventListener('afterprint',restore);restore();}};
}
