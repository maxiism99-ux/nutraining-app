// Pagos y cobros de alumnos, dentro de la sección Alumnos (solo el profesional).
// Arriba: cobrado este mes, por cobrar, vencido y cobrado en el año. Un gráfico por semanas o meses
// (cobrado y pendiente según vencimiento). Abajo la lista con filtros y, al lado, «Nuevo cobro».
import {icon} from './icons.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pesos=new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0});
const $$=n=>pesos.format(n||0);
const corto=n=>n>=1e6?(Math.round(n/1e5)/10).toLocaleString('es-CL')+' M':n>=1e3?Math.round(n/1e3).toLocaleString('es-CL')+' mil':String(n);
const pad=n=>String(n).padStart(2,'0');
const dia=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const hoy=()=>dia(new Date());
const deFecha=f=>{const [a,m,d]=f.split('-').map(Number);return new Date(a,m-1,d);};
const lunes=f=>{const d=deFecha(f);d.setDate(d.getDate()-((d.getDay()+6)%7));return dia(d);};
const mes=f=>f.slice(0,7);
const fechaCorta=f=>deFecha(f).toLocaleDateString('es-CL',{day:'numeric',month:'short'});
const MEDIOS={transferencia:'Transferencia',efectivo:'Efectivo',tarjeta:'Tarjeta',mercadopago:'Mercado Pago',otro:'Otro'};
const pedir=async(ruta,opciones={})=>{const r=await fetch(ruta,{...opciones,headers:{'Content-Type':'application/json'}});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo completar.');return d;};
export const estadoDe=p=>p.pagado?'pagado':p.vence<hoy()?'vencido':'pendiente';

let compacto=false,raiz=null,pagos=[],fichas=[],escala='meses',filtro='abiertos',alumno='',pagando=null,alCambiar=()=>{};

function resumen(){
 const h=hoy(),m=mes(h),a=h.slice(0,4),suma=f=>pagos.filter(f).reduce((s,p)=>s+p.monto,0);
 const venc=pagos.filter(p=>estadoDe(p)==='vencido');
 const dato=(t,v,sub,icono,clase='')=>`<div class="nt-pago-dato ${clase}"><span class="nt-hub-dato-icono" aria-hidden="true">${icon(icono,{size:18})}</span><div><span>${t}</span><strong>${v}</strong><small>${sub}</small></div></div>`;
 return dato('Cobrado este mes',$$(suma(p=>p.pagado&&mes(p.pagado)===m)),(n=>`${n} ${n===1?'pago':'pagos'}`)(pagos.filter(p=>p.pagado&&mes(p.pagado)===m).length),'circle-check')
  +dato('Por cobrar',$$(suma(p=>estadoDe(p)==='pendiente')),`próximo: ${(()=>{const x=pagos.filter(p=>estadoDe(p)==='pendiente').sort((q,r)=>q.vence.localeCompare(r.vence))[0];return x?fechaCorta(x.vence):'—';})()}`,'clock')
  +dato('Vencido',$$(suma(p=>estadoDe(p)==='vencido')),venc.length?`${venc.length} ${venc.length===1?'cobro atrasado':'cobros atrasados'}`:'nada atrasado','calendar-days',venc.length?'es-alerta':'')
  +dato(`Cobrado en ${a}`,$$(suma(p=>p.pagado&&p.pagado.startsWith(a))),`${new Set(pagos.filter(p=>p.pagado&&p.pagado.startsWith(a)).map(p=>p.patientId)).size} clientes`,'chart-line');
}

// Gráfico: 12 meses o 12 semanas hasta el período actual (más los 2 próximos, para ver lo que viene).
function grafico(){
 const h=hoy(),periodos=[];
 if(escala==='meses'){const d=deFecha(h);d.setDate(1);d.setMonth(d.getMonth()-11);for(let i=0;i<14;i++){periodos.push({clave:dia(d).slice(0,7),etiqueta:d.toLocaleDateString('es-CL',{month:'short'}).replace('.',''),largo:d.toLocaleDateString('es-CL',{month:'long',year:'numeric'})});d.setMonth(d.getMonth()+1);}}
 else{const d=deFecha(lunes(h));d.setDate(d.getDate()-7*11);for(let i=0;i<14;i++){const f=dia(d);periodos.push({clave:f,etiqueta:fechaCorta(f),largo:'semana del '+fechaCorta(f)});d.setDate(d.getDate()+7);}}
 const de=escala==='meses'?mes:lunes,actual=de(h);
 for(const p of periodos){p.cobrado=pagos.filter(x=>x.pagado&&de(x.pagado)===p.clave).reduce((s,x)=>s+x.monto,0);p.pendiente=pagos.filter(x=>!x.pagado&&de(x.vence)===p.clave).reduce((s,x)=>s+x.monto,0);}
 const max=Math.max(1,...periodos.map(p=>p.cobrado+p.pendiente));
 const total=periodos.filter(p=>p.clave<=actual).reduce((s,p)=>s+p.cobrado,0),cuantos=periodos.filter(p=>p.clave<=actual&&p.cobrado).length;
 return `<div class="nt-pago-grafico-cab"><div><h2>Ingresos por ${escala==='meses'?'mes':'semana'}</h2><p>${$$(total)} cobrados en las últimas 12 ${escala}${cuantos?` · promedio ${$$(Math.round(total/12))}`:''}</p></div>
 <div class="nt-hub-filtros" role="group" aria-label="Ver por"><button type="button" class="nt-hub-chip" data-escala="semanas" aria-pressed="${escala==='semanas'}">Semanas</button><button type="button" class="nt-hub-chip" data-escala="meses" aria-pressed="${escala==='meses'}">Meses</button></div></div>
 <div class="nt-pago-leyenda"><span><i class="nt-barra-cobrado"></i>Cobrado</span><span><i class="nt-barra-pendiente"></i>Por cobrar (según vencimiento)</span></div>
 <div class="nt-pago-barras" role="list">${periodos.map(p=>`<div class="nt-pago-col${p.clave===actual?' es-actual':''}${p.clave>actual?' es-futuro':''}" role="listitem" aria-label="${esc(p.largo)}: ${$$(p.cobrado)} cobrado${p.pendiente?', '+$$(p.pendiente)+' por cobrar':''}" title="${esc(p.largo)}\nCobrado: ${$$(p.cobrado)}${p.pendiente?'\nPor cobrar: '+$$(p.pendiente):''}">
  <span class="nt-pago-valor">${p.cobrado?corto(p.cobrado):''}</span>
  <div class="nt-pago-pila">${p.pendiente?`<i class="nt-barra-pendiente" style="height:${(p.pendiente/max*100).toFixed(1)}%"></i>`:''}${p.cobrado?`<i class="nt-barra-cobrado" style="height:${(p.cobrado/max*100).toFixed(1)}%"></i>`:''}</div>
  <span class="nt-pago-etiqueta">${esc(p.etiqueta)}</span></div>`).join('')}</div>`;
}

const FILTROS=[['abiertos','Por cobrar',p=>!p.pagado],['vencido','Vencidos',p=>estadoDe(p)==='vencido'],['pagado','Pagados',p=>!!p.pagado],['todos','Todos',()=>true]];
function lista(){
 const f=FILTROS.find(x=>x[0]===filtro)[2];
 const l=pagos.filter(f).filter(p=>!alumno||p.patientId===alumno).sort((a,b)=>filtro==='pagado'?(b.pagado||'').localeCompare(a.pagado||''):!a.pagado&&!b.pagado?a.vence.localeCompare(b.vence):b.vence.localeCompare(a.vence));
 const nombres=[...new Map(pagos.map(p=>[p.patientId,p.nombre])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'es'));
 const total=l.reduce((s,p)=>s+p.monto,0);
 return `<div class="nt-hub-herramientas"><div class="nt-hub-filtros" role="group" aria-label="Filtrar cobros">${FILTROS.map(([id,t])=>`<button type="button" class="nt-hub-chip" data-filtro-pago="${id}" aria-pressed="${filtro===id}">${t}</button>`).join('')}</div>
  <label class="nt-pago-alumno"><span class="sr-only">Cliente</span><select data-alumno-pago><option value="">Todos los clientes</option>${nombres.map(([id,n])=>`<option value="${esc(id)}"${id===alumno?' selected':''}>${esc(n)}</option>`).join('')}</select></label></div>
 ${l.length?`<p class="nt-pago-total">${l.length} ${l.length===1?'cobro':'cobros'} · ${$$(total)}</p><ul class="nt-pago-lista">${l.map(fila).join('')}</ul>`
  :`<div class="nt-mensajes-vacio">${icon('circle-check',{size:20})}<p>${pagos.length?'No hay cobros con este filtro.':'<b>Aún no registras cobros.</b><br>Crea el primero en «Nuevo cobro»: puedes repetirlo varios meses de una vez.'}</p></div>`}`;
}
function fila(p){
 const e=estadoDe(p),etq={pagado:'Pagado',pendiente:'Pendiente',vencido:'Vencido'}[e];
 return `<li class="nt-pago-fila es-${e}" data-pago="${esc(p.id)}">
  <div class="nt-pago-fecha"><strong>${esc(fechaCorta(p.vence))}</strong><small>${p.vence.slice(0,4)}</small></div>
  <div class="nt-pago-info"><strong>${esc(p.nombre)}</strong><span>${esc(p.concepto||'Cobro')}${p.pagado?` · pagó el ${esc(fechaCorta(p.pagado))}${p.medio?' · '+esc(MEDIOS[p.medio]):''}`:''}</span></div>
  <span class="nt-pago-monto">${$$(p.monto)}</span><span class="nt-pago-estado es-${e}">${etq}</span>
  <div class="nt-pago-acciones">${pagando===p.id?`<form class="nt-pago-marcar" data-marcar="${esc(p.id)}"><label class="sr-only" for="nt-pago-dia-${esc(p.id)}">Día de pago</label><input id="nt-pago-dia-${esc(p.id)}" type="date" value="${hoy()}" max="${hoy()}" required><label class="sr-only" for="nt-pago-medio-${esc(p.id)}">Medio</label><select id="nt-pago-medio-${esc(p.id)}">${Object.entries(MEDIOS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button type="submit" class="primary">Guardar</button><button type="button" class="quiet" data-cancelar-pago>Cancelar</button></form>`
   :p.pagado?`<button type="button" class="quiet" data-deshacer="${esc(p.id)}">Marcar pendiente</button>`:`<button type="button" class="primary" data-pagar="${esc(p.id)}">${icon('check',{size:16})}Marcar pagado</button>`}
   ${pagando===p.id?'':`<button type="button" class="nt-alumnos-quitar nt-pago-borrar" data-borrar-pago="${esc(p.id)}" aria-label="Borrar cobro de ${esc(p.nombre)}">${icon('trash-2',{size:16})}</button>`}</div></li>`;
}

function formulario(){
 return `<section class="nt-hub-panel" aria-labelledby="nt-pago-nuevo-titulo"><h2 id="nt-pago-nuevo-titulo">Nuevo cobro</h2>
 <form class="nt-alumnos-form nt-pago-form" novalidate>
  <div class="nt-alumnos-campo"><label for="nt-pago-ficha">Cliente</label><select id="nt-pago-ficha" required><option value="">Elige un cliente</option>${fichas.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></div>
  <div class="nt-alumnos-campo"><label for="nt-pago-concepto">Concepto</label><input id="nt-pago-concepto" maxlength="120" value="Plan mensual" autocomplete="off"></div>
  <div class="nt-pago-par"><div class="nt-alumnos-campo"><label for="nt-pago-monto">Monto (CLP)</label><input id="nt-pago-monto" inputmode="numeric" placeholder="35.000" autocomplete="off" required></div>
   <div class="nt-alumnos-campo"><label for="nt-pago-vence">Vence</label><input id="nt-pago-vence" type="date" value="${hoy()}" required></div></div>
  <div class="nt-alumnos-campo"><label for="nt-pago-meses">Repetir</label><select id="nt-pago-meses"><option value="1">Solo este cobro</option><option value="3">3 meses seguidos</option><option value="6">6 meses seguidos</option><option value="12">12 meses seguidos</option></select></div>
  <label class="nt-alumnos-crear"><input id="nt-pago-ya" type="checkbox"><span><b>Ya lo pagó</b> (el primero queda como pagado hoy)</span></label>
  <div class="nt-alumnos-campo nt-pago-medio" hidden><label for="nt-pago-medio">Medio de pago</label><select id="nt-pago-medio">${Object.entries(MEDIOS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
  <button class="primary" type="submit">${icon('plus',{size:16})}<span>Guardar cobro</span></button>
 </form><p class="nt-alumnos-aviso nt-pago-aviso" role="status" aria-live="polite"></p></section>`;
}

function pintar(){
 if(!raiz)return;
 const foco=document.activeElement?.id,previo=raiz.querySelector('.nt-pago-form');const guardado=previo?Object.fromEntries([...previo.querySelectorAll('input,select')].map(i=>[i.id,i.type==='checkbox'?i.checked:i.value])):null;
 raiz.innerHTML=compacto?`<div class="nt-hub-cuerpo"><div class="nt-hub-principal"><section class="nt-pago-cobros" aria-label="Cobros">${lista()}</section></div>
 <aside class="nt-hub-lado">${formulario()}</aside></div>`:`<div class="nt-pago-resumen">${resumen()}</div>
 <div class="nt-hub-cuerpo"><div class="nt-hub-principal"><section class="nt-hub-panel nt-pago-grafico">${grafico()}</section><section class="nt-pago-cobros" aria-label="Cobros">${lista()}</section></div>
 <aside class="nt-hub-lado">${formulario()}</aside></div>`;
 if(guardado){for(const [id,v] of Object.entries(guardado)){const i=raiz.querySelector('#'+CSS.escape(id));if(!i)continue;if(i.type==='checkbox')i.checked=v;else i.value=v;}raiz.querySelector('.nt-pago-medio').hidden=!raiz.querySelector('#nt-pago-ya').checked;}
 if(foco)raiz.querySelector('#'+CSS.escape(foco))?.focus();
 const av=raiz.querySelector('.nt-pago-aviso');if(av){av.textContent=ultimoAviso[0];av.classList.toggle('es-error',ultimoAviso[1]);}
}
let ultimoAviso=['',false];
const aviso=(t,error=false)=>{ultimoAviso=[t,error];const p=raiz.querySelector('.nt-pago-aviso');if(p){p.textContent=t;p.classList.toggle('es-error',error);}};

export async function cargarPagos(){try{pagos=(await pedir('/api/pagos')).pagos;}catch{pagos=[];}return pagos;}
export function filtrarCobros(patientId){alumno=patientId||'';filtro='todos';pintar();}
export function pagosCargados(){return pagos;}
export async function pintarPagos(contenedor,lasFichas,cambio,opciones={}){
 compacto=!!opciones.compacto;fichas=lasFichas||[];alCambiar=cambio||alCambiar;
 if(raiz!==contenedor){raiz=contenedor;escuchar();}
 if(!raiz.childElementCount)raiz.innerHTML='<p class="nt-alumnos-vacio">Cargando cobros…</p>';
 await cargarPagos();pintar();
}
async function cambiado(){await cargarPagos();pintar();alCambiar();}
function escuchar(){
 raiz.addEventListener('click',async e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.escala){escala=t.dataset.escala;pintar();return;}
  if(t.dataset.filtroPago){filtro=t.dataset.filtroPago;pintar();return;}
  if(t.dataset.pagar){pagando=t.dataset.pagar;pintar();raiz.querySelector(`[data-marcar="${CSS.escape(pagando)}"] select`)?.focus();return;}
  if(t.matches('[data-cancelar-pago]')){pagando=null;pintar();return;}
  if(t.dataset.deshacer){t.disabled=true;try{await pedir('/api/pagos/'+t.dataset.deshacer,{method:'PUT',body:JSON.stringify({pagado:null,medio:''})});await cambiado();}catch(err){aviso(err.message,true);t.disabled=false;}return;}
  if(t.dataset.borrarPago){
   if(t.dataset.confirmar!=='1'){t.dataset.confirmar='1';t.classList.add('es-confirmar');t.innerHTML='Borrar';aviso('Pulsa «Borrar» otra vez para eliminar este cobro.');return;}
   t.disabled=true;try{await pedir('/api/pagos/'+t.dataset.borrarPago,{method:'DELETE'});aviso('Cobro borrado.');await cambiado();}catch(err){aviso(err.message,true);t.disabled=false;}}
 });
 raiz.addEventListener('change',e=>{
  if(e.target.matches('[data-alumno-pago]')){alumno=e.target.value;pintar();}
  if(e.target.id==='nt-pago-ya')raiz.querySelector('.nt-pago-medio').hidden=!e.target.checked;
 });
 raiz.addEventListener('input',e=>{if(e.target.id==='nt-pago-monto'){const d=e.target.value.replace(/\D/g,'');e.target.value=d?Number(d).toLocaleString('es-CL'):'';}});
 raiz.addEventListener('submit',async e=>{
  e.preventDefault();
  const m=e.target.closest('[data-marcar]');
  if(m){const b=m.querySelector('button[type=submit]');b.disabled=true;
   try{await pedir('/api/pagos/'+m.dataset.marcar,{method:'PUT',body:JSON.stringify({pagado:m.querySelector('input').value,medio:m.querySelector('select').value})});pagando=null;await cambiado();}catch(err){aviso(err.message,true);b.disabled=false;}return;}
  const f=e.target.closest('.nt-pago-form');if(!f)return;
  const patientId=f.querySelector('#nt-pago-ficha').value,monto=Number(f.querySelector('#nt-pago-monto').value.replace(/\D/g,'')),vence=f.querySelector('#nt-pago-vence').value,ya=f.querySelector('#nt-pago-ya').checked;
  if(!patientId){aviso('Elige el cliente.',true);f.querySelector('#nt-pago-ficha').focus();return;}
  if(!monto){aviso('Escribe el monto.',true);f.querySelector('#nt-pago-monto').focus();return;}
  if(!vence){aviso('Elige la fecha de vencimiento.',true);return;}
  const b=f.querySelector('button[type=submit]');b.disabled=true;
  try{const meses=Number(f.querySelector('#nt-pago-meses').value);
   await pedir('/api/pagos',{method:'POST',body:JSON.stringify({patientId,concepto:f.querySelector('#nt-pago-concepto').value,monto,vence,meses,pagado:ya?hoy():null,medio:ya?f.querySelector('#nt-pago-medio').value:''})});
   f.querySelector('#nt-pago-monto').value='';f.querySelector('#nt-pago-ya').checked=false;
   await cambiado();aviso(meses>1?`Listo: ${meses} cobros creados, uno por mes.`:'Cobro guardado.');}
  catch(err){aviso(err.message,true);}finally{const x=raiz.querySelector('.nt-pago-form button[type=submit]');if(x)x.disabled=false;}
 });
}
