// Inicio: resumen de la consulta. Citas de hoy con su pago, planes por vencer, pacientes sin control,
// evaluaciones por mes, objetivos y cumpleaños con saludo.
import {icon} from './icons.js';
import {sinAgenda} from './modo-agenda.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PAGOS={pagado:'Pagada',abonado:'Abono pagado',pendiente:'Pago pendiente',esperando:'Esperando pago'},TOPE=4;
const leer=async r=>{const x=await fetch(r);if(!x.ok)throw new Error('No se pudo cargar.');return x.json();};
const corta=f=>new Date(f+'T12:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'short'}).replace('.',''),mesDe=(m,l='short')=>new Date(m+'-15T12:00:00').toLocaleDateString('es-CL',{month:l}).replace('.','');
const cuando=n=>n<0?`Venció hace ${-n} ${n===-1?'día':'días'}`:n===0?'Vence hoy':n===1?'Vence mañana':`Vence en ${n} días`;
let datos=null,citas=null,error=false,pidio=0,pidiendo=false;
const persona=(p,detalle,extra='')=>`<li><button type="button" class="ni-fila" data-ficha="${esc(p.id)}" data-nombre="${esc(p.nombre)}"><b>${esc(p.nombre)}</b><small>${esc(detalle)}</small></button>${extra}</li>`;
const tarjeta=(id,titulo,cuerpo,accion='')=>`<section class="ni-tarjeta" aria-labelledby="ni-${id}"><div class="nt-rapido-titulo"><h2 id="ni-${id}">${titulo}</h2>${accion}</div>${cuerpo}</section>`;
const nada=t=>`<p class="nt-rapido-nada">${t}</p>`,mas=(n,a)=>n>TOPE?`<button type="button" class="nt-button text" ${a}>Ver los ${n}</button>`:'';
function grafico(){
 const tope=Math.max(1,...datos.meses.map(m=>m.iniciales+m.controles)),total=datos.meses.reduce((n,m)=>n+m.iniciales+m.controles,0);if(!total)return nada('Cuando registres medidas, aquí verás cuántas evaluaciones haces cada mes.');
 return `<div class="ni-leyenda"><span><i class="es-control"></i>Controles</span><span><i class="es-inicial"></i>Primeras evaluaciones</span></div>
 <ul class="ni-barras">${datos.meses.map(m=>{const n=m.iniciales+m.controles,d=`${m.controles} ${m.controles===1?'control':'controles'} y ${m.iniciales} ${m.iniciales===1?'primera evaluación':'primeras evaluaciones'}`;return `<li tabindex="0" aria-label="${esc(mesDe(m.mes,'long'))}: ${d}"><span class="ni-globo" aria-hidden="true">${d}</span><b aria-hidden="true">${n||''}</b><span class="ni-pila" aria-hidden="true" style="height:${n/tope*100}%">${m.iniciales?`<i class="es-inicial" style="flex:${m.iniciales}"></i>`:''}${m.controles?`<i class="es-control" style="flex:${m.controles}"></i>`:''}</span><small aria-hidden="true">${esc(mesDe(m.mes))}</small></li>`;}).join('')}</ul>`;
}
function objetivos(){
 const l=datos.objetivos,tope=l[0]?.n||1;if(!l.length)return nada('Regístralo en la anamnesis de cada cliente y aquí verás qué busca tu consulta.');
 return `<ul class="ni-objetivos">${l.slice(0,6).map(o=>`<li><span>${esc(o.nombre)}</span><b>${o.n}</b><i aria-hidden="true"><i style="width:${o.n/tope*100}%"></i></i></li>`).join('')}</ul>${datos.sinObjetivo?`<p class="ni-nota">${datos.sinObjetivo} sin objetivo registrado.</p>`:''}`;
}
function pintar(){
 const s=document.querySelector('[data-rapido-resumen]');if(!s)return;
 if(!datos){s.innerHTML=error?`<p class="ni-error" role="status">No se pudo cargar el resumen de tu consulta. <button type="button" class="nt-button text" data-ni="reintentar">Reintentar</button></p>`:'';return;}
 if(!datos.pacientes&&!citas?.length){s.innerHTML='';return;}
 const d=datos,atender=[...d.vencen.map(p=>persona(p,'Pauta: '+cuando(p.en).toLowerCase())),...d.sinControl.map(p=>persona(p,p.ultimo?`Sin control hace ${p.dias} días`:`Aún sin controles, llegó hace ${p.dias} días`))];
 const html=(sinAgenda()||citas&&!citas.length?'':tarjeta('citas','Citas de hoy',citas===null?nada('No se pudo cargar tu agenda.'):`<ul>${citas.slice(0,TOPE).map(c=>`<li><button type="button" class="ni-fila ni-cita" data-ir="hub:agenda"><time>${esc(c.hora)}</time><span><b>${esc(c.nombre)}</b><small>${esc(c.servicio)}${['pendiente','esperando'].includes(c.pago)?' · '+PAGOS[c.pago].toLowerCase():''}</small></span></button></li>`).join('')}</ul>`,'<button type="button" class="nt-button text" data-ir="hub:agenda">Ver agenda</button>'))
 +(atender.length?tarjeta('atender','Por atender',`<ul>${atender.slice(0,TOPE).join('')}</ul>`,mas(atender.length,'data-ir="page:people" data-filtro-clientes="atender"')):'')
 +(d.cumpleanos.length?tarjeta('cumple','Cumpleaños',`<ul>${d.cumpleanos.slice(0,TOPE).map(p=>persona(p,`${p.en===0?'Hoy':p.en===1?'Mañana':new Date(p.fecha+'T12:00:00').toLocaleDateString('es-CL',{weekday:'long',day:'numeric'})} cumple ${p.anos}`,`<button type="button" class="nt-button text" data-ni-saludo="${esc(p.id)}" aria-label="Saludar a ${esc(p.nombre)}">Saludar</button>`)).join('')}</ul>`):'');
 const cifras=`<details class="ni-estadisticas"><summary>Estadísticas de tu consulta${icon('chevron-down',{size:18})}</summary><div class="ni-rejilla es-dos">${tarjeta('meses','Evaluaciones por mes',grafico())}${tarjeta('objetivos','Objetivos de tus clientes',objetivos())}</div></details>`;
 for(const [c,h] of [[s,html],[document.querySelector('[data-rapido-cifras]'),cifras]])if(c&&c.dataset.html!==h){c.dataset.html=h;c.innerHTML=h;}
}
async function cargar(){
 if(pidiendo)return;pidiendo=true;pidio=Date.now();
 try{const hoy=new Date().toLocaleDateString('sv'),[d,a]=await Promise.all([leer('/api/inicio'),sinAgenda()?null:leer(`/api/agenda?desde=${hoy}&dias=1`).catch(()=>null)]);datos=d;citas=a?a.citas:null;error=false;}catch{error=true;}finally{pidiendo=false;}pintar();
}
// El saludo se propone y lo envías tú: por la app si ya la usa, o por WhatsApp si tienes su teléfono.
async function saludar(id,b){
 const p=datos.cumpleanos.find(x=>x.id===id);if(!p)return;const texto=`Hola ${p.nombre.split(/\s+/)[0]}, te deseo un muy feliz cumpleaños${p.en===0?'':' por adelantado'}. Que tengas un gran día.`;
 if(p.app){const m=await import('./mensajes-ui.js');await m.abrirMensajes(id);const t=document.querySelector('#nt-chat-texto');if(t&&!t.value.trim()){t.value=texto;t.dispatchEvent(new Event('input',{bubbles:true}));t.focus();}return;}
 let n=p.telefono.replace(/\D/g,'');if(n.length===9)n='56'+n;if(n.length>=11&&n.length<=15){open(`https://wa.me/${n}?text=${encodeURIComponent(texto)}`,'_blank','noopener');return;}
 try{await navigator.clipboard.writeText(texto);b.textContent='Saludo copiado';}catch{b.textContent='Agrega su teléfono';}
}
document.addEventListener('click',async e=>{
 const s=e.target.closest('[data-ni-saludo]');if(s)return saludar(s.dataset.niSaludo,s);const b=e.target.closest('[data-ni]');if(!b)return;
 if(b.dataset.ni==='reintentar'){error=false;cargar();}else (await import('./consulta-ui.js')).abrirConsulta({vista:'pacientes',filtro:'control'});
});
const mirar=()=>{const s=document.querySelector('[data-rapido-resumen]');if(s&&!s.dataset.visto){s.dataset.visto='1';pintar();if(Date.now()-pidio>5000)cargar();}};
new MutationObserver(mirar).observe(document.querySelector('main'),{childList:true,subtree:true});mirar();
document.addEventListener('nt-modo-agenda',cargar);document.addEventListener('patients-updated',()=>{pidio=0;});
