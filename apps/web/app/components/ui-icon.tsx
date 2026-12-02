type IconName='arrow-up-right'|'arrow-right'|'arrow-left'|'arrow-up'|'arrow-down'|'chevron-down'|'ticket'|'car'|'gift'|'bed'|'sparkle'|'pin';
const paths:Record<IconName,string>={
 'arrow-up-right':'M6 18 18 6M6 6h12v12',
 'arrow-right':'M4 12h16m-6-6 6 6-6 6',
 'arrow-left':'M20 12H4m6-6-6 6 6 6',
 'arrow-up':'M12 20V4m-6 6 6-6 6 6',
 'arrow-down':'M12 4v16m-6-6 6 6 6-6',
 'chevron-down':'m6 9 6 6 6-6',
 ticket:'M15 4H4v5a3 3 0 0 1 0 6v5h16v-5a3 3 0 0 1 0-6V4h-5Zm0 0v2m0 4v4m0 4v2',
 car:'m5 9 2-5h10l2 5M5 9h14a2 2 0 0 1 2 2v7H3v-7a2 2 0 0 1 2-2ZM6 13h1m10 0h1M5 18v2m14-2v2',
 gift:'M3 8h18v4H3V8Zm2 4v8h14v-8M12 8v12m0-12H8a3 3 0 1 1 3-3l1 3Zm0 0h4a3 3 0 1 0-3-3l-1 3Z',
 bed:'M3 18V5m0 13h18m0 2v-9H3m3 0V7h5v4m2 0V7h5v4M3 18v2',
 sparkle:'m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z',
 pin:'M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
};
// Explicit SVG geometry avoids platform-dependent Unicode / emoji arrow glyphs.
export function UiIcon({name='arrow-up-right',size=18,className=''}:{name?:IconName;size?:number;className?:string}){return <svg className={'ui-icon '+className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={{display:'inline-block',verticalAlign:'middle',flexShrink:0}}><path d={paths[name]}/></svg>;}
