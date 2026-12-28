// Calendar dates use the consultation's Chilean timezone, independent of UTC/device locale.
export const consultationTimeZone='America/Santiago';
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:consultationTimeZone,year:'numeric',month:'2-digit',day:'2-digit'});
export function today(now=new Date()){
 const p=Object.fromEntries(dayFormat.formatToParts(now).map(x=>[x.type,x.value]));
 return `${p.year}-${p.month}-${p.day}`;
}
export const programAnchor=(start,day=today())=>start>day?start:day;
export function dayTracker(onChange,clock=()=>new Date()){
 let previous=today(clock());
 return ()=>{const date=today(clock());if(date===previous)return false;const old=previous;previous=date;onChange({previous:old,today:date});return true;};
}
// One lightweight clock for all screens. Resume checks handle sleep/background tabs.
export function startDayClock(win=window,doc=document,clock=()=>new Date()){
 const check=dayTracker(detail=>doc.dispatchEvent(new CustomEvent('nutraining-day-changed',{detail})),clock);
 const visible=()=>{if(!doc.hidden)check();};
 win.addEventListener('focus',check);win.addEventListener('pageshow',check);doc.addEventListener('visibilitychange',visible);
 const timer=win.setInterval(visible,30000);
 return ()=>{win.clearInterval(timer);win.removeEventListener('focus',check);win.removeEventListener('pageshow',check);doc.removeEventListener('visibilitychange',visible);};
}
// «Guardado hace 5 s», para los indicadores de guardado.
export function hace(t,ahora=Date.now()){const s=Math.max(0,Math.round((ahora-t)/1000));return s<3?'Guardado recién':s<60?`Guardado hace ${s} s`:s<3600?`Guardado hace ${Math.floor(s/60)} min`:'Guardado el '+new Date(t).toLocaleString('es-CL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});}
