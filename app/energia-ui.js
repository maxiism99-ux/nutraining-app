// Gasto por tipo de día en «Evaluación y plan»: cada día parte de su base y suma las sesiones publicadas y
// otras actividades. El promedio de la semana pasa a ser el gasto del plan. Los cálculos viven en metricas-deportivas.js.
import {icon} from './icons.js';
import {today,shift,monday} from './program-model.js';
import {fuentes,formulas,pesosCalculo,actividades,actividad,tiposDia,coloresDia,diasSemana,semanaGasto,semanaConSesiones,energiaVacia,rangoGramos,proteinaDia,horariosSesion,pautaCompetencia,energiaDisponible,nombreDominio,suplementos,evidencias} from './metricas-deportivas.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=0)=>Number.isFinite(v)?v.toLocaleString('es-CL',{maximumFractionDigits:d}):'—';
const corta=f=>f?new Date(f+'T12:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'short'}).replace('.',''):'';
const opciones=(xs,v)=>xs.map(([k,t])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(t)}</option>`).join('');
// Nota desplegable con el origen de un dato: funciona igual con el mouse, el teclado y el dedo.
export const fuente=(...ids)=>`<details class="nd-fuente"><summary>${icon('info',{size:15})}<span>¿De dónde sale esto?</span></summary><div>${ids.map(id=>{const f=fuentes[id];return `<p>${esc(f.texto)}${f.url?` <a href="${esc(f.url)}" target="_blank" rel="noopener">Ver la fuente</a>`:''}</p>`;}).join('')}</div></details>`;

export function initEnergia(op){
 const caja=document.getElementById('energia-dias');if(!caja)return {promedio:()=>0,pintar(){},abrir(){}};
 let paciente='',sesiones=[],reportes={},cargando=false,aviso='',semana=null,eventos=[{nombre:'Evento 1',hora:'09:00',minutos:15},{nombre:'Evento 2',hora:'12:00',minutos:15}];const abiertos=new Set();
 const persona=()=>{const s=op.estado();return {peso:Number(s.weight),talla:Number(s.height),edad:Number(s.age),sexo:s.sex,mlg:op.mlg()};};
 const calcular=()=>{const e=op.energia(),p=persona();semana=e.activo&&p.peso>0&&p.talla>0&&p.edad>0?semanaGasto(e,p,sesiones,reportes,today()):e.activo?{error:'Completa peso, estatura y edad para calcular el gasto.',dias:[]}:null;return semana;};
 async function traer(){
  const p=op.paciente(),id=p?.id||'';if(!id){sesiones=[];reportes={};paciente='';return;}
  cargando=true;
  try{const {sesionesDe}=await import('./program-studio.js');const s=await sesionesDe(id);if(op.paciente()?.id!==id)return;sesiones=s;paciente=id;aviso='';}
  catch{aviso='No se pudieron cargar las sesiones de Planificación. El gasto muestra solo la base y las actividades.';}
  // Los reportes del alumno existen solo en la versión web; sin ellos se usa lo planificado.
  try{const r=await fetch('/api/deporte?paciente='+encodeURIComponent(id));if(r.ok)reportes=Object.fromEntries((await r.json()).reportes.map(x=>[x.sesion,x]));else reportes={};}catch{reportes={};}
  cargando=false;op.recalcular();op.sesionesListas?.();pintar();
 }
 const cambio=()=>{op.recalcular();pintar();op.guardar();};
 const chip=t=>`<span class="nd-tipo" style="--tipo:${esc(t.color)}"><i aria-hidden="true"></i>${esc(t.nombre)}</span>`;

 function dia(d){
  const e=op.energia(),t=semana.tipos.find(x=>x.id===d.tipo),n=d.sesiones.length+d.actividades.length;
  const origen=s=>s.origen==='reloj'?'kcal del reloj':s.origen==='profesional'?'ajustado por ti':'estimado';
  return `<details class="nd-dia" data-nd-dia="${d.i}" ${abiertos.has(d.i)?'open':''}><summary><span class="nd-dia-nombre">${d.nombre}<small>${corta(d.fecha)}</small></span>${chip(t)}<span class="nd-dia-resumen">${n?[...d.sesiones.filter(s=>!s.omitida).map(s=>s.titulo||'Sesión'),...d.actividades.map(a=>a.nombre)].map(esc).join(' + ')||'Sin actividades':'Sin actividades'}</span><strong>${fmt(d.total)} <small>kcal</small></strong><span class="nd-flecha" aria-hidden="true">${icon('chevron-down',{size:18})}</span></summary>
  <div class="nd-dia-cuerpo">
   <p class="nd-linea"><span>Base del día</span><b>${fmt(d.base)} kcal</b></p>
   ${d.sesiones.map(s=>`<div class="nd-item ${s.omitida?'es-omitida':''}"><div><strong>${esc(s.titulo||'Sesión')}</strong><small>${[s.hora,nombreDominio(s.dominio),fmt(s.minutos)+' min',origen(s)].filter(Boolean).map(esc).join(' · ')}</small>${s.origen==='met'?`<small>${s.partes.map(p=>`${esc(nombreDominio(p.dominio))}: ${fmt(p.minutos)} min × ${fmt(p.met*s.factor,1)} MET`).join(' + ')}</small>`:''}</div>
     <label class="nd-kcal">kcal totales<input type="number" inputmode="numeric" min="0" max="5000" step="1" data-nd-ses="${esc(s.id)}" value="${s.total}" ${s.omitida?'disabled':''}></label>
     <div class="nd-acciones">${s.ajustada?`<button type="button" class="nt-button text" data-nd-auto="${esc(s.id)}">Volver al cálculo</button>`:''}<button type="button" class="nt-button text" data-nd-omitir="${esc(s.id)}">${s.omitida?'Sumar al día':'No sumar'}</button></div></div>`).join('')}
   ${d.actividades.map((a,j)=>`<div class="nd-item"><div><strong>${esc(a.nombre)}</strong><small>${[a.hora,fmt(a.min)+' min',fmt(a.met,1)+' MET',a.codigo?'Compendio '+a.codigo:''].filter(Boolean).map(esc).join(' · ')}</small></div><b class="nd-suma">+${fmt(a.kcal)} kcal</b><button type="button" class="nt-button icon" data-nd-quitar="${d.i}:${j}" aria-label="Quitar ${esc(a.nombre)}">${icon('trash-2',{size:16})}</button></div>`).join('')}
   <form class="nd-agregar" data-nd-agregar="${d.i}"><label>Actividad<select name="codigo">${actividades.map(a=>`<option value="${a.codigo}">${esc(a.nombre)} · ${fmt(a.met,1)} MET</option>`).join('')}</select></label><label>Hora<input type="time" name="hora"></label><label>Minutos<input type="number" inputmode="numeric" name="min" min="1" max="1440" value="60" required></label><label>Intensidad<select name="nivel"><option value="0.85">Suave</option><option value="1" selected>Habitual</option><option value="1.15">Alta</option></select></label><button type="submit" class="nt-button subtle">${icon('plus',{size:16})}Agregar</button></form>
   <div class="nd-dia-pie"><label>Tipo de día<select data-nd-tipo="${d.i}"><option value="">Automático</option>${opciones(tiposDia.map(x=>[x.id,e.tipos[x.id]?.nombre||x.nombre]),e.dias[d.i].tipo)}</select></label><label>Copiar actividades<select data-nd-copiar="${d.i}"><option value="">Igual que…</option>${opciones(diasSemana.map((n,i)=>[i,'Igual que el '+n.toLowerCase()]).filter(([i])=>i!==d.i))}</select></label></div>
  </div></details>`;}

 function panel(){
  const tope=Math.max(...semana.dias.map(d=>d.total),1);
  return `<aside class="nd-panel" aria-label="Gasto de cada día"><h3>Gasto de la semana</h3>
   <ul class="nd-barras">${semana.dias.map(d=>`<li title="${d.nombre}: base ${fmt(d.base)}, sesiones ${fmt(d.ejercicio)}, otras actividades ${fmt(d.otras)} kcal"><span>${d.nombre.slice(0,3)}</span><span class="nd-pista" aria-hidden="true"><i class="es-base" style="width:${(d.base/tope*100).toFixed(1)}%"></i><i class="es-extra" style="width:${((d.ejercicio+d.otras)/tope*100).toFixed(1)}%"></i></span><b>${fmt(d.total)}</b></li>`).join('')}</ul>
   <ul class="nd-leyenda"><li><i class="es-base"></i>Base</li><li><i class="es-extra"></i>Sesiones y actividades</li></ul>
   <p class="nd-promedio"><span>Promedio diario</span><strong>${fmt(semana.promedio)} <small>kcal</small></strong></p><p class="nd-nota">Este promedio es el gasto que usa el plan.</p></aside>`;}

 function tipos(){
  const s=op.estado(),objetivo=op.objetivo(),peso=Number(s.weight),mlg=op.mlg(),pro=proteinaDia(peso);
  return `<section class="nd-seccion"><div class="nd-cab"><h3>Tipos de día</h3><p>Los días se agrupan según su entrenamiento. Puedes cambiar el nombre, el color y el rango de carbohidratos.</p></div>
   <div class="nd-tipos">${semana.tipos.map(t=>{const ex=Math.round(t.dias.reduce((n,d)=>n+d.ejercicio+d.otras,0)/t.dias.length),ea=energiaDisponible(objetivo,ex,mlg),g=rangoGramos(t.cho,peso);
    return `<article class="nd-tarjeta" style="--tipo:${esc(t.color)}"><label class="nd-nombre"><span class="nd-oculto">Nombre del tipo de día</span><input maxlength="40" data-nd-nombre="${t.id}" value="${esc(t.nombre)}"></label><p class="nd-dias">${t.dias.map(d=>d.nombre.slice(0,3)).join(', ')}</p>
     <dl><div><dt>Gasto</dt><dd>${fmt(t.promedio)} kcal</dd></div><div><dt>Carbohidratos</dt><dd>${fmt(g[0])} a ${fmt(g[1])} g</dd></div><div><dt>Energía disponible</dt><dd>${ea?`${fmt(ea.valor,1)} kcal/kg`:'—'}</dd></div></dl>
     ${ea?`<p class="nd-ea es-${ea.nivel}">${icon(ea.nivel==='adecuada'?'circle-check':'circle-alert',{size:16})}${esc(ea.texto)}</p>`:'<p class="nd-ea">Falta la masa libre de grasa de una evaluación.</p>'}
     <div class="nd-rango"><span>Carbohidratos g/kg</span><input type="number" inputmode="decimal" step=".5" min="0" max="15" aria-label="Mínimo de carbohidratos en g/kg, ${esc(t.nombre)}" data-nd-cho="${t.id}:0" value="${t.cho[0]}"><span>a</span><input type="number" inputmode="decimal" step=".5" min="0" max="15" aria-label="Máximo de carbohidratos en g/kg, ${esc(t.nombre)}" data-nd-cho="${t.id}:1" value="${t.cho[1]}"></div>
     <div class="nd-colores" role="group" aria-label="Color de ${esc(t.nombre)}">${coloresDia.map((c,i)=>`<button type="button" style="--c:${c}" data-nd-color="${t.id}:${c}" aria-label="Color ${i+1}" aria-pressed="${c===t.color}"></button>`).join('')}</div></article>`;}).join('')}</div>
   <p class="nd-nota">Proteína: ${fmt(pro.total[0])} a ${fmt(pro.total[1])} g al día (1,6 a 2,2 g/kg), en 4 o 5 tomas de ${fmt(pro.toma[0])} a ${fmt(pro.toma[1])} g. La energía disponible compara el objetivo del plan con el ejercicio de esos días.</p>${fuente('acsm','crossfit','reds')}</section>`;}

 function horarios(){
  const peso=Number(op.estado().weight),dias=semana.dias.map(d=>({d,h:horariosSesion(d.sesiones.filter(s=>!s.omitida),peso)})).filter(x=>x.h.length);
  return `<details class="nd-seccion nd-plegable"><summary>${icon('clock',{size:18})}<span>Qué comer antes y después de entrenar</span>${icon('chevron-down',{size:18})}</summary>
   ${dias.length?dias.map(({d,h})=>`<div class="nd-horario"><h4>${d.nombre}</h4><ol>${h.map(x=>`<li><time>${x.previa.desde} a ${x.previa.hasta}</time><span>Comida previa con ${fmt(x.previa.gramos[0])} a ${fmt(x.previa.gramos[1])} g de carbohidratos. ${x.previa.nota}</span></li><li class="es-sesion"><time>${x.hora}</time><span>${esc(x.titulo||'Sesión')}</span></li><li><time>${x.fin}</time><span>${fmt(x.despues.proteina)} g de proteína${x.despues.cho?` y ${fmt(x.despues.cho[0])} a ${fmt(x.despues.cho[1])} g de carbohidratos por hora: queda otra sesión en ${fmt(x.despues.horas,1)} h`:' con la comida siguiente'}.</span></li>`).join('')}</ol></div>`).join(''):'<p class="nd-nota">Ponle hora a las sesiones en Planificación y aquí verás qué comer antes y después de cada una.</p>'}${fuente('acsm')}</details>
  <details class="nd-seccion nd-plegable" ${abiertos.has('comp')?'open':''} data-nd-comp><summary>${icon('flag',{size:18})}<span>Pauta para el día de competencia</span>${icon('chevron-down',{size:18})}</summary>
   <div class="nd-eventos">${eventos.map((e,i)=>`<div class="nd-evento"><label>Evento<input maxlength="60" data-nd-ev="${i}:nombre" value="${esc(e.nombre)}"></label><label>Hora<input type="time" data-nd-ev="${i}:hora" value="${esc(e.hora)}"></label><label>Minutos<input type="number" min="1" max="240" data-nd-ev="${i}:minutos" value="${e.minutos}"></label><button type="button" class="nt-button icon" data-nd-ev-quitar="${i}" aria-label="Quitar ${esc(e.nombre)}">${icon('trash-2',{size:16})}</button></div>`).join('')}</div>
   <button type="button" class="nt-button subtle" data-nd-ev-mas ${eventos.length>=8?'disabled':''}>${icon('plus',{size:16})}Agregar evento</button>
   <ol class="nd-competencia">${pautaCompetencia(eventos,peso).map(f=>`<li class="${f.evento?'es-sesion':''}"><time>${f.hora}</time><span>${esc(f.texto)}</span></li>`).join('')}</ol>
   <button type="button" class="nt-button subtle" data-nd-comp-usar>${icon('copy-plus',{size:16})}Agregar a las indicaciones de la pauta</button>${fuente('acsm')}</details>
  <details class="nd-seccion nd-plegable"><summary>${icon('list-checks',{size:18})}<span>Suplementos y su evidencia</span>${icon('chevron-down',{size:18})}</summary>
   <ul class="nd-suplementos">${suplementos.map(s=>`<li><div><strong>${esc(s.nombre)}</strong><span class="nd-evidencia es-${s.evidencia}">${evidencias[s.evidencia]}</span></div><p>${esc(s.dosis)}${s.porKilo&&peso?` (${fmt(s.porKilo[0]*peso)} a ${fmt(s.porKilo[1]*peso)} mg)`:''}. ${esc(s.nota)}</p></li>`).join('')}</ul>${fuente('acsm','crossfit')}</details>`;}

 function pintar(){
  const e=op.energia(),modo=`<div class="nd-modo" role="group" aria-label="Cómo estimar el gasto"><button type="button" data-nd-modo="0" aria-pressed="${!e.activo}">Factor de actividad</button><button type="button" data-nd-modo="1" aria-pressed="${e.activo}">Por tipo de día</button></div>`;
  document.querySelector('[data-flow-panel="energy"]')?.classList.toggle('con-dias',e.activo);
  for(const k of ['activity','naf']){const c=document.querySelector(`#activity-fields [data-key="${k}"]`)?.closest('label');if(c)c.hidden=e.activo;}
  const guia=document.getElementById('activity-guide');if(guia)guia.hidden=e.activo;
  const cab=`<div class="nd-titulo"><div><h2>Cómo estimar el gasto</h2><p>${e.activo?'Cada día suma su base y lo que entrena. El plan usa el promedio de la semana.':'Un solo factor para todos los días. Cambia a «Por tipo de día» para usar las sesiones de Planificación.'}</p></div>${modo}</div>`;
  if(!e.activo){caja.innerHTML=cab;return;}
  if(!semana)calcular();
  if(semana.error){caja.innerHTML=cab+ajustes(e)+`<p class="nd-aviso">${icon('circle-alert',{size:16})}${esc(semana.error)}</p>`;return;}
  const sem=semana.semana||monday(today()),sin=!semana.dias.some(d=>d.sesiones.length);
  caja.innerHTML=cab+ajustes(e)+`<div class="nd-semana"><button type="button" class="nt-button icon" data-nd-sem="-7" aria-label="Semana anterior">${icon('chevron-left',{size:18})}</button><span>Semana del ${corta(sem)} al ${corta(shift(sem,6))}</span><button type="button" class="nt-button icon" data-nd-sem="7" aria-label="Semana siguiente">${icon('chevron-right',{size:18})}</button>${e.semana?`<button type="button" class="nt-button text" data-nd-sem="0">Semana actual</button>`:''}</div>
   ${aviso?`<p class="nd-aviso">${icon('circle-alert',{size:16})}${esc(aviso)}</p>`:sin?`<p class="nd-nota">${cargando?'Cargando las sesiones de Planificación…':'No hay sesiones publicadas en esta semana. Al publicarlas en Planificación se suman solas.'}</p>`:''}
   <div class="nd-marco"><div class="nd-dias-lista">${semana.dias.map(dia).join('')}${fuente('compendio','rios','rpe')}</div>${panel()}</div>${tipos()}${horarios()}`;
 }
 const ajustes=e=>`<div class="nd-ajustes"><label>Fórmula de reposo<select data-nd-campo="formula">${opciones(formulas.map(f=>[f.id,f.nombre]),e.formula)}</select></label><label>Peso para el cálculo<select data-nd-campo="peso">${opciones(pesosCalculo,e.peso)}</select></label><label>Base del día · × reposo<input type="number" inputmode="decimal" min="1" max="2" step=".05" data-nd-campo="factor" value="${e.factor}"></label><p class="nd-nota">${esc(formulas.find(f=>f.id===e.formula).nota)}${semana?.basal?` Reposo: ${fmt(semana.basal)} kcal.`:''}</p></div>
  <details class="nd-rpe" ${abiertos.has('rpe')?'open':''} data-nd-rpe-caja><summary><span>Ajuste según el esfuerzo (RPE)</span><span class="nd-flecha" aria-hidden="true">${icon('chevron-down',{size:18})}</span></summary><div>${e.rpe.map((v,i)=>`<label>RPE ${i+1}<input type="number" inputmode="decimal" min=".3" max="3" step=".05" data-nd-rpe="${i}" value="${v}"></label>`).join('')}</div></details>`;

 const numero=(el,min,max)=>{const n=Number(el.value);if(el.value===''||!Number.isFinite(n)||n<min||n>max){op.avisar(`Ingresa un número entre ${min} y ${max}.`);pintar();return null;}return n;};
 caja.addEventListener('toggle',ev=>{const t=ev.target;const k=t.dataset.ndDia!==undefined?Number(t.dataset.ndDia):t.dataset.ndComp!==undefined?'comp':t.dataset.ndRpeCaja!==undefined?'rpe':null;if(k===null)return;t.open?abiertos.add(k):abiertos.delete(k);},true);
 // Los cambios se aplican al salir del campo: así la persona termina de escribir antes de que se redibuje.
 caja.addEventListener('change',ev=>{const el=ev.target,d=el.dataset,e=op.energia();
  if(d.ndCampo){if(d.ndCampo==='factor'){const n=numero(el,1,2);if(n===null)return;e.factor=n;}else e[d.ndCampo]=el.value;cambio();}
  else if(d.ndSes){const n=numero(el,0,5000);if(n===null)return;e.sesiones[d.ndSes]={omitir:false,kcal:n};cambio();}
  else if(d.ndTipo){e.dias[d.ndTipo].tipo=el.value;cambio();}
  else if(d.ndCopiar&&el.value!==''){e.dias[d.ndCopiar].actividades=structuredClone(e.dias[el.value].actividades);op.avisar(`${diasSemana[d.ndCopiar]} quedó con las actividades del ${diasSemana[el.value].toLowerCase()}. Las sesiones siguen viniendo de Planificación.`);cambio();}
  else if(d.ndNombre){e.tipos[d.ndNombre]={...e.tipos[d.ndNombre],nombre:el.value.trim()};cambio();}
  else if(d.ndCho){const [id,i]=d.ndCho.split(':'),n=numero(el,0,15);if(n===null)return;const v=[...(e.tipos[id]?.cho||tiposDia.find(t=>t.id===id).cho)];v[i]=n;if(v[0]>v[1])v[1-i]=n;e.tipos[id]={...e.tipos[id],cho:v};cambio();}
  else if(d.ndRpe){const n=numero(el,.3,3);if(n===null)return;e.rpe[d.ndRpe]=n;cambio();}
  else if(d.ndEv){const [i,k]=d.ndEv.split(':');eventos[i][k]=k==='minutos'?Math.max(1,Number(el.value)||15):el.value;pintar();}
 });
 caja.addEventListener('submit',ev=>{const f=ev.target.closest('[data-nd-agregar]');if(!f)return;ev.preventDefault();const i=Number(f.dataset.ndAgregar),lista=op.energia().dias[i].actividades,a=actividad(f.codigo.value),min=Number(f.min.value);
  if(lista.length>=12){op.avisar('Puedes agregar hasta 12 actividades por día.');return;}if(!a||!(min>=1&&min<=1440)){op.avisar('Escribe los minutos, entre 1 y 1.440.');return;}
  const nivel=Number(f.nivel.value);lista.push({codigo:a.codigo,nombre:a.nombre,met:Math.max(1,Math.round(a.met*nivel*10)/10),min,hora:f.hora.value||''});cambio();caja.querySelector(`[data-nd-agregar="${i}"] select`)?.focus();});
 caja.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset,e=op.energia();
  if(d.ndModo!==undefined){const v=d.ndModo==='1';if(v===e.activo)return;e.activo=v;semana=null;if(v&&op.paciente()?.id!==paciente)traer();cambio();caja.querySelector(`[data-nd-modo="${d.ndModo}"]`)?.focus();}
  else if(d.ndOmitir){const a=e.sesiones[d.ndOmitir]||{omitir:false,kcal:''};e.sesiones[d.ndOmitir]={...a,omitir:!a.omitir};cambio();}
  else if(d.ndAuto){delete e.sesiones[d.ndAuto];cambio();}
  else if(d.ndQuitar){const [i,j]=d.ndQuitar.split(':').map(Number);e.dias[i].actividades.splice(j,1);cambio();}
  else if(d.ndColor){const [id,c]=d.ndColor.split(':');e.tipos[id]={...e.tipos[id],color:c};cambio();}
  else if(d.ndSem!==undefined){const n=Number(d.ndSem),base=semana?.semana||monday(today());e.semana=n?shift(base,n):'';if(e.semana===monday(today())&&semanaConSesiones(sesiones,today()))e.semana='';cambio();}
  else if(d.ndEvQuitar!==undefined){eventos.splice(Number(d.ndEvQuitar),1);pintar();}
  else if(d.ndEvMas!==undefined){const u=eventos.at(-1),h=u?Math.min(22,Number(u.hora.slice(0,2))+2):9;eventos.push({nombre:'Evento '+(eventos.length+1),hora:String(h).padStart(2,'0')+':00',minutos:15});pintar();}
  else if(d.ndCompUsar!==undefined){const t='Día de competencia\n'+pautaCompetencia(eventos,Number(op.estado().weight)).map(f=>`${f.hora}  ${f.texto}`).join('\n');op.agregarIndicaciones(t);}
 });
 return {
  // Semana calculada (null si se usa el factor de actividad), para la prescripción.
  semana:()=>op.energia().activo?semana||calcular():null,
  promedio:()=>{const s=calcular();return s&&!s.error?s.promedio:0;},
  // Al recalcular por otro motivo (peso, edad, objetivo) se redibuja solo si nadie está escribiendo aquí.
  refrescar(){if(op.energia().activo&&!caja.contains(document.activeElement)&&caja.offsetParent)pintar();},
  abrir(){semana=null;pintar();if(op.energia().activo&&op.paciente()?.id)traer();},
  reiniciar(){semana=null;sesiones=[];reportes={};paciente='';abiertos.clear();if(op.energia().activo&&op.paciente()?.id)traer();else pintar();},
 };
}
export {energiaVacia};
