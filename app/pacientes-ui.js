// Pacientes (versión web): suma a la lista la foto, si está en línea y su próxima cita. Los mensajes ya los trae
// mensajes-ui.js; aquí solo se pide la agenda, cuando se abre la sección y como máximo cada 2 minutos.
import {sinAgenda} from './modo-agenda.js';
let pidio=0;
async function citas(){
 if(sinAgenda()||Date.now()-pidio<120000)return;pidio=Date.now();
 try{const h=new Date().toLocaleDateString('sv'),r=await fetch(`/api/agenda?desde=${h}&dias=31`);if(!r.ok)return;const d=await r.json(),ahora=new Date().toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false}),m=new Map();
  for(const c of [...(d.citas||[])].sort((a,b)=>(a.fecha+a.hora).localeCompare(b.fecha+b.hora))){const id=c.patientId||c.pacienteId||c.paciente?.id;if(id&&(!c.estado||c.estado==='confirmada')&&c.fecha+c.hora>=h+ahora&&!m.has(id))m.set(id,{fecha:c.fecha,hora:c.hora});}
  window.ntCitas=m;document.dispatchEvent(new CustomEvent('nt-personas'));}catch(e){console.warn('Citas:',e);}
}
const mirar=()=>{if(document.body.dataset.brandPage==='people')citas();};
new MutationObserver(mirar).observe(document.body,{attributes:true,attributeFilter:['data-brand-page']});mirar();
document.addEventListener('nt-modo-agenda',()=>{pidio=0;window.ntCitas=null;mirar();});
