// Pantallas de requerimientos: recordatorio de 24 horas (paso 1) y resumen clínico y prescripción por tipo de día (paso 3).
import {icon} from './icons.js';
import {groups,exchangeLabels} from './core.js';
import {fuente} from './energia-ui.js';
import {tiposDia,estiloTipo} from './metricas-deportivas.js';
import {comidasRecordatorio,aporteComida,totalRecordatorio,noMencionados,macrosPrescripcion,TODOS,tipoInicial,resolverTipo,promedioPrescripcion,avisosTipo} from './prescripcion.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=0)=>v!==null&&Number.isFinite(v)?v.toLocaleString('es-CL',{maximumFractionDigits:d}):'—';
const fechaLarga=f=>new Date(f+'T12:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'});

// ---------- Recordatorio de 24 horas ----------
export function initRecordatorio(op){
 const caja=document.getElementById('recordatorio-24h');if(!caja)return {pintar(){}};
 const macros=t=>`${fmt(t.k)} kcal · ${fmt(t.c)} g de carbohidratos · ${fmt(t.p)} g de proteína · ${fmt(t.f)} g de grasa`;
 function resumen(){
  const r=op.datos(),t=totalRecordatorio(r),faltan=noMencionados(r),box=caja.querySelector('.rc-resumen');if(!box)return;
  r.comidas.forEach((c,i)=>{const k=caja.querySelector(`[data-rc-kcal="${i}"]`);if(k)k.textContent=fmt(aporteComida(c).k)+' kcal';});
  box.innerHTML=`<p class="rc-total"><span>Total del día</span><strong>${macros(t)}</strong></p>${faltan.length?`<div class="rc-faltan"><p>${icon('circle-alert',{size:16})}<span>No mencionó estos grupos. Pregúntale si los comió:</span></p><ul>${faltan.map(g=>`<li>${esc(exchangeLabels[g.id])}</li>`).join('')}</ul></div>`:''}`;
 }
 function pintar(){
  const r=op.datos();
  caja.innerHTML=`<div class="card-heading"><div><h2>Recordatorio de 24 horas</h2><p class="small">Lo que comió ayer, en porciones de intercambio. Solo lo ves tú.</p></div></div>
  ${r.comidas.length?`<div class="rc-comidas">${r.comidas.map((c,i)=>`<article class="rc-comida"><div class="rc-cab"><label>Comida<input maxlength="80" data-rc="${i}:nombre" value="${esc(c.nombre)}"></label><label>Hora<input type="time" data-rc="${i}:hora" value="${esc(c.hora)}"></label><strong data-rc-kcal="${i}"></strong><button type="button" class="nt-button icon" data-rc-duplicar="${i}" aria-label="Duplicar ${esc(c.nombre)}" title="Duplicar">${icon('copy',{size:16})}</button><button type="button" class="nt-button icon" data-rc-quitar="${i}" aria-label="Quitar ${esc(c.nombre)}" title="Quitar">${icon('trash-2',{size:16})}</button></div>
   <label class="rc-detalle">Qué comió<textarea rows="2" maxlength="1000" data-rc="${i}:detalle" placeholder="Por ejemplo: 1 marraqueta con huevo y té">${esc(c.detalle)}</textarea></label>
   <div class="rc-grupos" role="group" aria-label="Porciones de ${esc(c.nombre)}">${groups.map(g=>`<label><span><i class="exchange-dot exchange-${g.id}"></i>${esc(exchangeLabels[g.id])}</span><input type="number" inputmode="decimal" min="0" max="30" step=".5" placeholder="0" data-rc-porcion="${i}:${g.id}" value="${c.porciones[g.id]||''}"></label>`).join('')}</div></article>`).join('')}</div>`:'<p class="nd-nota">Parte con desayuno, almuerzo y once, y agrega las comidas que falten.</p>'}
  <div class="rc-acciones">${r.comidas.length?`<button type="button" class="nt-button subtle" data-rc-mas ${r.comidas.length>=15?'disabled':''}>${icon('plus',{size:16})}Agregar comida</button>`:`<button type="button" class="nt-button accent" data-rc-inicio>${icon('plus',{size:16})}Comenzar el recordatorio</button>`}</div>
  ${r.comidas.length?`<div class="rc-resumen" aria-live="polite"></div><label class="rc-detalle">Comentarios<textarea rows="2" maxlength="2000" data-rc-comentarios placeholder="Por ejemplo: fue un día distinto a lo habitual">${esc(r.comentarios)}</textarea></label>`:''}`;
  resumen();
 }
 caja.addEventListener('input',e=>{const d=e.target.dataset,r=op.datos();
  if(d.rc){const [i,k]=d.rc.split(':');r.comidas[i][k]=e.target.value;op.guardar();}
  else if(d.rcPorcion){const [i,g]=d.rcPorcion.split(':'),n=Number(e.target.value),mal=!Number.isFinite(n)||n<0||n>30;e.target.setAttribute('aria-invalid',String(mal));if(mal)return;if(n>0)r.comidas[i].porciones[g]=n;else delete r.comidas[i].porciones[g];resumen();op.guardar();}
  else if(d.rcComentarios!==undefined){r.comentarios=e.target.value;op.guardar();}});
 caja.addEventListener('change',e=>{const d=e.target.dataset;if(d.rcPorcion&&e.target.getAttribute('aria-invalid')==='true'){op.avisar('Ingresa entre 0 y 30 porciones.');pintar();}});
 caja.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,r=op.datos();let foco=null;
  if(d.rcInicio!==undefined){r.comidas=comidasRecordatorio();foco=0;}
  else if(d.rcMas!==undefined){r.comidas.push({nombre:'Colación',hora:'',detalle:'',porciones:{}});foco=r.comidas.length-1;}
  else if(d.rcDuplicar){if(r.comidas.length>=15){op.avisar('Puedes registrar hasta 15 comidas.');return;}const i=Number(d.rcDuplicar);r.comidas.splice(i+1,0,structuredClone(r.comidas[i]));foco=i+1;}
  else if(d.rcQuitar){r.comidas.splice(Number(d.rcQuitar),1);}
  else return;
  pintar();op.guardar();if(foco!==null)caja.querySelector(`[data-rc="${foco}:nombre"]`)?.focus();});
 return {pintar};
}

// ---------- Resumen clínico y prescripción ----------
export function initPrescripcion(op){
 const caja=document.getElementById('prescripcion-dias'),clinico=document.getElementById('resumen-clinico');if(!caja)return {aplicar(){},refrescar(){},pintar(){},tipo:()=>null};
 let filas=[],motivo='';
 // Filas a prescribir: los tipos de día de la semana o, sin gasto por día, un solo tipo para todos.
 function calcular(){
  const s=op.estado(),e=op.energia(),p=op.datos(),semana=op.semana(),peso=Number(s.weight);motivo='';filas=[];
  if(s.special||Number(s.age)>0&&Number(s.age)<18){motivo='En menores de 18 años y situaciones clínicas especiales, define un objetivo manual en kcal.';return;}
  if(!(peso>0)||!(Number(s.height)>0)||!(Number(s.age)>0)){motivo='Completa peso, estatura y edad para prescribir.';return;}
  if(semana?.error){motivo=semana.error;return;}
  const base=semana?semana.tipos.map(t=>({id:t.id,nombre:t.nombre,color:t.color,cho:t.cho,gasto:t.promedio,dias:t.dias.length,lista:t.dias,ejercicio:t.dias.reduce((n,d)=>n+d.ejercicio+d.otras,0)/t.dias.length})):[{id:TODOS,nombre:'Todos los días',color:estiloTipo(e,'descanso').color,cho:null,gasto:op.gastoNaf(),dias:7,lista:[],ejercicio:0}];
  filas=base.map(t=>({...t,v:p.tipos[t.id]||tipoInicial(),r:null})).map(t=>({...t,r:resolverTipo(t.v,t.gasto,peso)})).filter(t=>t.r);
  for(const t of filas)t.avisos=avisosTipo(t.r,{cho:t.cho,basal:semana?.basal||op.basal(),ejercicio:t.ejercicio,mlg:semana?op.mlg():0});
 }
 // Deja en la pauta el promedio de la semana: de ahí salen las porciones, el PDF y la app.
 function aplicar(){
  const p=op.datos(),s=op.estado();calcular();if(!p.activa||motivo||!filas.length)return false;
  const m=promedioPrescripcion(filas);if(!m)return false;
  Object.assign(s,{adjust:m.ajuste,manual:0,cho:m.cho,pro:m.pro,fat:m.fat});
  for(const k of ['adjust','manual','cho','pro','fat']){const el=document.querySelector(`[data-key="${k}"]`);if(el&&el!==document.activeElement)el.value=s[k];}
  return true;
 }
 // Cambiar un valor parte de lo que se ve en pantalla, no de lo que había antes del reparto.
 const editar=id=>{const p=op.datos(),f=filas.find(x=>x.id===id),v=p.tipos[id]=structuredClone(p.tipos[id]||tipoInicial());if(f)for(const [k] of macrosPrescripcion)v[k]=f.r.gkg[k];return v;};

 function linea(d){
  const min=h=>Number(h.slice(0,2))*60+Number(h.slice(3)),ini=300,fin=1440,pos=m=>Math.max(0,Math.min(100,(m-ini)/(fin-ini)*100));
  const con=[...d.sesiones.filter(s=>!s.omitida).map(s=>({t:s.titulo||'Sesión',h:s.hora,m:s.minutos,s:1})),...d.actividades.map(a=>({t:a.nombre,h:a.hora,m:a.min}))],hora=con.filter(x=>x.h).sort((a,b)=>a.h.localeCompare(b.h)),sin=con.filter(x=>!x.h);
  return `<li><span class="pr-dia">${d.nombre}</span><div class="pr-hora" aria-hidden="true">${hora.map(x=>{const a=pos(min(x.h));return `<i class="${x.s?'es-extra':'es-base'}" style="left:${a.toFixed(1)}%;width:${Math.max(1.2,pos(min(x.h)+x.m)-a).toFixed(1)}%"></i>`;}).join('')}</div><span class="pr-texto">${[...hora.map(x=>`${x.h} ${esc(x.t)}`),...sin.map(x=>`${esc(x.t)}, sin hora`)].join(' · ')||'Sin entrenamiento'}</span></li>`;}
 function tarjeta(t){
  return `<article class="nd-tarjeta pr-tarjeta" style="--tipo:${esc(t.color)}"><div class="pr-cab"><h4><i aria-hidden="true"></i>${esc(t.nombre)}</h4><small>${t.id===TODOS?'7 días':t.dias+(t.dias===1?' día':' días')}</small></div>
   <p class="pr-kcal"><strong>${fmt(t.r.energia)}</strong> kcal <small>de ${fmt(t.r.gasto)} de gasto</small></p>
   <label class="pr-ajuste">Déficit o superávit<span class="pr-unidad"><input type="number" inputmode="decimal" min="-50" max="50" step="1" data-pr-ajuste="${t.id}" value="${t.v.ajuste}">%</span></label>
   <table class="pr-macros"><thead><tr><th scope="col">Macro</th><th scope="col">g/kg</th><th scope="col"><span class="nd-oculto">Fijar</span></th><th scope="col">g</th><th scope="col">%</th></tr></thead><tbody>${macrosPrescripcion.map(([k,n,,max])=>{const fijo=t.v.candados[k];return `<tr><th scope="row">${n}</th><td><input type="number" inputmode="decimal" min="0" max="${max}" step=".1" aria-label="${n} en g/kg, ${esc(t.nombre)}" data-pr-macro="${t.id}:${k}" value="${t.r.gkg[k]}"></td><td><button type="button" class="nt-button icon" data-pr-candado="${t.id}:${k}" aria-pressed="${fijo}" aria-label="${fijo?'Soltar':'Fijar'} ${n.toLowerCase()}" title="${fijo?'Fijo: no cambia al ajustar el resto':'Libre: completa la energía del día'}">${icon(fijo?'lock':'lock-open',{size:16})}</button></td><td>${fmt(t.r.g[k])}</td><td>${fmt(t.r.pct[k])}</td></tr>`;}).join('')}</tbody></table>
   ${Math.abs(t.r.desvio)>15?`<p class="nd-aviso">${icon('circle-alert',{size:16})}<span>${t.r.desvio>0?'Sobran':'Faltan'} ${fmt(Math.abs(t.r.desvio))} kcal para el objetivo de ${fmt(t.r.objetivo)}. Suelta un macro para que lo complete.</span></p>`:''}
   ${t.avisos.map(a=>`<details class="pr-aviso"><summary>${icon('circle-alert',{size:16})}<span>${esc(a.titulo)}</span>${icon('chevron-down',{size:16})}</summary><p>${esc(a.porque)}</p></details>`).join('')}</article>`;}
 function pintar(){
  const p=op.datos(),semana=op.semana();calcular();
  document.querySelector('[data-flow-panel="energy"]')?.classList.toggle('con-prescripcion',p.activa&&!motivo);
  for(const k of ['adjust','manual']){const c=document.querySelector(`#activity-fields [data-key="${k}"]`)?.closest('label');if(c)c.hidden=p.activa&&!motivo;}
  const cab=`<div class="nd-titulo"><div><h2>Prescripción</h2><p>${p.activa?'Define la energía y los g/kg de cada tipo de día. La pauta usa el promedio de la semana.':'Prescribe con porcentajes para toda la semana, o en g/kg para cada tipo de día.'}</p></div><div class="nd-modo" role="group" aria-label="Cómo prescribir"><button type="button" data-pr-modo="0" aria-pressed="${!p.activa}">Porcentajes</button><button type="button" data-pr-modo="1" aria-pressed="${p.activa}">g/kg por día</button></div></div>`;
  if(!p.activa){caja.innerHTML=cab;return;}
  if(motivo){caja.innerHTML=cab+`<p class="nd-aviso">${icon('circle-alert',{size:16})}<span>${esc(motivo)}</span></p>`;return;}
  const m=promedioPrescripcion(filas),varios=filas.length>1;
  caja.innerHTML=cab+(!semana?'<p class="nd-nota">Para prescribir distinto según el entrenamiento, estima el gasto «Por tipo de día».</p>':'')
   +(varios?`<form class="pr-todos" data-pr-todos><label>Mismo ajuste para todos los días<span class="pr-unidad"><input type="number" inputmode="decimal" name="ajuste" min="-50" max="50" step="1" value="${filas.every(f=>f.v.ajuste===filas[0].v.ajuste)?filas[0].v.ajuste:''}" placeholder="Distinto" required>%</span></label><button type="submit" class="nt-button subtle">Aplicar a todos</button></form>`:'')
   +`<div class="nd-tipos">${filas.map(tarjeta).join('')}</div>`
   +(varios?`<section class="nd-seccion"><h3>Vista general</h3><div class="dp-tabla"><table><thead><tr><th scope="col">Tipo de día</th><th scope="col">Días</th><th scope="col">Energía</th><th scope="col">Ajuste</th><th scope="col">Carbohidratos</th><th scope="col">Proteínas</th><th scope="col">Grasas</th></tr></thead><tbody>${filas.map(f=>`<tr><th scope="row"><span class="nd-tipo" style="--tipo:${esc(f.color)}"><i aria-hidden="true"></i>${esc(f.nombre)}</span></th><td>${f.dias}</td><td>${fmt(f.r.energia)} kcal</td><td>${f.v.ajuste>0?'+':''}${fmt(f.v.ajuste,1)} %</td>${macrosPrescripcion.map(([k])=>`<td>${fmt(f.r.g[k])} g</td>`).join('')}</tr>`).join('')}<tr class="es-total"><th scope="row">Promedio</th><td>7</td><td>${fmt(m.objetivo)} kcal</td><td>${m.ajuste>0?'+':''}${fmt(m.ajuste,1)} %</td>${macrosPrescripcion.map(([k])=>`<td>${fmt(m.g[k])} g</td>`).join('')}</tr></tbody></table></div></section>`:'')
   +(semana?`<section class="nd-seccion"><h3>Entrenamientos de la semana</h3><div class="pr-linea"><p class="pr-escala" aria-hidden="true"><span>5:00</span><span>10:00</span><span>15:00</span><span>20:00</span></p><ol>${semana.dias.map(linea).join('')}</ol></div></section>`:'')+fuente('acsm','reds');
 }
 function pintarClinico(){
  if(!clinico)return;const c=op.composicion();
  clinico.innerHTML=`<div class="pr-clinico"><section><h2>Última composición corporal</h2>${c?`<p class="nd-nota">${fechaLarga(c.fecha)}${c.guardada?'':' · evaluación en curso'}</p><dl>${c.datos.map(([n,v,u,d])=>`<div><dt>${n}</dt><dd>${fmt(v,1)} <small>${u}</small></dd>${d===null?'':`<small>${Math.abs(d)<.05?'Sin cambio':`${d>0?'+':'−'}${fmt(Math.abs(d),1)} ${u==='%'?'puntos':u}`} desde el control anterior</small>`}</div>`).join('')}</dl>`:'<p class="nd-nota">Aún no hay medidas. Complétalas en el paso de Antropometría.</p>'}</section>
  <section><label class="pr-diagnostico"><h2>Diagnóstico nutricional</h2><textarea rows="5" maxlength="4000" data-pr-diagnostico placeholder="Por ejemplo: estado nutricional, riesgos y causa principal.">${esc(op.diagnostico())}</textarea></label><p class="nd-nota">Queda en tu ficha y se usará en el informe clínico. No aparece en la pauta ni en la app de tu paciente.</p></section></div>`;
 }
 const cambio=()=>{op.recalcular();pintar();op.guardar();};
 const numero=(el,min,max)=>{const n=Number(el.value);if(el.value===''||!Number.isFinite(n)||n<min||n>max){op.avisar(`Ingresa un número entre ${min} y ${max}.`);pintar();return null;}return n;};
 clinico?.addEventListener('input',e=>{if(e.target.dataset.prDiagnostico!==undefined){op.fijarDiagnostico(e.target.value);op.guardar();}});
 caja.addEventListener('change',e=>{const el=e.target,d=el.dataset;
  if(d.prAjuste){const n=numero(el,-50,50);if(n===null)return;editar(d.prAjuste).ajuste=n;cambio();}
  else if(d.prMacro){const [id,k]=d.prMacro.split(':'),n=numero(el,0,macrosPrescripcion.find(m=>m[0]===k)[3]);if(n===null)return;const v=editar(id);v[k]=n;v.candados[k]=true;
   // Lo que escribes queda fijo. Si con eso ya no queda ningún macro libre, se suelta otro para que complete la energía.
   if(macrosPrescripcion.every(([x])=>v.candados[x]))v.candados[k==='cho'?'fat':'cho']=false;cambio();}});
 caja.addEventListener('submit',e=>{if(!e.target.matches('[data-pr-todos]'))return;e.preventDefault();const n=numero(e.target.ajuste,-50,50);if(n===null)return;for(const f of filas)editar(f.id).ajuste=n;cambio();});
 caja.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,p=op.datos();
  if(d.prModo!==undefined){p.activa=d.prModo==='1';
   // La primera vez parte con el déficit o superávit que ya tenía el plan.
   if(p.activa&&!Object.keys(p.tipos).length){calcular();const a=Math.max(-50,Math.min(50,Number(op.estado().adjust)||0));for(const f of filas)p.tipos[f.id]=tipoInicial(a);}cambio();caja.querySelector(`[data-pr-modo="${d.prModo}"]`)?.focus();}
  else if(d.prCandado){const [id,k]=d.prCandado.split(':'),v=editar(id);v.candados[k]=!v.candados[k];cambio();caja.querySelector(`[data-pr-candado="${d.prCandado}"]`)?.focus();}});
 // Prescripción ya resuelta de un tipo de día, para el molde que lo usa.
 const tipo=id=>op.datos().activa&&!motivo?filas.find(f=>f.id===id)||null:null;
 return {aplicar,tipo,pintar(){pintar();pintarClinico();},
  refrescar(){if(caja.offsetParent&&!caja.contains(document.activeElement))pintar();}};
}
