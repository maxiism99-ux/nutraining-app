// Ficha del paciente en la web: plan contratado, documentos y anamnesis configurable, dentro de «Datos y hábitos».
// La anamnesis es del paciente (no de cada pauta) y se guarda sola. Sus preguntas enlazadas alimentan la encuesta.
import {icon} from './icons.js';
import {today,hace} from './dates.js';
import {programPatient,programIdentity,programHasWorkspace} from './program-ui.js';
import {TIPOS,CAMPOS,haciaEncuesta,respondidas} from './anamnesis.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),pesos=n=>new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(n);
const pedir=async(ruta,method='GET',body)=>{let r;try{r=await fetch(ruta,{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});}catch{throw new Error('No hay conexión. Se guardará al volver.');}const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.error||'No se pudo completar. Intenta de nuevo.'),{estado:r.status});return d;};
const larga=f=>new Date(f+'T12:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'}),PERIODO={mensual:'al mes',trimestral:'cada 3 meses',semestral:'cada 6 meses',anual:'al año'};
const panel=document.querySelector('[data-flow-panel=intake]'),rejilla=panel?.querySelector('.intake-grid');
const lado=document.createElement('div');lado.className='fi-lado';const caja=document.createElement('article');caja.className='card fi-anamnesis';caja.id='anamnesis';rejilla?.append(lado,caja);
let id='',cual='',d=null,docs=[],sucio=false,guardando=null,reloj=0,ultimo=0,error='',abiertos=new Set(),avisoDoc='',errorDoc='',pedido=0,conflicto=false;
const sexo=()=>document.querySelector('[data-key="sex"]')?.value||'',encuesta=k=>document.querySelector(`[data-survey="${k}"]`),bloques=()=>d.config.bloques.filter(b=>!b.mujer||sexo()==='female');

// ---------- encuesta ----------
let enlazados=[];
function enlazar(){
 const s=haciaEncuesta(d.config,d.respuestas);let traido=false;
 for(const k of Object.keys(s)){const v=encuesta(k)?.value.trim();if(v&&!s[k]&&!d.revision){const q=d.config.bloques.flatMap(b=>b.preguntas).find(q=>q.campo===k);d.respuestas[q.id]=v.slice(0,2000);traido=true;}}
 // Si la encuesta de esta pauta dice otra cosa, se muestran las dos: nada se reemplaza en silencio.
 const n=haciaEncuesta(d.config,d.respuestas);enlazados=Object.keys(n).filter(k=>{const v=encuesta(k)?.value.trim();return !v||v===n[k].trim()||v===s[k].trim()||traido&&!s[k];});
 document.querySelector('#survey-form')?.setAttribute('data-enlazados',enlazados.join(' '));espejo(true);if(traido)marcar();
}
// Abrir una ficha no es editarla: al enlazar, la copia no marca la pauta como modificada ni crea el primer plan.
function espejo(callado=!programHasWorkspace()){const s=haciaEncuesta(d.config,d.respuestas);for(const k of enlazados){const c=encuesta(k);if(c&&c.value!==s[k]){c.value=s[k];const ev=new Event('input',{bubbles:true});ev.ntSilencioso=callado;c.dispatchEvent(ev);}}}

// ---------- pintar ----------
const pregunta=(b,q)=>{const v=d.respuestas[q.id]??'',a=`data-an-q="${esc(q.id)}" aria-label="${esc(q.texto)}"`,lbl=c=>`<label class="field${q.tipo==='texto'?' fi-ancha':''}"><span>${esc(q.texto)}${q.unidad?' · '+esc(q.unidad):''}</span>${c}</label>`;
 if(q.tipo==='texto')return lbl(`<textarea ${a} rows="2" maxlength="2000">${esc(v)}</textarea>`);if(q.tipo==='numero')return lbl(`<input ${a} type="number" step="any" value="${esc(v)}">`);if(q.tipo==='fecha')return lbl(`<input ${a} type="date" value="${esc(v)}">`);
 const o=q.tipo==='sino'?[['si','Sí'],['no','No']]:q.opciones.map(x=>[x,x]);if(v&&!o.some(x=>x[0]===v))o.push([v,v]);return lbl(`<select ${a}><option value="">Sin responder</option>${o.map(([x,t])=>`<option value="${esc(x)}" ${x===v?'selected':''}>${esc(t)}</option>`).join('')}</select>`);};
const cuenta=b=>{const n=b.preguntas.filter(q=>(d.respuestas[q.id]??'')!=='').length;return b.permiso&&!d.permisos[b.id]?'Requiere autorización':n?`${n} de ${b.preguntas.length}`:'Sin responder';};
function estado(){const s=caja.querySelector('[data-an-estado]');if(!s)return;s.textContent=error||(guardando?'Guardando…':sucio?'Cambios pendientes':ultimo?hace(ultimo):'');s.classList.toggle('es-error',!!error);const r=caja.querySelector('[data-an-reintentar]');if(r){r.hidden=!error;r.textContent=conflicto?'Recargar':'Reintentar';}}
function pintar(){
 if(!panel)return;
 if(!d){lado.innerHTML='';caja.innerHTML=`<div class="card-heading"><h2>Anamnesis</h2></div><p class="small">${esc(error||(id?'Cargando…':'Guarda la ficha para completar la anamnesis, adjuntar documentos y ver su plan.'))}</p>${error?'<button type="button" class="nt-button subtle" data-an-recargar>Reintentar</button>':''}`;return;}
 const p=d.plan,r=respondidas(d.config,d.respuestas,sexo());
 lado.innerHTML=`<article class="card"><div class="card-heading"><h2>Plan contratado</h2></div>${p?`<p class="fi-plan"><strong>${esc(p.nombre)}</strong><span>${pesos(p.valor)} ${PERIODO[p.periodo]||''} · desde el ${larga(p.desde)}${p.estado==='pausada'?' · en pausa':''}</span></p>`:'<p class="small">Este paciente aún no tiene un plan.</p>'}${d.pendiente.cobros?`<p class="small">${d.pendiente.cobros===1?'Un cobro pendiente':d.pendiente.cobros+' cobros pendientes'} por ${pesos(d.pendiente.total)}${d.pendiente.vence?`, vence el ${larga(d.pendiente.vence)}`:''}.</p>`:''}
 <div class="in-acciones">${d.planes.length?`<label class="fi-elegir"><span class="sr-only">Asignar un plan</span><select data-an-plan><option value="">${p?'Cambiar de plan':'Asignar un plan'}</option>${d.planes.filter(x=>x.nombre!==p?.nombre).map(x=>`<option value="${x.id}">${esc(x.nombre)}</option>`).join('')}</select></label>`:''}<button type="button" class="nt-button subtle" data-an-consulta="${d.planes.length?'cobros':'planes'}">${d.planes.length?'Ver cobros':'Crear planes'}</button></div><p class="small" data-an-plan-aviso role="status"></p></article>
 <article class="card"><div class="card-heading"><h2>Documentos</h2></div><p class="small">Exámenes, derivaciones o consentimientos. PDF o foto de hasta 4 MB; solo tú los ves.</p>${docs.length?`<ul class="ap-lista in-lista fi-docs">${docs.map(a=>`<li><span>${esc(a.titulo)}<small>${larga(a.fecha)}</small></span><span class="in-fila"><button type="button" class="nt-button subtle" data-an-abrir="${a.id}">Abrir</button><button type="button" class="nt-button icon" data-an-borrar="${a.id}" aria-label="Borrar ${esc(a.titulo)}">${icon('trash-2',{size:20})}</button></span></li>`).join('')}</ul>`:''}<label class="nt-button subtle fi-subir">${icon('upload',{size:16})}Adjuntar documento<input type="file" accept="image/*,application/pdf" class="sr-only" data-an-archivo></label><p class="small ${errorDoc?'es-error':''}" role="status">${esc(errorDoc||avisoDoc)}</p></article>`;
 caja.innerHTML=`<div class="card-heading"><div><h2>Anamnesis</h2><p class="small">${r.hechas} de ${r.total} respuestas</p></div><div class="fi-cab"><span class="fi-estado" data-an-estado role="status"></span><button type="button" class="nt-button subtle" data-an-reintentar hidden>Reintentar</button><button type="button" class="nt-button subtle" data-an-configurar>${icon('sliders-horizontal',{size:16})}Editar preguntas</button></div></div>
 ${bloques().map(b=>`<details data-an-bloque="${esc(b.id)}" ${abiertos.has(b.id)?'open':''}><summary><span>${esc(b.titulo)}</span><small>${cuenta(b)}</small></summary>${b.permiso&&!d.permisos[b.id]?`<div class="fi-permiso"><p>Son datos sensibles. Explícale para qué los usarás, que solo tú los verás y que puede pedir que los borres cuando quiera.</p><label class="pr-marca"><input type="checkbox" data-an-permiso="${esc(b.id)}">El paciente autorizó registrar estos datos</label></div>`:`<div class="fi-preguntas">${b.preguntas.map(q=>pregunta(b,q)).join('')||'<p class="small">Este bloque no tiene preguntas.</p>'}</div>${b.permiso?`<p class="small">Autorizado el ${larga(d.permisos[b.id])}. <button type="button" class="nt-button text" data-an-retirar="${esc(b.id)}">Retirar y borrar estas respuestas</button></p>`:''}`}</details>`).join('')}`;
 estado();
}
// ---------- guardar ----------
function marcar(){sucio=true;error='';clearTimeout(reloj);reloj=setTimeout(guardar,1500);estado();}
async function guardar(){
 clearTimeout(reloj);if(guardando){await guardando;}if(!sucio||!d||conflicto)return;const para=id,copia=d;sucio=false;
 guardando=(async()=>{try{const x=await pedir('/api/ficha/anamnesis','PUT',{paciente:para,revision:copia.revision,respuestas:Object.fromEntries(copia.config.bloques.flatMap(b=>b.preguntas).map(q=>[q.id,copia.respuestas[q.id]??''])),permisos:copia.permisos});copia.revision=x.revision;copia.permisos=x.permisos;if(d===copia){ultimo=Date.now();error='';}}
  catch(e){if(d===copia){sucio=true;error=e.message;conflicto=e.estado===409;}}})();
 estado();await guardando;guardando=null;estado();
}
// Reintenta solo cada 30 segundos y mantiene al día «Guardado hace…».
setInterval(()=>{if(sucio&&!guardando&&!conflicto)guardar();},30000);setInterval(estado,5000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sucio)guardar();});addEventListener('beforeunload',e=>{if(sucio){e.preventDefault();e.returnValue='';}});
{const antes=window.nuTrainingFlush;window.nuTrainingFlush=async(...a)=>{await guardar();return antes?.(...a);};}
async function cargar(forzar=false){
 const n=programPatient()?.id||'',cambio=cual!==programIdentity();cual=programIdentity();if(n===id&&!forzar){if(cambio&&d)enlazar();return;}if(sucio&&!conflicto)await guardar();const v=++pedido;id=n;d=null;docs=[];sucio=false;conflicto=false;error='';ultimo=0;avisoDoc=errorDoc='';pintar();if(!n)return;document.querySelector('#survey-form')?.removeAttribute('data-enlazados');
 try{const [x,a]=await Promise.all([pedir('/api/ficha/anamnesis?paciente='+encodeURIComponent(n)),pedir('/api/evaluacion/archivos?paciente='+encodeURIComponent(n))]);if(v!==pedido)return;d=x;docs=a.archivos.filter(f=>f.tipo==='documento');ultimo=x.guardado?Date.parse(x.guardado):0;if(!abiertos.size)abiertos.add(d.config.bloques[0].id);enlazar();}
 catch(e){if(v!==pedido)return;error=e.message;}pintar();
}
document.addEventListener('anthro-comparacion',()=>queueMicrotask(()=>cargar()));document.addEventListener('patients-updated',()=>cargar());
document.addEventListener('change',e=>{if(e.target.dataset?.key==='sex'&&d)pintar();});

const responder=t=>{const q=t.dataset.anQ;if(q===undefined)return;d.respuestas[q]=t.type==='number'?(t.value===''?'':Number(t.value)):t.value;const b=t.closest('[data-an-bloque]'),c=d.config.bloques.find(x=>x.id===b.dataset.anBloque);b.querySelector('summary small').textContent=cuenta(c);marcar();espejo();};
// La anamnesis no es parte de la pauta: sus cambios no marcan la pauta como pendiente.
caja.addEventListener('input',e=>{e.stopPropagation();if(e.target.matches('textarea,input:not([type=checkbox])'))responder(e.target);});
caja.addEventListener('change',e=>{e.stopPropagation();const t=e.target;if(t.matches('select'))responder(t);if(t.dataset.anPermiso){d.permisos[t.dataset.anPermiso]=today();marcar();pintar();caja.querySelector(`[data-an-bloque="${t.dataset.anPermiso}"] [data-an-q]`)?.focus();}});
caja.addEventListener('toggle',e=>{const k=e.target.dataset?.anBloque;if(k)e.target.open?abiertos.add(k):abiertos.delete(k);},true);
lado.addEventListener('input',e=>e.stopPropagation());
lado.addEventListener('change',async e=>{e.stopPropagation();const t=e.target,para=id;
 if('anPlan' in t.dataset&&t.value){t.disabled=true;try{await pedir('/api/consulta/suscripciones','POST',{patientId:para,planId:t.value,inicio:today()});const x=await pedir('/api/ficha/anamnesis?paciente='+encodeURIComponent(para));if(id===para){d.plan=x.plan;d.pendiente=x.pendiente;pintar();lado.querySelector('[data-an-plan-aviso]').textContent='Plan asignado desde hoy.';}}catch(x){t.disabled=false;t.value='';lado.querySelector('[data-an-plan-aviso]').textContent=x.message;}}
 if('anArchivo' in t.dataset&&t.files[0]){const f=t.files[0];errorDoc='';avisoDoc='Subiendo…';pintar();try{const {preparar}=await import('./evaluacion-ui.js'),a=await preparar(f),r=await pedir('/api/evaluacion/archivos','POST',{paciente:para,tipo:'documento',titulo:f.name.replace(/\.[a-z0-9]+$/i,'').slice(0,120)||'Documento',fecha:today(),...a});if(id===para){docs.unshift(r.archivo);avisoDoc='Documento adjunto.';}}catch(x){avisoDoc='';errorDoc=x.message;}if(id===para)pintar();}});
panel?.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!b.closest('.fi-lado,.fi-anamnesis'))return;const x=b.dataset;
 if('anRecargar' in x)return cargar(true);if('anReintentar' in x)return conflicto?cargar(true):guardar();
 if('anConsulta' in x){document.dispatchEvent(new CustomEvent('nt-abrir-consulta',{detail:x.anConsulta==='planes'?{vista:'planes'}:{cobrosDe:id}}));return;}
 if('anConfigurar' in x){await guardar();configurarAnamnesis(()=>cargar(true));return;}
 if(x.anRetirar){if(x.seguro!=='1'){x.seguro='1';b.textContent='Sí, borrar estas respuestas';return;}delete d.permisos[x.anRetirar];for(const q of d.config.bloques.find(k=>k.id===x.anRetirar).preguntas)delete d.respuestas[q.id];marcar();pintar();return;}
 if(x.anAbrir){// La pestaña se abre antes de pedir el enlace, para que el navegador no la bloquee.
  const w=window.open('','_blank');if(w)w.opener=null;try{const r=await pedir('/api/ficha/enlace/'+x.anAbrir,'POST'),{CONFIG}=await import('./config.js'),u=CONFIG.api+r.ruta;if(w)w.location.replace(u);else location.href=u;}catch(err){w?.close();errorDoc=err.message;pintar();}return;}
 if(x.anBorrar){if(x.seguro!=='1'){x.seguro='1';b.classList.remove('icon');b.textContent='Borrar';return;}b.disabled=true;try{await pedir('/api/evaluacion/archivos/'+x.anBorrar,'DELETE');docs=docs.filter(a=>a.id!==x.anBorrar);avisoDoc='Documento borrado.';errorDoc='';}catch(err){errorDoc=err.message;}pintar();}
});

// ---------- configurar preguntas ----------
const nuevoId=()=>'p-'+crypto.randomUUID().slice(0,13);
export async function configurarAnamnesis(alGuardar){
 const g=document.createElement('dialog');g.className='pr-dialogo ap-dialogo fi-config';g.setAttribute('aria-labelledby','fi-config-t');g.innerHTML=`<div class="ap-cab"><div><h2 id="fi-config-t">Preguntas de la anamnesis</h2><p>Valen para todos tus pacientes. Lo que ya respondieron se conserva aunque quites la pregunta.</p></div><button type="button" class="nt-button icon" data-cerrar aria-label="Cerrar">${icon('x',{size:20})}</button></div><div data-lista><p class="ap-vacio">Cargando…</p></div><p role="alert"></p><div class="in-acciones" data-pie hidden><button type="button" class="nt-button accent" data-guardar>Guardar preguntas</button><button type="button" class="nt-button subtle" data-nuevo-bloque>${icon('plus',{size:16})}Agregar bloque</button><button type="button" class="nt-button text" data-restaurar>Volver a las preguntas iniciales</button></div>`;
 document.body.append(g);g.showModal();g.addEventListener('close',()=>g.remove());const L=g.querySelector('[data-lista]'),err=g.querySelector('[role=alert]');let c,base,abierto='',cambios=false;
 try{const r=await pedir('/api/ficha/preguntas');c=r.config;base=r.base;}catch(e){L.innerHTML='';err.textContent=e.message;g.querySelector('[data-cerrar]').onclick=()=>g.close();return;}
 g.querySelector('[data-pie]').hidden=false;const mover=(l,i,n)=>{if(l[i+n])[l[i],l[i+n]]=[l[i+n],l[i]];};
 const flechas=(t,i,n,que)=>`<button type="button" class="nt-button icon" data-${que}="-1" ${i?'':'disabled'} aria-label="Subir ${esc(t)}">${icon('chevron-up',{size:16})}</button><button type="button" class="nt-button icon" data-${que}="1" ${i<n-1?'':'disabled'} aria-label="Bajar ${esc(t)}">${icon('chevron-down',{size:16})}</button>`;
 const ver=()=>{L.innerHTML=c.bloques.map((b,i)=>`<details data-b="${i}" ${b.id===abierto?'open':''}><summary><span>${esc(b.titulo||'Bloque nuevo')}</span><small>${b.preguntas.length} ${b.preguntas.length===1?'pregunta':'preguntas'}</small></summary><div class="fi-bloque"><div class="fi-fila"><label>Título del bloque<input data-titulo maxlength="80" value="${esc(b.titulo)}"></label><span class="in-fila">${flechas(b.titulo,i,c.bloques.length,'mover-b')}<button type="button" class="nt-button icon" data-quitar-b aria-label="Quitar el bloque ${esc(b.titulo)}">${icon('trash-2',{size:16})}</button></span></div><label class="pr-marca"><input type="checkbox" data-mujer ${b.mujer?'checked':''}>Solo para pacientes de sexo femenino</label><label class="pr-marca"><input type="checkbox" data-permiso ${b.permiso?'checked':''}>Pedir autorización del paciente (datos sensibles)</label>
 ${b.preguntas.map((q,j)=>`<div class="fi-pregunta" data-p="${j}"><label>Pregunta<input data-texto maxlength="160" value="${esc(q.texto)}"></label><label>Respuesta<select data-tipo>${TIPOS.map(([k,t])=>`<option value="${k}" ${k===q.tipo?'selected':''}>${t}</option>`).join('')}</select></label><span class="in-fila">${flechas(q.texto,j,b.preguntas.length,'mover-p')}<button type="button" class="nt-button icon" data-quitar-p aria-label="Quitar ${esc(q.texto||'pregunta')}">${icon('x',{size:16})}</button></span>${q.tipo==='opcion'?`<label class="fi-ancha">Opciones, una por línea<textarea data-opciones rows="${Math.min(8,Math.max(3,(q.opciones||[]).length))}">${esc((q.opciones||[]).join('\n'))}</textarea></label>`:q.tipo==='numero'?`<label class="fi-ancha">Unidad (opcional)<input data-unidad maxlength="20" value="${esc(q.unidad||'')}"></label>`:q.campo?`<small class="fi-ancha">Se usa en los informes como «${CAMPOS[q.campo]}».</small>`:''}</div>`).join('')}<button type="button" class="nt-button subtle" data-nueva-p>${icon('plus',{size:16})}Agregar pregunta</button></div></details>`).join('');};ver();
 L.addEventListener('toggle',e=>{if(e.target.open)abierto=c.bloques[e.target.dataset.b]?.id;},true);
 L.addEventListener('input',e=>{cambios=true;const t=e.target,b=c.bloques[t.closest('[data-b]').dataset.b],q=b.preguntas[t.closest('[data-p]')?.dataset.p],k=t.dataset;if('titulo' in k){b.titulo=t.value;t.closest('details').querySelector('summary span').textContent=t.value;}else if('mujer' in k)b.mujer=t.checked;else if('permiso' in k)b.permiso=t.checked;else if('texto' in k)q.texto=t.value;else if('opciones' in k)q.opciones=t.value.split('\n');else if('unidad' in k)q.unidad=t.value;});
 L.addEventListener('change',e=>{const t=e.target;if('tipo' in t.dataset){const b=c.bloques[t.closest('[data-b]').dataset.b],q=b.preguntas[t.closest('[data-p]').dataset.p];q.tipo=t.value;abierto=b.id;ver();}});
 g.addEventListener('click',async e=>{const t=e.target.closest('button'),k=t?.dataset;if(e.target===g||k&&'cerrar' in k){const z=g.querySelector('[data-cerrar]');if(cambios&&z.dataset.seguro!=='1'){z.dataset.seguro='1';err.textContent='Hay cambios sin guardar. Vuelve a cerrar para descartarlos.';return;}g.close();return;}if(!t)return;
  const i=Number(t.closest('[data-b]')?.dataset.b),b=c.bloques[i],j=Number(t.closest('[data-p]')?.dataset.p);
  if('guardar' in k){t.disabled=true;err.textContent='';try{await pedir('/api/ficha/preguntas','PUT',{config:c});g.close();alGuardar?.();}catch(x){err.textContent=x.message;t.disabled=false;}return;}
  if('restaurar' in k){if(k.seguro!=='1'){k.seguro='1';t.textContent='Sí, volver a las iniciales';return;}c=structuredClone(base);k.seguro='';t.textContent='Volver a las preguntas iniciales';}
  else if('nuevoBloque' in k){abierto=nuevoId();c.bloques.push({id:abierto,titulo:'',preguntas:[{id:nuevoId(),texto:'',tipo:'texto'}]});}
  else if(k.moverB){mover(c.bloques,i,Number(k.moverB));}else if('quitarB' in k)c.bloques.splice(i,1);else if(k.moverP)mover(b.preguntas,j,Number(k.moverP));else if('quitarP' in k)b.preguntas.splice(j,1);else if('nuevaP' in k)b.preguntas.push({id:nuevoId(),texto:'',tipo:'texto'});else return;
  cambios=true;if(b&&!('quitarB' in k))abierto=b.id;ver();if('nuevoBloque' in k)L.querySelector('details[open] [data-titulo]')?.focus();if('nuevaP' in k)L.querySelector('details[open] [data-p]:last-of-type [data-texto]')?.focus();});
}
cargar(true);
