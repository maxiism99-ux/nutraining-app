// Pantalla de la pauta por tipo de día: moldes, contexto del paciente, adecuación en vivo, comentarios, suplementos y recetario.
import {icon} from './icons.js';
import {groups,exchangeLabels} from './core.js';
import {diasSemana,suplementos as catalogo,evidencias,estiloTipo} from './metricas-deportivas.js';
import {totalRecordatorio} from './prescripcion.js';
import {ajustes} from './consulta-config.js';
import {avisosHorario,adecuacionPauta,nombreEstado,suplementoNuevo,MAX_SUPLEMENTOS,MAX_MOLDES} from './moldes.js';
import {tiemposReceta} from './program-model.js';
import {recetasDePartida,aporteReceta,filtrarRecetas,porcionesReceta,nombreTiempo} from './recetas.js';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=0)=>v!==null&&Number.isFinite(v)?v.toLocaleString('es-CL',{maximumFractionDigits:d}):'—';
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const iconoEstado={ok:'circle-check',bajo:'trending-down',sobre:'trending-up'};
// La parte con IA vive en la versión web y usa esto para leer la pauta y aplicar lo que el profesional confirme.
export let puente=null;

export function initPauta(op){
 const caja=$('#pauta-moldes'),refe=$('#pauta-referencia'),avisos=$('#pauta-avisos'),ade=$('#pauta-adecuacion'),com=$('#pauta-comentarios'),sup=$('#pauta-suplementos'),rec=$('#pauta-recetario');
 if(!caja)return {pintar(){},refrescar(){}};
 let editando=false,recetas=null,filtro={tiempo:'',texto:''},errorRecetas='',abiertas=new Set();
 const nombreDia=i=>diasSemana[i];
 const color=m=>op.tipo(m.tipo)?.color||(m.tipo?estiloTipo({tipos:{}},m.tipo).color:'var(--nt-muted)');
 const lista=dias=>dias.length===7?'todos los días':dias.map(i=>nombreDia(i).slice(0,3).toLowerCase()).join(', ');

 // ---------- Moldes ----------
 function pintarMoldes(){
  const ms=op.moldes(),m=op.molde();
  const cab=`<div class="nd-titulo"><div><h2>${ms.porTipo?'Pauta por tipo de día':'Una pauta para toda la semana'}</h2><p>${ms.porTipo?'Cada molde tiene sus comidas y porciones. Tu paciente ve el que corresponde a cada día.':'Puedes tener una pauta distinta para descanso, fuerza, metcon o doble sesión.'}</p></div><div class="nd-modo" role="group" aria-label="Cómo organizar la pauta"><button type="button" data-pm-modo="0" aria-pressed="${!ms.porTipo}">Igual todos los días</button><button type="button" data-pm-modo="1" aria-pressed="${ms.porTipo}">Por tipo de día</button></div></div>`;
  if(!ms.porTipo||!m){caja.innerHTML=cab;return;}
  const o=op.objetivo(m),ref=op.sesiones(),usados=id=>ms.dias.map((d,i)=>d===id?i:-1).filter(i=>i>=0);
  caja.innerHTML=cab+`<div class="pm-moldes" role="tablist" aria-label="Moldes">${ms.lista.map(x=>{const k=op.objetivo(x),d=usados(x.id);return `<button type="button" role="tab" aria-selected="${x.id===m.id}" data-pm-abrir="${x.id}" style="--tipo:${esc(color(x))}"><span><i aria-hidden="true"></i>${esc(x.nombre)}</span><small>${k?fmt(k.k)+' kcal · ':''}${d.length?lista(d):'sin días'}</small></button>`;}).join('')}${ms.lista.length<MAX_MOLDES?`<button type="button" class="pm-mas" data-pm-nuevo>${icon('copy-plus',{size:16})}Crear variante</button>`:''}</div>
  <div class="pm-dias" role="group" aria-label="Molde de cada día">${ms.dias.map((d,i)=>`<label>${nombreDia(i)}<select data-pm-dia="${i}">${ms.lista.map(x=>`<option value="${x.id}" ${x.id===d?'selected':''}>${esc(x.nombre)}</option>`).join('')}</select></label>`).join('')}</div>
  <div class="pm-pie"><p class="nd-nota">${o?`Objetivo de este molde: ${fmt(o.k)} kcal, ${fmt(o.c)} g de carbohidratos, ${fmt(o.p)} g de proteína y ${fmt(o.f)} g de grasa.`:'Completa el paso «Actividad y objetivo» para calcular el objetivo.'}${ref.dia?` Horarios según el ${nombreDia(ref.dia.i).toLowerCase()}: ${ref.sesiones.map(s=>`${s.hora} ${esc(s.titulo||'Sesión')}`).join(' y ')}.`:''}</p>
  <div class="pm-acciones"><button type="button" class="nt-button subtle" data-pm-renombrar>${icon('pencil',{size:16})}Cambiar nombre</button><button type="button" class="nt-button subtle" data-pm-todos ${o?'':'disabled'}>${icon('refresh-cw',{size:16})}Prellenar todos</button>${ms.lista.length>1?`<button type="button" class="nt-button subtle" data-pm-borrar>${icon('trash-2',{size:16})}Borrar molde</button>`:''}</div></div>
  ${editando?`<form class="pm-nombre" data-pm-nombre><label>Nombre del molde<input name="nombre" maxlength="60" required value="${esc(m.nombre)}"></label><button type="submit" class="nt-button accent">Guardar nombre</button><button type="button" class="nt-button subtle" data-pm-cancelar>Cancelar</button></form>`:''}`;
 }
 caja.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,ms=op.moldes(),m=op.molde();
  if(d.pmModo!==undefined){const si=d.pmModo==='1';if(si===ms.porTipo)return;const primera=si&&ms.lista.length<2,con=op.comidas().length>0;op.porTipo(si);pintar();caja.querySelector(`[data-pm-modo="${d.pmModo}"]`)?.focus();
   op.avisar(si?(primera&&con&&op.moldes().lista.length>1?`«${op.moldes().lista[0].nombre}» conserva tu pauta. Los demás moldes quedaron prellenados: revísalos.`:'Asigna un molde a cada día.'):'Todos los días usan el primer molde. Los demás quedan guardados.');}
  else if(d.pmAbrir){editando=false;op.abrir(d.pmAbrir);pintar();caja.querySelector(`[data-pm-abrir="${d.pmAbrir}"]`)?.focus();}
  else if(d.pmNuevo!==undefined){const base=m.nombre.replace(/ · variante( \d+)?$/,''),n=ms.lista.filter(x=>x.nombre.startsWith(base+' · variante')).length;if(op.nuevo(m.id,`${base} · variante${n?' '+(n+1):''}`.slice(0,60))){editando=true;pintar();caja.querySelector('[name=nombre]')?.select();}}
  else if(d.pmRenombrar!==undefined){editando=true;pintarMoldes();caja.querySelector('[name=nombre]')?.select();}
  else if(d.pmCancelar!==undefined){editando=false;pintarMoldes();}
  else if(d.pmTodos!==undefined){if(!confirm('Se reemplazarán las porciones de todos los moldes por una propuesta nueva. Los horarios y preparaciones se conservan. ¿Continuar?'))return;op.prellenarTodos();pintar();op.avisar('Moldes prellenados según su objetivo y horarios. Revisa cada uno.');}
  else if(d.pmBorrar!==undefined){if(!confirm(`¿Borrar el molde «${m.nombre}»? Sus días pasarán a «${ms.lista.find(x=>x.id!==m.id).nombre}».`))return;op.borrar(m.id);editando=false;pintar();}
 });
 caja.addEventListener('change',e=>{const i=e.target.dataset.pmDia;if(i===undefined)return;op.moldes().dias[i]=e.target.value;op.guardar();pintar();caja.querySelector(`[data-pm-dia="${i}"]`)?.focus();});
 caja.addEventListener('submit',e=>{if(!e.target.matches('[data-pm-nombre]'))return;e.preventDefault();const n=e.target.nombre.value.trim();if(!n)return;op.molde().nombre=n;editando=false;op.guardar();pintarMoldes();});

 // ---------- Lo que contó el paciente ----------
 function pintarReferencia(){
  const r=op.recordatorio(),s=op.encuesta(),t=totalRecordatorio(r),bloque=(n,v)=>`<div><dt>${n}</dt><dd>${v&&v.trim()?esc(v):'<span class="pm-vacio">Sin registro</span>'}</dd></div>`;
  refe.innerHTML=`<summary>${icon('clipboard-list',{size:18})}<span>Lo que come y lo que evita</span>${icon('chevron-down',{size:18})}</summary><div class="pm-ref">
  <section><h3>Recordatorio de 24 horas</h3>${r.comidas.length?`<ul>${r.comidas.map(c=>`<li><b>${esc(c.hora)} ${esc(c.nombre)}</b><span>${esc(c.detalle)||Object.entries(c.porciones).map(([g,n])=>`${fmt(n,2)} P ${exchangeLabels[g].toLowerCase()}`).join(' + ')||'Sin detalle'}</span></li>`).join('')}</ul><p class="nd-nota">Total estimado: ${fmt(t.k)} kcal, ${fmt(t.c)} g de carbohidratos, ${fmt(t.p)} g de proteína y ${fmt(t.f)} g de grasa.</p>`:'<p class="pm-vacio">Sin registro</p>'}</section>
  <dl>${bloque('Alergias e intolerancias',s.allergies)}${bloque('Alimentos que evita y preferencias',s.preferences)}${bloque('Antecedentes, medicamentos y suplementos',s.health)}${bloque('Rutina y horarios',s.routine)}</dl><button type="button" class="nt-button subtle" data-pm-editar-datos>${icon('pencil',{size:16})}Editar en Datos y hábitos</button></div>`;
 }
 refe.addEventListener('click',e=>{if(!e.target.closest('[data-pm-editar-datos]'))return;document.querySelector('.tab[data-tab="planner"]')?.click();document.querySelector('[data-flow="intake"]')?.click();});

 // ---------- Horarios y adecuación en vivo ----------
 function pintarAvisos(){
  const {sesiones}=op.sesiones(),a=op.comidas().length?avisosHorario(op.comidas(),sesiones):[];
  avisos.hidden=!a.length;avisos.innerHTML=a.map((x,i)=>`<li>${icon('clock',{size:16})}<span>${esc(x.texto)}</span>${x.comida?`<button type="button" class="nt-button subtle" data-pm-comida="${i}">${icon('plus',{size:16})}Agregar a las ${x.comida.time}</button>`:''}</li>`).join('');avisos.datos=a;
 }
 avisos.addEventListener('click',e=>{const b=e.target.closest('[data-pm-comida]');if(!b)return;op.agregarComida(avisos.datos[b.dataset.pmComida].comida);op.avisar('Comida agregada. Usa «Redistribuir porciones» para darle las suyas.');});
 function pintarAdecuacion(){
  const r=op.req();ade.hidden=!op.comidas().length||r.errors.length>0;if(ade.hidden){ade.innerHTML='';return;}
  ade.innerHTML=adecuacionPauta(op.total(),r).map(x=>`<li class="es-${x.estado||'nada'}"><span class="pa-nombre">${x.nombre}</span><span class="pa-valor"><b>${fmt(x.valor)}</b> de ${fmt(x.objetivo)} ${x.unidad}</span><span class="pa-barra" aria-hidden="true"><i style="width:${Math.min(100,(x.pct||0)/1.25)}%"></i></span><span class="pa-estado">${x.estado?icon(iconoEstado[x.estado],{size:16}):''}${x.estado?nombreEstado[x.estado]:'—'}${x.estado&&x.estado!=='ok'?` · ${x.dif>0?'sobran':'faltan'} ${fmt(Math.abs(x.dif))} ${x.unidad}`:''}</span></li>`).join('');
 }

 // ---------- Comentarios prefijados ----------
 const pintarComentarios=()=>{com.innerHTML=`<span id="pm-com-titulo">Agregar un comentario</span><div role="group" aria-labelledby="pm-com-titulo">${ajustes.recomendaciones.map(({titulo:t,texto:c},i)=>`<button type="button" class="nt-button subtle" data-pm-comentario="${i}" title="${esc(c)}">${icon('plus',{size:14})}${esc(t)}</button>`).join('')}</div>`;};pintarComentarios();document.addEventListener('nt-ajustes',pintarComentarios);
 com.addEventListener('click',e=>{const b=e.target.closest('[data-pm-comentario]');if(!b)return;const {titulo:t,texto:c}=ajustes.recomendaciones[b.dataset.pmComentario];if((op.estado().criteria||'').includes(c)){op.avisar(`«${t}» ya está en las indicaciones.`);return;}op.comentario(c);op.avisar(`Agregaste «${t}». Puedes editar el texto.`);});

 // ---------- Suplementos ----------
 function pintarSuplementos(){
  const l=op.suplementos(),peso=Number(op.estado().weight);
  sup.innerHTML=`<div class="card-heading"><div><h2>Suplementación</h2><p class="small">Lo que agregues aparece en el PDF y en la app de tu paciente.</p></div></div>
  ${l.length?`<div class="ps-lista">${l.map((s,i)=>{const c=catalogo.find(x=>x.id===s.ref);return `<article class="ps-item"><div class="ps-cab"><label>Suplemento<input maxlength="80" data-ps="${i}:nombre" value="${esc(s.nombre)}"></label><label>Marca<input maxlength="80" data-ps="${i}:marca" value="${esc(s.marca)}" placeholder="Opcional"></label><label>Dosis<input maxlength="160" data-ps="${i}:dosis" value="${esc(s.dosis)}"></label><label>Horario<input maxlength="80" data-ps="${i}:horario" value="${esc(s.horario)}" placeholder="Ej.: con el almuerzo"></label><button type="button" class="nt-button icon" data-ps-quitar="${i}" aria-label="Quitar ${esc(s.nombre||'suplemento')}" title="Quitar">${icon('trash-2',{size:16})}</button></div>
   <label>Nota<input maxlength="400" data-ps="${i}:nota" value="${esc(s.nota)}" placeholder="Opcional"></label>${c?`<p class="nd-nota"><span class="nd-evidencia es-${c.evidencia}">${evidencias[c.evidencia]}</span> · ${esc(c.dosis)}${c.porKilo&&peso?` (${fmt(c.porKilo[0]*peso)} a ${fmt(c.porKilo[1]*peso)} mg)`:''}. ${esc(c.nota)}</p>`:''}</article>`;}).join('')}</div>`:''}
  <form class="ps-buscar" data-ps-buscar><label>Buscar en el catálogo o escribir otro<input name="nombre" maxlength="80" list="ps-catalogo" autocomplete="off" required ${l.length>=MAX_SUPLEMENTOS?'disabled':''}></label><datalist id="ps-catalogo">${catalogo.map(s=>`<option value="${esc(s.nombre)}">${evidencias[s.evidencia]}</option>`).join('')}</datalist><button type="submit" class="nt-button accent" ${l.length>=MAX_SUPLEMENTOS?'disabled':''}>${icon('plus',{size:16})}Agregar suplemento</button></form>`;
 }
 sup.addEventListener('input',e=>{const k=e.target.dataset.ps;if(!k)return;const [i,c]=k.split(':');op.suplementos()[i][c]=e.target.value;op.guardar();});
 sup.addEventListener('submit',e=>{e.preventDefault();const n=e.target.nombre.value.trim();if(!n)return;const c=catalogo.find(s=>norm(s.nombre)===norm(n))||catalogo.find(s=>norm(s.nombre).startsWith(norm(n))&&n.length>3);op.suplementos().push(suplementoNuevo(c||{nombre:n}));op.guardar();pintarSuplementos();sup.querySelector(`[data-ps="${op.suplementos().length-1}:dosis"]`)?.focus();});
 sup.addEventListener('click',e=>{const b=e.target.closest('[data-ps-quitar]');if(!b)return;op.suplementos().splice(Number(b.dataset.psQuitar),1);op.guardar();pintarSuplementos();sup.querySelector('[name=nombre]')?.focus();});

 // ---------- Recetario ----------
 const studio=()=>import('./program-studio.js');
 async function cargarRecetas(){try{recetas=await (await studio()).recetasGuardadas();errorRecetas='';}catch(e){errorRecetas=e.message||'No se pudieron cargar las recetas.';}pintarRecetas();}
 const chips=r=>porcionesReceta(r).map(x=>`<li><i class="exchange-dot exchange-${x.id}"></i>${fmt(x.n,2)} P ${exchangeLabels[x.id].toLowerCase()}</li>`).join('');
 function pintarRecetas(){
  const visibles=recetas?filtrarRecetas(recetas,filtro):[],ms=op.comidas();
  const foco=document.activeElement?.dataset?.prBuscar!==undefined&&rec.contains(document.activeElement);
  rec.innerHTML=`<div class="card-heading"><div><h2>Recetario</h2><p class="small">Recetas en porciones de intercambio. Tus pacientes con pauta vigente ven las que dejes visibles.</p></div>${recetas?.length?`<button type="button" class="nt-button accent" data-pr-nueva>${icon('plus',{size:16})}Nueva receta</button>`:''}</div>
  ${errorRecetas?`<p class="nd-aviso">${icon('circle-alert',{size:16})}<span>${esc(errorRecetas)}</span></p>`:recetas===null?'<p class="nd-nota" role="status">Cargando recetas…</p>'
   :!recetas.length?`<p class="nd-nota">Crea la primera o parte con 12 recetas simples que puedes editar.</p><div class="pm-acciones"><button type="button" class="nt-button accent" data-pr-partida>${icon('copy-plus',{size:16})}Agregar 12 recetas</button><button type="button" class="nt-button subtle" data-pr-nueva>${icon('plus',{size:16})}Nueva receta</button></div>`
   :`<div class="pr-filtros"><div class="nd-modo" role="group" aria-label="Tiempo de comida">${[['','Todas'],...tiemposReceta].map(([id,n])=>`<button type="button" data-pr-tiempo="${id}" aria-pressed="${filtro.tiempo===id}">${n}</button>`).join('')}</div><label><span class="nd-oculto">Buscar receta</span><input type="search" data-pr-buscar placeholder="Buscar receta o ingrediente" value="${esc(filtro.texto)}"></label></div>
   ${visibles.length?`<div class="pr-recetas">${visibles.map(r=>{const t=aporteReceta(r);return `<details class="pr-receta" data-pr-id="${esc(r.id)}" ${abiertas.has(r.id)?'open':''}><summary><span class="pr-receta-nombre">${esc(r.name)}<small>${[r.meals.map(nombreTiempo).join(', '),r.minutes?r.minutes+' min':'',r.visible?'':'Oculta para pacientes'].filter(Boolean).join(' · ')}</small></span><strong>${fmt(t.k)} kcal</strong>${icon('chevron-down',{size:18})}</summary><div><ul class="pr-porciones">${chips(r)}</ul><div class="pr-texto-receta"><section><h4>Ingredientes</h4><p>${esc(r.ingredients)||'Sin detalle'}</p></section><section><h4>Preparación</h4><p>${esc(r.steps)||'Sin detalle'}</p></section></div><div class="pm-acciones">${ms.length?`<label class="pr-usar"><span class="nd-oculto">Agregar ${esc(r.name)} a una comida</span><select data-pr-usar="${esc(r.id)}"><option value="">Agregar a una comida…</option>${ms.map(m=>`<option value="${m.id}">${esc(m.name)} ${esc(m.time||'')}</option>`).join('')}</select></label>`:''}<button type="button" class="nt-button subtle" data-pr-editar="${esc(r.id)}">${icon('pencil',{size:16})}Editar</button><button type="button" class="nt-button subtle" data-pr-borrar="${esc(r.id)}">${icon('trash-2',{size:16})}Borrar</button></div></div></details>`;}).join('')}</div>`:'<p class="nd-nota">Ninguna receta coincide con tu búsqueda.</p>'}`}`;
  if(foco){const i=rec.querySelector('[data-pr-buscar]');i?.focus();i?.setSelectionRange(i.value.length,i.value.length);}
 }
 const dlg=document.createElement('dialog');dlg.className='pr-dialogo';dlg.setAttribute('aria-labelledby','pr-dlg-titulo');document.body.append(dlg);
 function editarReceta(r){
  const v=r||{name:'',minutes:'',meals:filtro.tiempo?[filtro.tiempo]:[],portions:{},ingredients:'',steps:'',visible:true};
  dlg.innerHTML=`<form><h2 id="pr-dlg-titulo">${r?'Editar receta':'Nueva receta'}</h2><div class="pr-campos"><label>Nombre<input name="name" maxlength="120" required value="${esc(v.name)}"></label><label>Minutos<input name="minutes" type="number" min="0" max="600" value="${v.minutes||''}"></label></div>
  <fieldset><legend>Tiempos de comida</legend>${tiemposReceta.map(([id,n])=>`<label class="pr-marca"><input type="checkbox" name="meals" value="${id}" ${v.meals.includes(id)?'checked':''}>${n}</label>`).join('')}</fieldset>
  <fieldset class="pr-grupos"><legend>Porciones de intercambio que aporta</legend>${groups.filter(g=>!g.free).map(g=>`<label><span><i class="exchange-dot exchange-${g.id}"></i>${esc(exchangeLabels[g.id])}</span><input type="number" inputmode="decimal" min="0" max="30" step=".25" placeholder="0" name="g-${g.id}" value="${v.portions[g.id]||''}"></label>`).join('')}</fieldset>
  <label>Ingredientes<textarea name="ingredients" rows="5" maxlength="3000">${esc(v.ingredients)}</textarea></label><label>Preparación<textarea name="steps" rows="4" maxlength="4000">${esc(v.steps)}</textarea></label>
  <label class="pr-marca"><input type="checkbox" name="visible" ${v.visible?'checked':''}>Visible en la app de tus pacientes</label><p class="nd-aviso" role="alert" hidden></p><div class="pm-acciones"><button type="submit" class="nt-button accent">Guardar receta</button><button type="button" class="nt-button subtle" data-pr-cerrar>Cancelar</button></div></form>`;
  dlg.showModal();
  dlg.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target),aviso=dlg.querySelector('[role=alert]'),portions=Object.fromEntries(groups.filter(g=>!g.free).map(g=>[g.id,Number(f.get('g-'+g.id))||0]).filter(([,n])=>n>0)),error=t=>{aviso.hidden=false;aviso.textContent=t;};
   if(!f.get('name').trim())return error('Escribe el nombre de la receta.');if(!f.getAll('meals').length)return error('Elige al menos un tiempo de comida.');if(!Object.keys(portions).length)return error('Indica las porciones que aporta.');
   const boton=e.target.querySelector('[type=submit]');boton.disabled=true;
   try{await (await studio()).guardarRecetas([{id:r?.id||'receta-'+crypto.randomUUID(),created:r?.created||new Date().toISOString(),name:f.get('name').trim(),minutes:Number(f.get('minutes'))||0,meals:f.getAll('meals'),portions,ingredients:f.get('ingredients'),steps:f.get('steps'),visible:f.get('visible')==='on'}]);dlg.close();await cargarRecetas();op.avisar('Receta guardada.');}
   catch(x){error(x.message||'No se pudo guardar.');boton.disabled=false;}});
 }
 dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('[data-pr-cerrar]'))dlg.close();});
 rec.addEventListener('toggle',e=>{const id=e.target.dataset?.prId;if(id)e.target.open?abiertas.add(id):abiertas.delete(id);},true);
 rec.addEventListener('input',e=>{if(e.target.dataset.prBuscar!==undefined){e.stopPropagation();filtro.texto=e.target.value;pintarRecetas();}});
 rec.addEventListener('change',e=>{const id=e.target.dataset.prUsar;if(!id||!e.target.value)return;const r=recetas.find(x=>x.id===id),m=op.comidas().find(x=>x.id===Number(e.target.value));if(r&&m){op.preparacion(m.id,`${r.name} (${porcionesReceta(r).map(x=>`${fmt(x.n,2)} P ${exchangeLabels[x.id].toLowerCase()}`).join(' + ')})`);op.avisar(`Agregaste «${r.name}» a ${m.name}. Las porciones de la pauta no cambian.`);}e.target.value='';});
 rec.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.prTiempo!==undefined){filtro.tiempo=d.prTiempo;pintarRecetas();rec.querySelector(`[data-pr-tiempo="${d.prTiempo}"]`)?.focus();}
  else if(d.prNueva!==undefined)editarReceta();
  else if(d.prEditar)editarReceta(recetas.find(r=>r.id===d.prEditar));
  else if(d.prPartida!==undefined){b.disabled=true;try{await (await studio()).guardarRecetas(recetasDePartida());await cargarRecetas();op.avisar('Agregaste 12 recetas. Puedes editarlas o borrar las que no uses.');}catch(x){op.avisar(x.message);b.disabled=false;}}
  else if(d.prBorrar){const r=recetas.find(x=>x.id===d.prBorrar);if(!confirm(`¿Borrar la receta «${r.name}»?`))return;try{await (await studio()).borrarReceta(r.id);await cargarRecetas();}catch(x){op.avisar(x.message);}}
 });

 $('#pauta-prellenar')?.addEventListener('click',()=>{if(op.comidas().length&&!confirm('Se reemplazarán las porciones de esta pauta por una propuesta nueva. Los horarios y preparaciones se conservan. ¿Continuar?'))return;op.prellenar();pintar();});
 // Al abrir «Horarios y pauta» se trae lo que pudo cambiar en otras pantallas.
 const abrirVista=()=>{pintar();if(recetas===null)cargarRecetas();else pintarRecetas();};
 new MutationObserver(()=>{if(document.body.dataset.view==='meals')abrirVista();}).observe(document.body,{attributes:true,attributeFilter:['data-view']});
 function pintar(){pintarMoldes();pintarReferencia();pintarAvisos();pintarAdecuacion();pintarSuplementos();}
 puente={...op,refrescar:()=>pintar()};document.dispatchEvent(new CustomEvent('nt-pauta-lista'));
 pintar();
 return {pintar,refrescar(){pintarAdecuacion();pintarAvisos();if(!caja.contains(document.activeElement)&&!editando)pintarMoldes();}};
}
