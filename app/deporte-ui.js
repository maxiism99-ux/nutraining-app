// Métricas deportivas del alumno (versión web, solo el profesional): carga, bienestar, hidratación, marcas y
// composición. Completa los espacios que deja program-studio.js en Resultados y en Planificación.
import {icon} from './icons.js';
import {fuente} from './energia-ui.js';
import {today,shift} from './program-model.js';
import {cargaSemanal,nivelesCarga,tendenciaBienestar,preguntasBienestar,promedioBienestar,hidratacion,levantamientos,benchmarks,nombreMarca,textoMarca,segundos,mejorMarca,fuerzaRelativa} from './metricas-deportivas.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=0)=>v!==null&&Number.isFinite(v)?v.toLocaleString('es-CL',{maximumFractionDigits:d}):'—';
const corta=f=>new Date(f+'T12:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'short'}).replace('.','');
const memoria=new Map();let elegida='',ultimo=null;
async function pedir(ruta,opts){const r=await fetch(ruta,opts),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo cargar.');return d;}
export async function datosDeporte(id,forzar=false){const m=memoria.get(id);if(!forzar&&m&&Date.now()-m.t<20000)return m.d;const d=await pedir('/api/deporte?paciente='+encodeURIComponent(id));memoria.set(id,{t:Date.now(),d});return d;}
// Registros para la carga: manda lo que reportó el alumno; si no hay, el resultado que anotó el profesional.
export function registrosCarga(d,sesiones=[],registros=[]){
 const dur=id=>sesiones.find(s=>s.id===id)?.duration||0,con=new Set();
 const a=d.reportes.filter(r=>r.rpe).map(r=>{con.add(r.sesion);return {fecha:r.fecha,rpe:r.rpe,minutos:r.minutos||dur(r.sesion)};});
 return [...a,...registros.filter(l=>l.rpe>0&&!con.has(l.sessionId)).map(l=>({fecha:l.date,rpe:l.rpe,minutos:dur(l.sessionId)}))];
}
const estadoCarga=c=>`<p class="dp-estado es-${c.nivel}">${icon(c.nivel==='adecuada'?'circle-check':c.nivel==='sin-datos'?'info':'circle-alert',{size:16})}<span>${nivelesCarga[c.nivel]}</span></p>`;
function barras(c){
 const tope=Math.max(...c.semanas.map(s=>s.carga),1);
 return `<ol class="dp-barras" aria-label="Carga de las últimas ${c.semanas.length} semanas">${c.semanas.map(s=>`<li class="${s.enCurso?'es-actual':''}" tabindex="0" aria-label="Semana del ${corta(s.inicio)}: ${fmt(s.carga)} unidades de carga${s.monotonia?', monotonía '+fmt(s.monotonia,1):''}"><b>${s.carga?fmt(s.carga):'0'}</b><i style="height:${(s.carga/tope*100).toFixed(1)}%" aria-hidden="true"></i><span>${corta(s.inicio)}</span><em role="tooltip">Semana del ${corta(s.inicio)}${s.enCurso?' (en curso)':''}<br>Carga ${fmt(s.carga)}<br>Monotonía ${fmt(s.monotonia,2)}<br>Tensión ${fmt(s.tension)}</em></li>`).join('')}</ol>`;}
const cifra=(t,v,n='')=>`<div><dt>${t}</dt><dd>${v}</dd>${n?`<small>${n}</small>`:''}</div>`;
// Línea de tiempo compacta: una métrica por gráfico, todas con el mismo eje de fechas.
function serie(titulo,unidad,puntos,desde,hasta,formato=v=>fmt(v,1)){
 if(!puntos.length)return '';const w=640,h=96,iz=8,de=8,t=f=>Date.parse(f+'T12:00:00Z'),t0=t(desde),t1=Math.max(t(hasta),t0+864e5),vs=puntos.map(p=>p.v),lo=Math.min(...vs),hi=Math.max(...vs),r=hi-lo||1;
 const xy=puntos.map(p=>[iz+(t(p.f)-t0)/(t1-t0)*(w-iz-de),14+(hi-p.v)/r*(h-34)]),u=puntos.at(-1);
 return `<figure class="dp-serie"><figcaption><span>${esc(titulo)}</span><strong>${formato(u.v)}${unidad?' <small>'+unidad+'</small>':''}</strong></figcaption><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(titulo)}: ${puntos.map(p=>corta(p.f)+' '+formato(p.v)).join('; ')}"><line x1="0" x2="${w}" y1="${h-12}" y2="${h-12}"/><polyline points="${xy.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')}"/></svg><div class="dp-puntos">${xy.map((p,i)=>`<i style="left:${(p[0]/w*100).toFixed(2)}%;top:${(p[1]/h*100).toFixed(2)}%" title="${corta(puntos[i].f)}: ${formato(puntos[i].v)}${unidad?' '+unidad:''}"></i>`).join('')}</div></figure>`;}

function bienestar(d,c){
 const t=tendenciaBienestar(d.bienestar,today()),dias=Array.from({length:14},(_,i)=>shift(today(),i-13)),mapa=new Map(d.bienestar.map(b=>[b.fecha,b]));
 const alerta=t.cae?`<p class="dp-estado es-alta">${icon('circle-alert',{size:16})}<span>Cayó dos días seguidos${['alta','atencion'].includes(c.nivel)?' y la carga subió. Conviene revisar la semana.':'. Pregúntale cómo se siente.'}</span></p>`:'';
 return `<section class="nt-panel dp-bloque"><div class="dp-cab"><h2>Bienestar</h2>${t.semana?`<strong>${fmt(t.semana,1)} <small>de 5 esta semana</small></strong>`:''}</div>${alerta}
 ${d.bienestar.length?`<div class="dp-tabla"><table><caption class="nd-oculto">Bienestar de los últimos 14 días, de 1 a 5</caption><thead><tr><th scope="col">Pregunta</th>${dias.map(f=>`<th scope="col">${Number(f.slice(-2))}</th>`).join('')}</tr></thead><tbody>${preguntasBienestar.map(([k,n])=>`<tr><th scope="row">${n}</th>${dias.map(f=>{const v=mapa.get(f)?.[k];return `<td${v?` class="v${v}"`:''}>${v||'·'}</td>`;}).join('')}</tr>`).join('')}<tr class="es-total"><th scope="row">Promedio</th>${dias.map(f=>`<td>${mapa.has(f)?fmt(promedioBienestar(mapa.get(f)),1):'·'}</td>`).join('')}</tr></tbody></table></div><p class="nd-nota">En todas las preguntas, 5 es lo mejor: en dolor, 5 es sin dolor.</p>`:'<p class="nd-nota">Tu cliente lo responde en su app. Aquí verás sus últimos 14 días.</p>'}${fuente('bienestar')}</section>`;}
function hidrat(d,sesiones){
 const filas=d.reportes.map(r=>({r,s:sesiones.find(x=>x.id===r.sesion),h:hidratacion({antes:r.pesoAntes,despues:r.pesoDespues,liquido:r.liquido,orina:r.orina,minutos:r.minutos||sesiones.find(x=>x.id===r.sesion)?.duration})})).filter(x=>x.h).slice(-6).reverse();
 return `<section class="nt-panel dp-bloque"><h2>Hidratación</h2>${filas.length?`<ul class="dp-filas">${filas.map(({r,s,h})=>`<li><div><strong>${corta(r.fecha)}, ${esc(s?.title||'Sesión')}</strong><small>${fmt(h.tasa,2)} L por hora de sudor. ${h.reponer?`Reponer ${fmt(h.reponer[0])} a ${fmt(h.reponer[1])} ml.`:'Terminó sin perder peso.'}</small></div><span class="${h.aviso?'dp-alerta':''}">${h.aviso?icon('circle-alert',{size:15}):''}${h.perdidaPct>0?'−'+fmt(h.perdidaPct,1):'0'} % de peso</span></li>`).join('')}</ul><p class="nd-nota">El aviso aparece cuando pierde más de 2 % de su peso.</p>`:'<p class="nd-nota">Se calcula cuando tu cliente anota su peso antes y después de entrenar.</p>'}${fuente('sudor')}</section>`;}
const clave=m=>m.prueba==='otra'?'otra:'+m.nombre+':'+m.tipo:m.prueba;
function marcas(d){
 const grupos=new Map();for(const m of d.marcas){const k=clave(m);grupos.has(k)?grupos.get(k).push(m):grupos.set(k,[m]);}
 if(!grupos.has(elegida))elegida=[...grupos].sort((a,b)=>b[1].length-a[1].length)[0]?.[0]||'';
 const control=f=>[...d.controles].reverse().find(c=>c.fecha<=f)||d.controles[0];
 const filas=[...grupos].map(([k,l])=>{const mejor=mejorMarca(l[0].tipo,l.some(m=>!m.escalado)?l.filter(m=>!m.escalado):l),c=control(mejor.fecha),r=mejor.tipo==='carga'&&c?fuerzaRelativa(mejor.valor,c.peso,c.musculo):null;
  return `<tr class="${k===elegida?'es-elegida':''}"><th scope="row"><button type="button" data-dp-marca="${esc(k)}" aria-pressed="${k===elegida}">${esc(nombreMarca(mejor))}</button></th><td>${textoMarca(mejor)}${mejor.escalado?' <small>escalado</small>':''}</td><td>${corta(mejor.fecha)}</td><td>${r?.peso?fmt(r.peso,2)+' × peso':'—'}</td><td>${r?.musculo?fmt(r.musculo,2)+' por kg':'—'}</td></tr>`;}).join('');
 const sel=grupos.get(elegida)||[],usa=(k,m)=>{const xs=d.controles.filter(c=>Number.isFinite(c[k])&&c[k]!==null),met=xs.at(-1)?.[m];return xs.filter(c=>c[m]===met).map(c=>({f:c.fecha,v:c[k]}));},mus=usa('musculo','metodoMusculo'),gra=usa('grasa','metodoGrasa');
 const fechas=[...sel.map(m=>m.fecha),...mus.map(x=>x.f),...gra.map(x=>x.f)].sort(),desde=fechas[0],hasta=fechas.at(-1);
 const op=xs=>xs.map(x=>`<option value="${x.id}">${esc(x.nombre)}</option>`).join('');
 return `<section class="nt-panel dp-bloque dp-ancho"><h2>Marcas y composición corporal</h2>
 <form class="dp-form" data-dp-form><label>Prueba<select name="prueba"><optgroup label="1RM">${op(levantamientos)}</optgroup><optgroup label="Benchmarks">${op(benchmarks)}</optgroup><option value="otra">Otra prueba</option></select></label><label data-solo-otra hidden>Nombre<input name="nombre" maxlength="60"></label><label data-solo-otra hidden>Se mide en<select name="tipo"><option value="carga">Kilos</option><option value="tiempo">Tiempo</option><option value="rondas">Rondas</option></select></label><label><span data-dp-unidad>Resultado en kg</span><input name="valor" required autocomplete="off" inputmode="decimal" placeholder="100"></label><label>Fecha<input type="date" name="fecha" value="${today()}" max="${today()}" required></label><label>Versión<select name="escalado"><option value="">Rx</option><option value="1">Escalado</option></select></label><button class="nt-button accent" type="submit">${icon('plus',{size:16})}Guardar marca</button><p class="dp-error" role="alert"></p></form>
 ${filas?`<div class="dp-tabla"><table><thead><tr><th scope="col">Prueba</th><th scope="col">Mejor marca</th><th scope="col">Fecha</th><th scope="col">Según su peso</th><th scope="col">Según su músculo</th></tr></thead><tbody>${filas}</tbody></table></div>
  <div class="dp-series"><h3>${esc(nombreMarca(sel[0]))} junto a su composición</h3>${serie(nombreMarca(sel[0]),'',sel.map(m=>({f:m.fecha,v:m.valor})),desde,hasta,v=>textoMarca({tipo:sel[0].tipo,valor:v}))}${serie('Masa muscular','kg',mus,desde,hasta)}${serie('Grasa corporal','%',gra,desde,hasta)}<p class="dp-eje"><span>${corta(desde)}</span><span>${corta(hasta)}</span></p>${mus.length||gra.length?'<p class="nd-nota">Los gráficos comparten las fechas. La composición solo une controles hechos con el mismo método.</p>':'<p class="nd-nota">Registra una evaluación corporal para compararla con sus marcas.</p>'}</div>
  <details class="nd-plegable"><summary>${icon('history',{size:18})}<span>Todas las marcas de ${esc(nombreMarca(sel[0]))}</span>${icon('chevron-down',{size:18})}</summary><ul class="dp-filas">${sel.slice().reverse().map(m=>`<li><div><strong>${textoMarca(m)}</strong><small>${corta(m.fecha)}${m.tipo==='carga'?'':m.escalado?', escalado':', Rx'}</small></div><button type="button" class="nt-button icon" data-dp-borrar="${m.id}" aria-label="Borrar la marca del ${corta(m.fecha)}">${icon('trash-2',{size:16})}</button></li>`).join('')}</ul></details>`:'<p class="nd-nota">Guarda su primer 1RM o benchmark para ver su avance junto a su composición corporal.</p>'}</section>`;}

function pintarResultados(){
 const {caja,id,sesiones,registros,d}=ultimo;if(!caja.isConnected)return;
 const c=cargaSemanal(registrosCarga(d,sesiones,registros),today()),e=d.energia,ult=d.reportes.filter(r=>r.rpe).slice(-6).reverse();
 caja.innerHTML=`<div class="dp"><section class="nt-panel dp-bloque dp-ancho"><div class="dp-cab"><h2>Carga de entrenamiento</h2>${estadoCarga(c)}</div>
  <div class="dp-carga"><dl class="dp-cifras">${cifra('Últimos 7 días',fmt(c.aguda),'esfuerzo × minutos')}${cifra('Aguda : crónica',fmt(c.relacion,2),c.relacion===null?`Llevas ${c.historia} de 28 días`:'habitual entre 0,8 y 1,3')}${cifra('Monotonía',fmt(c.monotonia,2),'bajo 2 hay buena variación')}${cifra('Tensión',fmt(c.tension),'carga × monotonía')}</dl>${barras(c)}</div>
  ${ult.length?`<details class="nd-plegable"><summary>${icon('smartphone',{size:18})}<span>Lo que reportó en sus últimas sesiones</span>${icon('chevron-down',{size:18})}</summary><ul class="dp-filas">${ult.map(r=>`<li><div><strong>${esc(sesiones.find(s=>s.id===r.sesion)?.title||'Sesión')}</strong><small>${corta(r.fecha)}${r.minutos?', '+fmt(r.minutos)+' min':''}${r.reloj?', '+fmt(r.reloj)+' kcal del reloj':''}</small></div><span>RPE ${fmt(r.rpe,1)}</span></li>`).join('')}</ul></details>`:''}${fuente('foster','aguda')}</section>
  <div class="dp-columna"><section class="nt-panel dp-bloque"><h2>Energía disponible</h2>${e?.disponible?`<p class="dp-grande">${fmt(e.disponible.valor,1)} <small>kcal por kg de masa libre de grasa</small></p><p class="dp-estado es-${e.disponible.nivel==='adecuada'?'adecuada':e.disponible.nivel==='baja'?'alta':'atencion'}">${icon(e.disponible.nivel==='adecuada'?'circle-check':'circle-alert',{size:16})}<span>${esc(e.disponible.texto)}</span></p><p class="nd-nota">Pauta de ${fmt(e.ingesta)} kcal menos ${fmt(e.ejercicio)} kcal de ejercicio al día, con ${fmt(e.mlg,1)} kg de masa libre de grasa.</p>`:`<p class="nd-nota">${esc(e?.falta||'Completa su evaluación corporal y activa el gasto por tipo de día en su pauta.')}</p>`}${fuente('reds')}</section>
  ${hidrat(d,sesiones)}</div>${bienestar(d,c)}${marcas(d)}</div>`;
 // En pantallas angostas la tabla de bienestar parte mostrando los días más recientes.
 for(const t of caja.querySelectorAll('.dp-tabla:has(caption)'))t.scrollLeft=t.scrollWidth;
}
async function cargar(det,forzar=false){
 const {caja,id}=det;caja.innerHTML='<p class="nd-nota" role="status">Cargando sus métricas…</p>';
 try{const d=await datosDeporte(id,forzar);if(!caja.isConnected)return;ultimo={...det,d};pintarResultados();}
 catch(e){if(caja.isConnected)caja.innerHTML=`<p class="nd-aviso" role="alert">${icon('circle-alert',{size:16})}${esc(e.message)}</p>`;}
}
document.addEventListener('nt-resultados',e=>cargar(e.detail));
document.addEventListener('nt-planificacion',async e=>{const {caja,id,sesiones,registros}=e.detail;
 try{const d=await datosDeporte(id);if(!caja.isConnected)return;const regs=registrosCarga(d,sesiones,registros);if(!regs.length){caja.innerHTML='';return;}const c=cargaSemanal(regs,today()),t=tendenciaBienestar(d.bienestar,today());
  caja.innerHTML=`<details class="dp-plan"><summary>${icon('activity',{size:18})}<span><strong>Carga ${fmt(c.aguda)}</strong> en 7 días${c.relacion!==null?`, relación ${fmt(c.relacion,2)}`:''}${t.semana?`, bienestar ${fmt(t.semana,1)} de 5`:''}</span>${estadoCarga(c)}${icon('chevron-down',{size:18})}</summary>${barras(c)}<button type="button" class="nt-button text" data-nt-page="results">Ver todas sus métricas</button></details>`;}catch{caja.innerHTML='';}});
document.addEventListener('change',e=>{const f=e.target.closest?.('[data-dp-form]');if(!f||!['prueba','tipo'].includes(e.target.name))return;const otra=f.prueba.value==='otra';f.querySelectorAll('[data-solo-otra]').forEach(x=>x.hidden=!otra);const tipo=otra?f.tipo.value:[...levantamientos,...benchmarks].find(x=>x.id===f.prueba.value).tipo;f.querySelector('[data-dp-unidad]').textContent={carga:'Resultado en kg',tiempo:'Tiempo en min:seg',rondas:'Rondas'}[tipo];f.valor.placeholder={carga:'100',tiempo:'4:35',rondas:'18'}[tipo];f.valor.inputMode=tipo==='tiempo'?'text':'decimal';});
document.addEventListener('submit',async e=>{const f=e.target.closest?.('[data-dp-form]');if(!f)return;e.preventDefault();const err=f.querySelector('.dp-error'),b=f.querySelector('[type=submit]'),otra=f.prueba.value==='otra',tipo=otra?f.tipo.value:[...levantamientos,...benchmarks].find(x=>x.id===f.prueba.value).tipo,valor=tipo==='tiempo'?segundos(f.valor.value):Number(f.valor.value.replace(',','.'));
 if(!valor){err.textContent=tipo==='tiempo'?'Escribe el tiempo como minutos:segundos, por ejemplo 4:35.':'Escribe un resultado mayor que cero.';f.valor.focus();return;}
 b.disabled=true;err.textContent='';
 try{const {marca}=await pedir('/api/deporte/marcas',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({paciente:ultimo.id,prueba:f.prueba.value,nombre:f.nombre.value,tipo,valor,fecha:f.fecha.value,escalado:tipo!=='carga'&&f.escalado.value==='1'})});ultimo.d.marcas=[...ultimo.d.marcas,marca].sort((a,b)=>a.fecha.localeCompare(b.fecha));elegida=clave(marca);pintarResultados();}
 catch(x){err.textContent=x.message;b.disabled=false;}});
document.addEventListener('click',async e=>{const m=e.target.closest('[data-dp-marca]');if(m){elegida=m.dataset.dpMarca;pintarResultados();return;}
 const b=e.target.closest('[data-dp-borrar]');if(!b)return;
 if(!b.classList.contains('es-confirmar')){b.classList.add('es-confirmar');b.textContent='¿Borrar?';setTimeout(()=>{if(b.isConnected){b.classList.remove('es-confirmar');b.innerHTML=icon('trash-2',{size:16});}},4000);return;}
 b.disabled=true;try{await pedir('/api/deporte/marcas/'+b.dataset.dpBorrar,{method:'DELETE'});ultimo.d.marcas=ultimo.d.marcas.filter(x=>x.id!==b.dataset.dpBorrar);pintarResultados();}catch(x){b.disabled=false;b.textContent=x.message;}});
// Resumen para la vista rápida del paciente.
export async function resumenDeporte(id,entreno){
 const d=await datosDeporte(id),ses=(entreno.sessions||[]).filter(s=>s.patientId===id),c=cargaSemanal(registrosCarga(d,ses,(entreno.logs||[]).filter(l=>l.patientId===id)),today()),t=tendenciaBienestar(d.bienestar,today()),e=d.energia?.disponible;
 if(!c.historia&&!d.bienestar.length&&!e)return '';
 return `<section class="nt-vr-bloque" aria-labelledby="nt-vr-dep"><div class="nt-vr-bloque-cab"><h3 id="nt-vr-dep">Carga y bienestar</h3></div><ul class="nt-vr-cifras"><li><span>Carga 7 días</span><strong>${fmt(c.aguda)}</strong><small>${c.relacion===null?'faltan datos':'relación '+fmt(c.relacion,2)}</small></li><li><span>Bienestar</span><strong>${t.semana?fmt(t.semana,1):'—'}</strong><small>${t.cae?'en baja':'de 5'}</small></li><li><span>Energía disp.</span><strong>${e?fmt(e.valor,1):'—'}</strong><small>${e?esc(e.nivel):'sin datos'}</small></li></ul>${c.historia?estadoCarga(c):''}</section>`;}
