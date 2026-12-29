// «Mi consulta» (versión web, solo el profesional): una sección propia del menú con el negocio en un lugar.
// Resumen: ingreso mensual de los planes, lo cobrado, lo pendiente y un gráfico de 12 meses más 3 proyectados.
// Pacientes: cada uno con su plan, acceso de alumno, control, pauta y entrenamiento; lo que falta se ve vacío
// y se completa desde ahí. Planes: lo que ofrece y cuánto aporta cada uno. Cobros: la lista de siempre.
import {icon} from './icons.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pesos=new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0});
const $$=n=>pesos.format(Math.round(n||0));
const corto=n=>n>=1e6?(Math.round(n/1e5)/10).toLocaleString('es-CL')+' M':n>=1e3?Math.round(n/1e3).toLocaleString('es-CL')+' mil':String(Math.round(n));
const pad=n=>String(n).padStart(2,'0');
const hoy=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;};
const mesDe=(f,n=0)=>{const [a,m]=f.split('-').map(Number),t=a*12+(m-1)+n;return `${Math.floor(t/12)}-${pad(t%12+1)}`;};
const nombreMes=(m,largo=false)=>new Date(Number(m.slice(0,4)),Number(m.slice(5,7))-1,1).toLocaleDateString('es-CL',largo?{month:'long',year:'numeric'}:{month:'short'}).replace('.','');
const fechaCorta=f=>{const [a,m,d]=f.split('-').map(Number);return new Date(a,m-1,d).toLocaleDateString('es-CL',{day:'numeric',month:'short'});};
const dias=f=>Math.round((Date.parse(hoy()+'T12:00:00')-Date.parse(f.slice(0,10)+'T12:00:00'))/864e5);
const iniciales=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(p=>p[0]||'').join('').toUpperCase()||'?';
const PERIODOS={mensual:[1,'al mes','Mensual'],trimestral:[3,'cada 3 meses','Trimestral'],semestral:[6,'cada 6 meses','Semestral'],anual:[12,'al año','Anual']};
const SERVICIOS={ambos:'Nutrición y entrenamiento',nutricion:'Nutrición',entrenamiento:'Entrenamiento'};
const tocaCobro=(inicio,periodo,mes)=>{const dif=(Number(mes.slice(0,4))*12+Number(mes.slice(5,7)))-(Number(inicio.slice(0,4))*12+Number(inicio.slice(5,7)));return dif>=0&&dif%PERIODOS[periodo][0]===0;};
const pedir=async(ruta,opciones={})=>{const r=await fetch(ruta,{...opciones,headers:{'Content-Type':'application/json'}});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo completar.');return d;};
const CONTROL_AL_DIA=45;

const hub=document.createElement('section');hub.id='nt-consulta';hub.className='nt-hub nt-consulta';hub.hidden=true;hub.setAttribute('aria-labelledby','nt-consulta-titulo');
hub.innerHTML=`<div class="nt-hub-cab"><div><h1 id="nt-consulta-titulo">Mi consulta</h1>
 <p class="nt-alumnos-sub">Tus planes, lo que ganas cada mes y lo que le falta a cada paciente, en un solo lugar.</p></div>
 <div class="cs-cab-acciones"></div></div>
<div class="nt-hub-pestanas" role="tablist" aria-label="Apartados de Mi consulta">
 <button type="button" role="tab" id="cs-tab-resumen" aria-controls="cs-resumen" aria-selected="true" data-cs-vista="resumen">${icon('chart-line',{size:16})}Resumen</button>
 <button type="button" role="tab" id="cs-tab-pacientes" aria-controls="cs-pacientes" aria-selected="false" tabindex="-1" data-cs-vista="pacientes">${icon('users',{size:16})}Pacientes<span class="cs-tab-n" data-cs-n="pacientes"></span></button>
 <button type="button" role="tab" id="cs-tab-planes" aria-controls="cs-planes" aria-selected="false" tabindex="-1" data-cs-vista="planes">${icon('layers',{size:16})}Planes<span class="cs-tab-n" data-cs-n="planes"></span></button>
 <button type="button" role="tab" id="cs-tab-cobros" aria-controls="cs-cobros" aria-selected="false" tabindex="-1" data-cs-vista="cobros">${icon('wallet',{size:16})}Cobros<span class="cs-tab-n es-alerta" data-cs-n="cobros"></span></button>
</div>
<p class="nt-alumnos-aviso cs-aviso" role="status" aria-live="polite"></p>
<div id="cs-resumen" class="cs-vista" role="tabpanel" aria-labelledby="cs-tab-resumen"><p class="cs-cargando" role="status">Cargando tu consulta…</p></div>
<div id="cs-pacientes" class="cs-vista" role="tabpanel" aria-labelledby="cs-tab-pacientes" hidden></div>
<div id="cs-planes" class="cs-vista" role="tabpanel" aria-labelledby="cs-tab-planes" hidden></div>
<div id="cs-cobros" class="cs-vista" role="tabpanel" aria-labelledby="cs-tab-cobros" hidden></div>`;
const $=s=>hub.querySelector(s);
const aviso=(t,error=false)=>{const p=$('.cs-aviso');p.textContent=t;p.classList.toggle('es-error',error);};

let datos={planes:[],suscripciones:[],cartera:[],cobrosGenerados:[]},pagos=[],vista='resumen',filtro='todos',asignando=null,editandoPlan=null,pagosMod=null,cargado=false;

// ---------- cálculos ----------
function calcular(){
 const planes=new Map(datos.planes.map(p=>[p.id,p]));
 const vigente=new Map();for(const s of datos.suscripciones)if(s.estado!=='terminada')vigente.set(s.patientId,{...s,plan:planes.get(s.planId)});
 const activos=datos.cartera.filter(p=>p.activo);
 const subsActivas=[...vigente.values()].filter(s=>s.estado==='activa'&&s.plan);
 const mrr=subsActivas.reduce((t,s)=>t+s.plan.mensual,0);
 const promedio=subsActivas.length?mrr/subsActivas.length:(datos.planes.filter(p=>!p.archivado).length?datos.planes.filter(p=>!p.archivado).reduce((t,p)=>t+p.mensual,0)/datos.planes.filter(p=>!p.archivado).length:0);
 const sinPlan=activos.filter(p=>!vigente.has(p.id));
 // Lo que incluye su plan manda; sin plan, lo que dice su ficha.
 const servicio=p=>vigente.get(p.id)?.plan?.servicio||p.servicio;
 const necesita=(p,d)=>d==='pauta'?servicio(p)!=='entrenamiento':d==='entreno'?servicio(p)!=='nutricion':true;
 const cumple={
  plan:p=>vigente.has(p.id),
  alumno:p=>p.alumno==='activo',
  control:p=>!!p.ultimoControl&&dias(p.ultimoControl)<=CONTROL_AL_DIA,
  pauta:p=>p.pauta==='vigente',
  entreno:p=>p.entrenamiento.publicadas>0};
 const generados=new Set(datos.cobrosGenerados),mes=mesDe(hoy());
 const porGenerar=subsActivas.filter(s=>tocaCobro(s.inicio,s.plan.periodo,mes)&&!generados.has(s.id+'|'+mes));
 return {servicio,planes,vigente,activos,subsActivas,mrr,promedio,sinPlan,necesita,cumple,porGenerar,generados,mes};
}
const DIMENSIONES=[['plan','Con plan asignado','layers'],['alumno','Ven su plan en el celular','smartphone'],['control','Control en los últimos 45 días','ruler'],['pauta','Pauta de alimentación vigente','utensils'],['entreno','Entrenamiento publicado esta semana','dumbbell']];
const faltantes=(p,c)=>p.activo?DIMENSIONES.filter(([d])=>c.necesita(p,d)&&!c.cumple[d](p)).map(([d])=>d):[];

// ---------- cabecera ----------
function pintarCabecera(c){
 const n=c.porGenerar.length,total=c.porGenerar.reduce((t,s)=>t+s.plan.precio,0);
 $('.cs-cab-acciones').innerHTML=n?`<button type="button" class="primary nt-hub-nuevo" data-cobrar-mes>${icon('wallet',{size:16})}<span>Generar ${n} ${n===1?'cobro':'cobros'} de ${esc(nombreMes(c.mes,true).split(' ')[0])} · ${$$(total)}</span></button>`
  :`<button type="button" class="primary nt-hub-nuevo" data-cs-ir="planes" data-nuevo-plan>${icon('plus',{size:16})}<span>Nuevo plan</span></button>`;
 const pend=pagos.filter(p=>!p.pagado&&p.vence<hoy()).length,conFalta=c.activos.filter(p=>faltantes(p,c).length).length;
 hub.querySelector('[data-cs-n="pacientes"]').textContent=conFalta?String(conFalta):'';
 hub.querySelector('[data-cs-n="pacientes"]').title=conFalta?`${conFalta} con algo por completar`:'';
 hub.querySelector('[data-cs-n="planes"]').textContent=datos.planes.filter(p=>!p.archivado).length||'';
 hub.querySelector('[data-cs-n="cobros"]').textContent=pend?String(pend):'';
 hub.querySelector('[data-cs-n="cobros"]').title=pend?`${pend} vencidos`:'';
}

// ---------- resumen ----------
function serieMeses(c){
 const actual=c.mes,meses=[];
 for(let i=-11;i<=3;i++){const m=mesDe(actual+'-01',i);
  const cobrado=pagos.filter(p=>p.pagado&&p.pagado.slice(0,7)===m).reduce((t,p)=>t+p.monto,0);
  const pendiente=pagos.filter(p=>!p.pagado&&p.vence.slice(0,7)===m).reduce((t,p)=>t+p.monto,0);
  // Proyectado: lo que tus planes activos cobrarían ese mes y aún no está registrado como cobro.
  const proyectado=m>=actual?c.subsActivas.filter(s=>tocaCobro(s.inicio,s.plan.periodo,m)&&!c.generados.has(s.id+'|'+m)).reduce((t,s)=>t+s.plan.precio,0):0;
  meses.push({m,cobrado,pendiente,proyectado,futuro:m>actual,actual:m===actual});}
 return meses;
}
function grafico(c){
 const meses=serieMeses(c),W=Math.max(320,Math.min(1100,($('#cs-resumen')?.clientWidth||900))),H=W<560?220:260,izq=52,der=12,arriba=16,abajo=30;
 if(!c.mrr&&!meses.some(x=>x.cobrado+x.pendiente+x.proyectado))return `<div class="cs-grafico-vacio"><p>Aún no hay ingresos que mostrar.</p><p>Cuando asignes un plan a tus pacientes, aquí verás lo cobrado, lo por cobrar y lo que viene cada mes.</p></div>`;
 const max=Math.max(1,c.mrr,...meses.map(x=>x.cobrado+x.pendiente+x.proyectado));
 const paso=niceStep(max),tope=Math.ceil(max/paso)*paso,ancho=(W-izq-der)/meses.length,barra=Math.max(8,Math.min(34,ancho*.56));
 const y=v=>arriba+(H-arriba-abajo)*(1-v/tope);
 let svg=`<svg class="cs-grafico" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Ingresos por mes: cobrado, por cobrar y proyectado por tus planes">
 <defs><pattern id="cs-trama" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" class="cs-trama-fondo"/><line x1="0" y1="0" x2="0" y2="6" class="cs-trama-linea"/></pattern></defs>`;
 for(let v=0;v<=tope;v+=paso)svg+=`<line class="cs-grid" x1="${izq}" x2="${W-der}" y1="${y(v)}" y2="${y(v)}"/><text class="cs-eje" x="${izq-8}" y="${y(v)+4}" text-anchor="end">${v?corto(v):'0'}</text>`;
 meses.forEach((x,i)=>{
  const cx=izq+ancho*i+ancho/2,x0=cx-barra/2;let base=y(0);
  const seg=(v,cls)=>{if(!v)return '';const h=Math.max(3,y(0)-y(v)),gap=base<y(0)?2:0,top=base-h;const r=`<path class="${cls}" d="${rect(x0,top,barra,h-gap)}"/>`;base=top;return r;};
  svg+=`<g class="cs-col${x.actual?' es-actual':''}${x.futuro?' es-futuro':''}" data-cs-mes="${i}">${seg(x.cobrado,'cs-cobrado')}${seg(x.pendiente,'cs-pendiente')}${seg(x.proyectado,'cs-proyectado')}
   <rect class="cs-hit" x="${izq+ancho*i}" y="${arriba}" width="${ancho}" height="${H-arriba-abajo}"/>
   <text class="cs-eje${x.actual?' es-actual':''}" x="${cx}" y="${H-10}" text-anchor="middle">${ancho<34&&!x.actual&&(i+1)%2?'':esc(nombreMes(x.m))}</text></g>`;
 });
 if(c.mrr)svg+=`<line class="cs-meta" x1="${izq}" x2="${W-der}" y1="${y(c.mrr)}" y2="${y(c.mrr)}"/><text class="cs-meta-txt" x="${W-der}" y="${y(c.mrr)-6}" text-anchor="end">Tus planes: ${$$(c.mrr)} al mes</text>`;
 svg+='</svg>';
 hub._meses=meses;
 return svg;
}
// Barra con las esquinas de arriba redondeadas (4px) y la base recta, apoyada en el eje.
function rect(x,y,w,h){const r=Math.min(4,w/2,h);return `M${x},${y+h}V${y+r}Q${x},${y} ${x+r},${y}H${x+w-r}Q${x+w},${y} ${x+w},${y+r}V${y+h}Z`;}
function niceStep(max){const bruto=max/4,e=10**Math.floor(Math.log10(bruto)),f=bruto/e;return Math.max(1,(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e);}

function pintarResumen(c){
 const mes=c.mes,cobradoMes=pagos.filter(p=>p.pagado&&p.pagado.slice(0,7)===mes).reduce((t,p)=>t+p.monto,0);
 const porCobrar=pagos.filter(p=>!p.pagado&&p.vence>=hoy()).reduce((t,p)=>t+p.monto,0),vencidos=pagos.filter(p=>!p.pagado&&p.vence<hoy()),vencido=vencidos.reduce((t,p)=>t+p.monto,0);
 const anterior=pagos.filter(p=>p.pagado&&p.pagado.slice(0,7)===mesDe(mes+'-01',-1)).reduce((t,p)=>t+p.monto,0);
 const potencial=c.sinPlan.length*c.promedio;
 const metrica=(t,v,sub,cls='')=>`<div class="cs-metrica ${cls}"><span>${t}</span><strong>${v}</strong><small>${sub}</small></div>`;
 $('#cs-resumen').innerHTML=`<section class="cs-hero" aria-label="Ingresos">
  <div class="cs-hero-principal"><span>Ingreso mensual de tus planes</span><strong>${$$(c.mrr)}</strong>
   <small>${c.subsActivas.length?`${c.subsActivas.length} ${c.subsActivas.length===1?'paciente con plan activo':'pacientes con plan activo'} · ${$$(c.promedio)} en promedio`:'Asigna un plan a tus pacientes para ver cuánto ganas al mes.'}</small></div>
  <div class="cs-metricas">
   ${metrica(`Cobrado en ${esc(nombreMes(mes,true).split(' ')[0])}`,$$(cobradoMes),anterior?`En ${esc(nombreMes(mesDe(mes+'-01',-1),true).split(' ')[0])}: ${$$(anterior)}`:'sin cobros el mes anterior')}
   ${metrica('Por cobrar',$$(porCobrar),`${(n=>n===1?'1 cobro al día':n+' cobros al día')(pagos.filter(p=>!p.pagado&&p.vence>=hoy()).length)}`)}
   ${metrica('Vencido',$$(vencido),vencidos.length?`${vencidos.length} ${vencidos.length===1?'cobro atrasado':'cobros atrasados'}`:'nada atrasado',vencidos.length?'es-alerta':'')}
  </div></section>
 <section class="cs-panel cs-grafico-panel" aria-labelledby="cs-graf-titulo">
  <div class="cs-panel-cab"><div><h2 id="cs-graf-titulo">Ingresos por mes</h2><p>Últimos 12 meses y los 3 que vienen, según tus planes activos.</p></div>
   <button type="button" class="cs-link" data-cs-tabla aria-expanded="false">${icon('table-2',{size:16})}Ver tabla</button></div>
  <div class="cs-leyenda"><span><i class="cs-cobrado"></i>Cobrado</span><span><i class="cs-pendiente"></i>Por cobrar</span><span><i class="cs-proyectado"></i>Proyectado por tus planes</span>${c.mrr?'<span><i class="cs-meta-i"></i>Ingreso mensual de tus planes</span>':''}</div>
  <div class="cs-lienzo">${grafico(c)}<div class="cs-tip" hidden></div></div>
  <div class="cs-tabla-graf" hidden>${tablaMeses()}</div>
 </section>
 <section class="cs-panel" aria-labelledby="cs-completa-titulo">
  <div class="cs-panel-cab"><div><h2 id="cs-completa-titulo">Completa tu consulta</h2><p>${c.activos.length?`De tus ${c.activos.length} pacientes activos, cuántos tienen cada cosa al día.`:'Cuando tengas pacientes activos, aquí verás qué le falta a cada uno.'}</p></div></div>
  ${potencial>0?`<button type="button" class="cs-potencial" data-cs-filtro="plan">${icon('trending-up',{size:20})}<span><b>${c.sinPlan.length} ${c.sinPlan.length===1?'paciente activo no tiene':'pacientes activos no tienen'} plan.</b> Con un plan de ${$$(c.promedio)} al mes sumarías <b>${$$(potencial)} al mes</b>.</span>${icon('arrow-right',{size:16})}</button>`
   :c.activos.length&&!datos.planes.length?`<button type="button" class="cs-potencial" data-cs-ir="planes" data-nuevo-plan>${icon('layers',{size:20})}<span><b>Crea tus planes</b> (mensual, trimestral, con o sin entrenamiento) y asígnalos: así ves cuánto ganas al mes y se generan los cobros solos.</span>${icon('arrow-right',{size:16})}</button>`:''}
  <ul class="cs-medidores">${DIMENSIONES.map(([d,t,ic])=>{const base=c.activos.filter(p=>c.necesita(p,d)),ok=base.filter(c.cumple[d]).length,pct=base.length?ok/base.length:0,falta=base.length-ok;
   return `<li><button type="button" data-cs-filtro="${d}" ${base.length?'':'disabled'}><span class="cs-medidor-icono" aria-hidden="true">${icon(ic,{size:16})}</span><span class="cs-medidor-txt">${t}</span>
    <span class="cs-medidor-n"><b>${ok}</b> de ${base.length}</span><span class="cs-barra" aria-hidden="true"><i style="width:${(pct*100).toFixed(1)}%"></i></span>
    <span class="cs-medidor-falta${falta||!base.length?'':' es-completo'}">${falta?`Faltan ${falta}`:base.length?'Completo':'—'}</span></button></li>`;}).join('')}</ul>
 </section>`;
}
function tablaMeses(){
 const meses=hub._meses||[];
 return `<table class="cs-tabla"><caption class="sr-only">Ingresos por mes</caption><thead><tr><th scope="col">Mes</th><th scope="col">Cobrado</th><th scope="col">Por cobrar</th><th scope="col">Proyectado</th></tr></thead>
 <tbody>${meses.slice().reverse().map(x=>`<tr${x.actual?' class="es-actual"':''}><th scope="row">${esc(nombreMes(x.m,true))}</th><td>${x.cobrado?$$(x.cobrado):'—'}</td><td>${x.pendiente?$$(x.pendiente):'—'}</td><td>${x.proyectado?$$(x.proyectado):'—'}</td></tr>`).join('')}</tbody></table>`;
}

// ---------- pacientes ----------
const FILTROS=[['todos','Todos'],['falta','Con algo pendiente'],['plan','Sin plan'],['alumno','Sin acceso'],['control','Control atrasado'],['pauta','Sin pauta'],['entreno','Sin entreno'],['inactivos','Inactivos']];
function hueco(texto,attrs){return `<button type="button" class="cs-hueco" ${attrs}>${icon('plus',{size:14})}${texto}</button>`;}
function filaPaciente(p,c){
 const s=c.vigente.get(p.id),f=faltantes(p,c),activos=datos.planes.filter(x=>!x.archivado);
 const plan=asignando===p.id?`<form class="cs-asignar" data-asignar="${esc(p.id)}"><label class="sr-only" for="cs-plan-${esc(p.id)}">Plan</label><select id="cs-plan-${esc(p.id)}" required>${activos.map(x=>`<option value="${esc(x.id)}"${s?.planId===x.id?' selected':''}>${esc(x.nombre)} · ${$$(x.precio)}</option>`).join('')}</select>
   <label class="sr-only" for="cs-inicio-${esc(p.id)}">Desde</label><input id="cs-inicio-${esc(p.id)}" type="date" value="${hoy()}" required><button type="submit" class="primary">Guardar</button><button type="button" class="quiet" data-cs-cancelar>Cancelar</button></form>`
  :s?`<div class="cs-dato"><b>${esc(s.plan?.nombre||'Plan')}</b><small>${s.plan?`${$$(s.plan.precio)} ${PERIODOS[s.plan.periodo][1]}`:''}${s.estado==='pausada'?' · en pausa':''}</small>
    <span class="cs-mini">${s.estado==='activa'?`<button type="button" class="cs-link" data-pausar="${esc(s.id)}">Pausar</button>`:`<button type="button" class="cs-link" data-reanudar="${esc(s.id)}">Reanudar</button>`}<button type="button" class="cs-link" data-cambiar-plan="${esc(p.id)}">Cambiar</button><button type="button" class="cs-link" data-terminar="${esc(s.id)}">Terminar</button></span></div>`
  :p.activo?hueco(activos.length?'Asignar plan':'Crear un plan',activos.length?`data-asignar-a="${esc(p.id)}"`:'data-cs-ir="planes" data-nuevo-plan'):'<span class="cs-nada">—</span>';
 const alumno=p.alumno==='activo'?`<div class="cs-dato es-ok">${icon('circle-check',{size:14})}<b>Lo ve</b></div>`:p.alumno==='invitado'?`<div class="cs-dato">${icon('clock',{size:14})}<b>Invitado</b><small>aún no entra</small></div>`:p.activo?hueco('Dar acceso',`data-dar-acceso="${esc(p.id)}"`):'<span class="cs-nada">—</span>';
 const ctrl=p.ultimoControl?`<div class="cs-dato${dias(p.ultimoControl)>CONTROL_AL_DIA?' es-atrasado':''}"><b>${esc(fechaCorta(p.ultimoControl))}</b><small>${dias(p.ultimoControl)<=0?'hoy':'hace '+dias(p.ultimoControl)+' días'}</small></div>`:p.activo?hueco('Primer control',`data-ir-area="nutricion" data-paciente="${esc(p.id)}"`):'<span class="cs-nada">—</span>';
 const pauta=!c.necesita(p,'pauta')?'<span class="cs-nada" title="Solo entrenamiento">No aplica</span>':p.pauta==='vigente'?`<div class="cs-dato es-ok">${icon('circle-check',{size:14})}<b>Vigente</b></div>`:p.activo?hueco(p.pauta==='borrador'?'Publicar pauta':'Crear pauta',`data-ir-area="nutricion" data-paciente="${esc(p.id)}"`):'<span class="cs-nada">—</span>';
 const e=p.entrenamiento,ent=!c.necesita(p,'entreno')?'<span class="cs-nada" title="Solo nutrición">No aplica</span>':e.publicadas?`<div class="cs-dato es-ok"><b>${e.publicadas} ${e.publicadas===1?'sesión':'sesiones'}</b><small>esta semana</small></div>`:p.activo?hueco(e.borradores?`Publicar ${e.borradores}`:'Planificar semana',`data-ir-area="entrenamiento" data-paciente="${esc(p.id)}"`):'<span class="cs-nada">—</span>';
 const lleno=5-f.length-(c.necesita(p,'pauta')?0:1)-(c.necesita(p,'entreno')?0:1),total=5-(c.necesita(p,'pauta')?0:1)-(c.necesita(p,'entreno')?0:1);
 return `<tr class="${p.activo?'':'es-inactivo'}"><th scope="row"><div class="cs-persona"><span class="nt-mensaje-avatar" aria-hidden="true">${esc(iniciales(p.nombre))}</span><span><b>${esc(p.nombre)}</b><small>${esc(SERVICIOS[c.servicio(p)])}${p.activo?'':' · inactivo'}</small></span></div>
  ${p.activo?`<span class="cs-puntos" role="img" aria-label="${lleno} de ${total} al día">${Array.from({length:total},(_,i)=>`<i class="${i<lleno?'es-lleno':''}"></i>`).join('')}</span>`:''}</th>
  <td data-col="Plan">${plan}</td><td data-col="Alumno">${alumno}</td><td data-col="Último control">${ctrl}</td><td data-col="Pauta">${pauta}</td><td data-col="Entreno">${ent}</td></tr>`;
}
function pintarPacientes(c){
 const fl=filtro==='todos'?p=>p.activo:filtro==='inactivos'?p=>!p.activo:filtro==='falta'?p=>faltantes(p,c).length>0:p=>p.activo&&c.necesita(p,filtro)&&!c.cumple[filtro](p);
 const lista=datos.cartera.filter(fl).sort((a,b)=>faltantes(b,c).length-faltantes(a,c).length||a.nombre.localeCompare(b.nombre,'es'));
 const cuenta=k=>k==='todos'?c.activos.length:k==='inactivos'?datos.cartera.length-c.activos.length:k==='falta'?c.activos.filter(p=>faltantes(p,c).length).length:c.activos.filter(p=>c.necesita(p,k)&&!c.cumple[k](p)).length;
 $('#cs-pacientes').innerHTML=`<div class="nt-hub-herramientas cs-herr"><div class="nt-hub-filtros" role="group" aria-label="Filtrar pacientes">${FILTROS.map(([k,t])=>{const n=cuenta(k);return (k==='todos'||n||filtro===k)?`<button type="button" class="nt-hub-chip" data-cs-filtro="${k}" aria-pressed="${filtro===k}">${t} <span>${n}</span></button>`:'';}).join('')}</div></div>
 ${!datos.cartera.length?`<div class="nt-mensajes-vacio">${icon('users',{size:20})}<p><b>Aún no tienes pacientes.</b><br>Créalos en Personas y aquí verás su plan, sus cobros y lo que les falta.</p></div>`
 :lista.length?`<div class="cs-tabla-scroll"><table class="cs-tabla cs-cartera"><caption class="sr-only">Pacientes y lo que tiene cada uno</caption><thead><tr><th scope="col">Paciente</th><th scope="col">Plan</th><th scope="col">Alumno</th><th scope="col">Último control</th><th scope="col">Pauta</th><th scope="col">Entreno</th></tr></thead><tbody>${lista.map(p=>filaPaciente(p,c)).join('')}</tbody></table></div>`
 :`<div class="nt-mensajes-vacio">${icon('circle-check',{size:20})}<p><b>Nada pendiente aquí.</b><br>Todos tus pacientes activos tienen esto al día.</p></div>`}`;
}

// ---------- planes ----------
function pintarPlanes(c){
 const usados=new Map();for(const s of c.vigente.values())if(s.estado==='activa')usados.set(s.planId,(usados.get(s.planId)||0)+1);
 const activos=datos.planes.filter(p=>!p.archivado),archivados=datos.planes.filter(p=>p.archivado);
 const fila=p=>{const n=usados.get(p.id)||0,aporte=n*p.mensual,pct=c.mrr?aporte/c.mrr:0;
  return editandoPlan===p.id?`<li class="cs-plan es-editando">${formPlan(p)}</li>`:`<li class="cs-plan${p.archivado?' es-archivado':''}">
   <div class="cs-plan-nombre"><b>${esc(p.nombre)}</b><small>${esc(SERVICIOS[p.servicio])}${p.archivado?' · archivado':''}</small></div>
   <div class="cs-plan-precio"><b>${$$(p.precio)}</b><small>${PERIODOS[p.periodo][1]}${p.periodo!=='mensual'?` · ${$$(p.mensual)} al mes`:''}</small></div>
   <div class="cs-plan-uso"><span><b>${n}</b> ${n===1?'paciente':'pacientes'}</span><span class="cs-barra" aria-hidden="true"><i style="width:${(pct*100).toFixed(1)}%"></i></span><small>${aporte?`${$$(aporte)} al mes · ${Math.round(pct*100)}%`:'sin pacientes aún'}</small></div>
   <div class="cs-plan-acc">${p.archivado?`<button type="button" class="cs-link" data-desarchivar="${esc(p.id)}">Reactivar</button>`:`<button type="button" class="cs-link" data-editar-plan="${esc(p.id)}">${icon('pencil',{size:14})}Editar</button><button type="button" class="cs-link" data-archivar="${esc(p.id)}">${n?'Archivar':'Borrar'}</button>`}</div></li>`;};
 $('#cs-planes').innerHTML=`<div class="nt-hub-cuerpo"><div class="nt-hub-principal">
  ${activos.length?`<ul class="cs-planes">${activos.map(fila).join('')}</ul>`:`<div class="nt-mensajes-vacio">${icon('layers',{size:20})}<p><b>Aún no tienes planes.</b><br>Crea lo que ofreces (por ejemplo, un plan mensual de nutrición y entrenamiento) y asígnalo a cada paciente: así ves cuánto ganas al mes y los cobros se generan solos.</p></div>`}
  ${archivados.length?`<details class="cs-archivados"><summary>${archivados.length} ${archivados.length===1?'plan archivado':'planes archivados'}</summary><ul class="cs-planes">${archivados.map(fila).join('')}</ul></details>`:''}
 </div><aside class="nt-hub-lado"><section class="nt-hub-panel" aria-labelledby="cs-nuevo-plan-t"><h2 id="cs-nuevo-plan-t">Nuevo plan</h2>${formPlan()}</section></aside></div>`;
}
function formPlan(p=null){
 const id=p?p.id:'nuevo';
 return `<form class="nt-alumnos-form cs-plan-form" data-plan-form="${esc(id)}" novalidate>
  <div class="nt-alumnos-campo"><label for="cs-pn-${id}">Nombre</label><input id="cs-pn-${id}" name="nombre" maxlength="80" value="${esc(p?.nombre||'')}" placeholder="Plan mensual" autocomplete="off" required></div>
  <div class="nt-pago-par"><div class="nt-alumnos-campo"><label for="cs-pp-${id}">Precio (CLP)</label><input id="cs-pp-${id}" name="precio" inputmode="numeric" value="${p?p.precio.toLocaleString('es-CL'):''}" placeholder="35.000" autocomplete="off" required></div>
   <div class="nt-alumnos-campo"><label for="cs-pe-${id}">Se cobra</label><select id="cs-pe-${id}" name="periodo">${Object.entries(PERIODOS).map(([k,v])=>`<option value="${k}"${(p?.periodo||'mensual')===k?' selected':''}>${v[2]}</option>`).join('')}</select></div></div>
  <div class="nt-alumnos-campo"><label for="cs-ps-${id}">Incluye</label><select id="cs-ps-${id}" name="servicio">${Object.entries(SERVICIOS).map(([k,v])=>`<option value="${k}"${(p?.servicio||'ambos')===k?' selected':''}>${v}</option>`).join('')}</select></div>
  <div class="cs-form-acc"><button class="primary" type="submit">${icon(p?'check':'plus',{size:16})}<span>${p?'Guardar cambios':'Crear plan'}</span></button>${p?'<button type="button" class="quiet" data-cs-cancelar>Cancelar</button>':''}</div>
 </form>`;
}

// ---------- pintar todo ----------
function pintar(){
 if(!cargado)return;
 const c=calcular();pintarCabecera(c);
 if(vista==='resumen')pintarResumen(c);
 if(vista==='pacientes')pintarPacientes(c);
 if(vista==='planes')pintarPlanes(c);
}
async function cargar(){
 try{const [d,pg]=await Promise.all([pedir('/api/consulta'),pedir('/api/pagos')]);datos=d;pagos=pg.pagos||[];cargado=true;}
 catch(e){aviso(e.message,true);return;}
 pintar();
 if(vista==='cobros')await pintarCobros();
}
async function pintarCobros(){
 pagosMod??=await import('./pagos-ui.js');
 const fichas=datos.cartera.map(p=>({id:p.id,name:p.nombre}));
 await pagosMod.pintarPagos($('#cs-cobros'),fichas,async()=>{pagos=pagosMod.pagosCargados();pintar();document.dispatchEvent(new CustomEvent('nt-alumnos-cambio'));},{compacto:true});
}
async function mostrarVista(v,{sinTransicion=false}={}){
 vista=v;for(const b of hub.querySelectorAll('[data-cs-vista]')){const si=b.dataset.csVista===v;b.setAttribute('aria-selected',String(si));b.tabIndex=si?0:-1;}
 const cambiar=()=>{for(const s of hub.querySelectorAll('.cs-vista'))s.hidden=s.id!=='cs-'+v;pintar();};
 if(!sinTransicion&&document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)await document.startViewTransition(cambiar).updateCallbackDone;else cambiar();
 if(v==='cobros')await pintarCobros();
}

// ---------- sección del menú ----------
let boton=null;
function montar(){
 if(hub.isConnected)return;
 document.querySelector('main').append(hub);
 const nav=document.querySelector('.office-rail nav'),despues=nav?.querySelector('[data-nt-hub="alumnos"]')||nav?.querySelector('[data-nt-page="people"]');
 boton=document.createElement('button');boton.type='button';boton.dataset.ntHub='consulta';boton.innerHTML=`${icon('wallet',{size:20})}Mi consulta`;
 if(despues)despues.after(boton);else nav?.append(boton);
 boton.addEventListener('click',()=>abrirConsulta());
 nav?.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b!==boton)cerrar();},true);
 document.querySelector('#nt-alumnos-abrir')?.addEventListener('click',cerrar,true);
 if(nav)new MutationObserver(()=>{if(hub.hidden)return;nav.querySelectorAll('button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
 // Re-dibuja el gráfico al cambiar el ancho (celular, ventana).
 let ancho=0;new ResizeObserver(()=>{const w=hub.clientWidth;if(!hub.hidden&&vista==='resumen'&&Math.abs(w-ancho)>24){ancho=w;pintar();}}).observe(hub);
}
function cerrar(){if(hub.hidden)return;hub.hidden=true;if(document.documentElement.dataset.ntHub==='consulta')delete document.documentElement.dataset.ntHub;boton?.classList.remove('active');boton?.removeAttribute('aria-current');document.querySelectorAll('.office-rail nav button[data-nt-antes]').forEach(b=>{b.classList.add('active');delete b.dataset.ntAntes;});}
export async function abrirConsulta(opciones={}){
 montar();
 if(hub.hidden){
  const mostrar=()=>{document.querySelectorAll('.office-rail nav button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});
   boton.classList.add('active');boton.setAttribute('aria-current','page');document.documentElement.dataset.ntHub='consulta';hub.hidden=false;window.scrollTo({top:0});};
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.startViewTransition(mostrar);else mostrar();
  boton.scrollIntoView({inline:'center',block:'nearest'});
 }
 aviso('');await cargar();
 if(opciones.filtro)filtro=opciones.filtro;if(opciones.vista)await mostrarVista(opciones.vista,{sinTransicion:true});
 if(opciones.cobrosDe){await mostrarVista('cobros',{sinTransicion:true});pagosMod.filtrarCobros(opciones.cobrosDe);}
}
document.addEventListener('nt-abrir-consulta',e=>abrirConsulta(e.detail||{}));

// ---------- acciones ----------
hub.querySelector('.nt-hub-pestanas').addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const t=[...hub.querySelectorAll('[data-cs-vista]')],i=t.indexOf(document.activeElement);if(i<0)return;const n=t[(i+(e.key==='ArrowRight'?1:t.length-1))%t.length];n.focus();n.click();});
const accion=async(b,fn,ok)=>{b.disabled=true;try{await fn();await cargar();if(ok)aviso(ok);}catch(err){aviso(err.message,true);b.disabled=false;}};
hub.addEventListener('click',async e=>{
 const t=e.target.closest('button');if(!t||t.disabled)return;
 if(t.dataset.csVista){await mostrarVista(t.dataset.csVista);return;}
 if(t.dataset.csFiltro){filtro=t.dataset.csFiltro;if(vista!=='pacientes')await mostrarVista('pacientes');else pintar();return;}
 if(t.dataset.csIr){await mostrarVista(t.dataset.csIr);if(t.hasAttribute('data-nuevo-plan'))$('#cs-pn-nuevo')?.focus();return;}
 if(t.hasAttribute('data-cs-tabla')){const tb=$('.cs-tabla-graf'),abrir=tb.hidden;tb.hidden=!abrir;t.setAttribute('aria-expanded',String(abrir));t.lastChild.textContent=abrir?'Ocultar tabla':'Ver tabla';return;}
 if(t.hasAttribute('data-cobrar-mes')){const c=calcular();await accion(t,async()=>{const r=await pedir('/api/consulta/cobrar-mes',{method:'POST',body:JSON.stringify({mes:c.mes})});aviso(r.creados?`Listo: ${r.creados} ${r.creados===1?'cobro creado':'cobros creados'} por ${$$(r.total)}. Márcalos como pagados en Cobros cuando te paguen.`:'Los cobros de este mes ya estaban creados.');});document.dispatchEvent(new CustomEvent('nt-alumnos-cambio'));return;}
 if(t.dataset.asignarA||t.dataset.cambiarPlan){asignando=t.dataset.asignarA||t.dataset.cambiarPlan;pintar();$(`[data-asignar="${CSS.escape(asignando)}"] select`)?.focus();return;}
 if(t.hasAttribute('data-cs-cancelar')){asignando=null;editandoPlan=null;pintar();return;}
 if(t.dataset.pausar)return accion(t,()=>pedir('/api/consulta/suscripciones/'+t.dataset.pausar,{method:'PUT',body:JSON.stringify({estado:'pausada'})}),'Plan en pausa: no se generan cobros mientras tanto.');
 if(t.dataset.reanudar)return accion(t,()=>pedir('/api/consulta/suscripciones/'+t.dataset.reanudar,{method:'PUT',body:JSON.stringify({estado:'activa'})}),'Plan activo otra vez.');
 if(t.dataset.terminar){
  if(t.dataset.confirmar!=='1'){t.dataset.confirmar='1';t.textContent='Confirmar';aviso('Pulsa «Confirmar» para terminar este plan. Los cobros ya creados se mantienen.');return;}
  return accion(t,()=>pedir('/api/consulta/suscripciones/'+t.dataset.terminar,{method:'PUT',body:JSON.stringify({estado:'terminada'})}),'Plan terminado.');}
 if(t.dataset.darAcceso){(await import('./alumnos-ui.js')).darAccesoA(t.dataset.darAcceso);return;}
 if(t.dataset.irArea){(await import('./alumnos-ui.js')).ir(t.dataset.irArea,t.dataset.paciente);return;}
 if(t.dataset.editarPlan){editandoPlan=t.dataset.editarPlan;pintar();$(`#cs-pn-${CSS.escape(editandoPlan)}`)?.focus();return;}
 if(t.dataset.desarchivar)return accion(t,()=>pedir('/api/consulta/planes/'+t.dataset.desarchivar,{method:'PUT',body:JSON.stringify({archivado:false})}),'Plan reactivado.');
 if(t.dataset.archivar){
  if(t.dataset.confirmar!=='1'){t.dataset.confirmar='1';t.textContent='Confirmar';aviso('Pulsa «Confirmar». Si el plan tiene pacientes queda archivado (ellos lo mantienen); si no, se borra.');return;}
  return accion(t,async()=>{const r=await pedir('/api/consulta/planes/'+t.dataset.archivar,{method:'DELETE'});aviso(r.archivado?'Plan archivado: ya no se ofrece, pero quienes lo tienen lo mantienen.':'Plan borrado.');});}
});
hub.addEventListener('input',e=>{if(e.target.name==='precio'){const d=e.target.value.replace(/\D/g,'');e.target.value=d?Number(d).toLocaleString('es-CL'):'';}});
hub.addEventListener('submit',async e=>{
 const a=e.target.closest('[data-asignar]'),f=e.target.closest('[data-plan-form]');if(!a&&!f)return;e.preventDefault();
 const b=e.target.querySelector('button[type=submit]');
 if(a){const planId=a.querySelector('select').value,inicio=a.querySelector('input').value;
  if(!planId){aviso('Elige el plan.',true);return;}
  return accion(b,async()=>{await pedir('/api/consulta/suscripciones',{method:'POST',body:JSON.stringify({patientId:a.dataset.asignar,planId,inicio})});asignando=null;},'Plan asignado. Sus cobros aparecen al generar los del mes.');}
 const v=n=>f.elements[n].value,precio=Number(v('precio').replace(/\D/g,''));
 if(!v('nombre').trim()){aviso('Escribe el nombre del plan.',true);f.elements.nombre.focus();return;}
 if(!v('precio').trim()){aviso('Escribe el precio.',true);f.elements.precio.focus();return;}
 const cuerpo=JSON.stringify({nombre:v('nombre'),precio,periodo:v('periodo'),servicio:v('servicio')}),id=f.dataset.planForm;
 return accion(b,async()=>{if(id==='nuevo')await pedir('/api/consulta/planes',{method:'POST',body:cuerpo});else{await pedir('/api/consulta/planes/'+id,{method:'PUT',body:cuerpo});editandoPlan=null;}},id==='nuevo'?'Plan creado. Asígnalo a tus pacientes en Pacientes.':'Plan actualizado.');
});
// Tooltip del gráfico: sigue al puntero sobre cada mes.
hub.addEventListener('pointermove',e=>{
 const g=e.target.closest?.('[data-cs-mes]'),tip=$('.cs-tip');if(!tip)return;
 hub.querySelectorAll('.cs-col.es-hover').forEach(x=>x!==g&&x.classList.remove('es-hover'));
 if(!g){tip.hidden=true;return;}
 g.classList.add('es-hover');const x=hub._meses[Number(g.dataset.csMes)],caja=$('.cs-lienzo').getBoundingClientRect();
 tip.innerHTML=`<b>${esc(nombreMes(x.m,true))}</b>${[['cs-cobrado','Cobrado',x.cobrado],['cs-pendiente','Por cobrar',x.pendiente],['cs-proyectado','Proyectado',x.proyectado]].filter(r=>r[2]||r[0]==='cs-cobrado').map(([c,t,v])=>`<span><i class="${c}"></i>${t}<em>${$$(v)}</em></span>`).join('')}`;
 tip.hidden=false;const px=e.clientX-caja.left,izq=px>caja.width-180;tip.style.left=(izq?px-tip.offsetWidth-12:px+12)+'px';tip.style.top=Math.max(0,e.clientY-caja.top-tip.offsetHeight/2)+'px';
});
hub.addEventListener('pointerleave',()=>{const tip=$('.cs-tip');if(tip)tip.hidden=true;hub.querySelectorAll('.cs-col.es-hover').forEach(x=>x.classList.remove('es-hover'));});
montar();
