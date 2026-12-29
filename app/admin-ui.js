// Administración (solo cuentas en platform_admins): quién usa NuTraining, sus alumnos, los correos y los errores.
// Sin datos clínicos: se ven cuentas, correos, conteos y fechas; nunca mediciones, pautas, sesiones ni mensajes.
import {icon} from './icons.js';
import {avatar} from './perfil-ui.js';
import {PLANES_NT,planNT,pesosNT} from './planes-nt.js';
import {profesion,especialidad,TIPOS_DOCUMENTO} from './directorio-datos.js';
import {verDocumento} from './directorio-ui.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pedir=async(ruta,opciones={})=>{const r=await fetch(ruta,{...opciones,headers:{'Content-Type':'application/json'}});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo completar.');return d;};
const hace=iso=>{if(!iso)return 'nunca';const m=Math.round((Date.now()-Date.parse(iso))/6e4);if(m<2)return 'recién';if(m<60)return `hace ${m} min`;const h=Math.round(m/60);if(h<24)return `hace ${h} h`;const d=Math.round(h/24);if(d<31)return `hace ${d} ${d===1?'día':'días'}`;return new Date(iso).toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'numeric'});};
const fechaHora=iso=>iso?new Date(iso).toLocaleString('es-CL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
const TIPOS={mensaje:'Aviso de mensaje',plan:'Plan actualizado',prueba:'Prueba',suscripcion:'Plan elegido',directorio:'Perfil público'};
const FUENTES={web:'Profesional',alumno:'Alumno',servidor:'Servidor'};

const hub=document.createElement('section');hub.id='nt-admin';hub.className='nt-hub nt-admin';hub.hidden=true;hub.setAttribute('aria-labelledby','nt-admin-titulo');
hub.innerHTML=`<div class="nt-hub-cab"><div><h1 id="nt-admin-titulo">Administración</h1>
 <p class="nt-alumnos-sub">Quién usa NuTraining, sus alumnos, los correos y los errores. Sin datos clínicos: ni mediciones, ni pautas, ni mensajes.</p></div>
 <button type="button" class="ad-boton" data-ad-recargar>${icon('refresh-cw',{size:16})}<span>Actualizar</span></button></div>
<div class="nt-hub-resumen ad-resumen" aria-live="polite"></div>
<div class="nt-hub-pestanas" role="tablist" aria-label="Apartados de Administración">
 <button type="button" role="tab" aria-selected="true" aria-controls="ad-vista" data-ad-vista="entrenadores">${icon('users',{size:16})}Entrenadores</button>
 <button type="button" role="tab" aria-selected="false" tabindex="-1" aria-controls="ad-vista" data-ad-vista="profesionales">${icon('badge-check',{size:16})}Profesionales<span class="ad-pestana-n" data-n-prof hidden></span></button>
 <button type="button" role="tab" aria-selected="false" tabindex="-1" aria-controls="ad-vista" data-ad-vista="planes">${icon('list-checks',{size:16})}Funciones por plan</button>
 <button type="button" role="tab" aria-selected="false" tabindex="-1" aria-controls="ad-vista" data-ad-vista="correos">${icon('mail',{size:16})}Correos</button>
 <button type="button" role="tab" aria-selected="false" tabindex="-1" aria-controls="ad-vista" data-ad-vista="errores">${icon('bug',{size:16})}Errores<span class="ad-pestana-n" data-n-err hidden></span></button>
</div>
<p class="nt-alumnos-aviso ad-aviso" role="status" aria-live="polite"></p>
<div id="ad-vista" role="tabpanel" class="ad-vista"></div>`;
const $=s=>hub.querySelector(s);
let vista='entrenadores',resumen=null,entrenadores=[],abierto=null,detalle=null,correos=null,errores=null,planes=null,profesionales=null,buscar='';
const aviso=(t,mal=false)=>{const a=$('.ad-aviso');a.textContent=t||'';a.classList.toggle('es-error',!!mal);};

function pintarResumen(){
 if(!resumen)return;const r=resumen;
 const dato=(n,t,ic,vistaDestino,alerta=false)=>`<button type="button" class="nt-hub-dato${alerta?' es-alerta':''}" data-ad-ir="${vistaDestino}"><span class="nt-hub-dato-icono" aria-hidden="true">${icon(ic,{size:18})}</span><strong>${n}</strong><span>${t}</span></button>`;
 $('.ad-resumen').innerHTML=dato(r.consultas,r.consultas===1?'consulta con fichas':'consultas con fichas','users','entrenadores')
  +dato(`${r.alumnosActivos}<small> / ${r.alumnos}</small>`,'alumnos con cuenta activa','graduation-cap','entrenadores')
  +dato(r.activos7,'cuentas activas en 7 días','activity','entrenadores')
  +dato(r.correoActivo?r.correos7:'—',r.correoActivo?(r.correosFallidos7?`correos en 7 días · ${r.correosFallidos7} con error`:'correos en 7 días'):'envío de correos apagado','mail','correos',!r.correoActivo||r.correosFallidos7>0)
  +dato(r.porRevisar||0,r.porRevisar===1?'perfil por revisar':'perfiles por revisar','badge-check','profesionales',r.porRevisar>0)
  +dato(r.errores,r.errores===1?'error sin resolver':'errores sin resolver','bug','errores',r.errores>0);
 for(const [s,v] of [['[data-n-err]',r.errores],['[data-n-prof]',r.porRevisar]]){const n=$(s);n.hidden=!v;n.textContent=v||'';}
}

const corta=iso=>iso?new Date(iso).toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'numeric'}):'',vencido=a=>a.estado!=='cortesia'&&!(Date.parse(a.hasta)>Date.now());
const accesoTexto=e=>{const a=e.acceso;if(!a)return '';const n=planNT(a.plan)?.nombre.toLowerCase()||'';return (a.estado==='cortesia'?'Acceso sin vencimiento':vencido(a)?'Sin acceso desde el '+corta(a.hasta):a.estado==='prueba'?'En prueba hasta el '+corta(a.hasta):a.estado==='cancelada'?'Cancelado, hasta el '+corta(a.hasta):`Plan ${n} hasta el ${corta(a.hasta)}`)+(a.pedido&&a.estado!=='activa'?`. Pidió el ${n}`:'');};
const accesoPanel=e=>e.demo?'':`<div class="ad-acceso"><h3>Suscripción</h3><p>${esc(accesoTexto(e))}.</p><form data-ad-acceso="${esc(e.id)}"><label>Cambiar acceso<select name="acceso">${PLANES_NT.map(p=>`<option value="${p.id}" ${p.id===(e.acceso.plan||'mensual')?'selected':''}>Pagó el ${p.nombre.toLowerCase()} (${pesosNT(p.total)}), suma ${p.meses} ${p.meses===1?'mes':'meses'}</option>`).join('')}<option value="cortesia">Dar acceso sin vencimiento</option><option value="quitar">Quitar el acceso</option></select></label><button type="submit" class="ad-boton">Aplicar</button></form></div>`;
function filaEntrenador(e){
 const nombre=e.nombre||e.email||'Sin cuenta dueña';
 return `<li><button type="button" class="ad-persona${abierto===e.id?' es-abierto':''}" data-ad-entrenador="${esc(e.id)}" aria-expanded="${abierto===e.id}">
  ${avatar({nombre:e.nombre,foto:e.foto},e.email,40)}
  <span class="ad-persona-txt"><b>${esc(nombre)}${e.demo?' <em class="ad-demo">Ejemplo</em>':''}</b><span>${esc(e.consulta)}${e.especialidad?` · ${esc(e.especialidad)}`:''}</span>${e.nombre?`<span class="ad-correo">${esc(e.email)}</span>`:''}</span>
  <span class="ad-cifras"><span><b>${e.fichas}</b> ${e.fichas===1?'ficha':'fichas'}</span><span><b>${e.activos}</b>/${e.alumnos} alumnos</span></span>
  <span class="ad-cuando">${esc(hace(e.ultimaVisita))}<small>${esc(accesoTexto(e))}</small></span>
  ${icon(abierto===e.id?'chevron-up':'chevron-down',{size:16})}</button>
  ${abierto===e.id?`<div class="ad-detalle">${detalle?pintarDetalle(detalle):'<p class="ad-vacio">Cargando…</p>'}</div>`:''}</li>`;
}
function pintarDetalle(d){
 const equipo=d.equipo.length>1?`<h3>Equipo</h3><ul class="ad-mini">${d.equipo.map(m=>`<li><b>${esc(m.nombre||m.email)}</b><span>${esc({owner:'Dueño',coach:'Entrenador',nutritionist:'Nutricionista',assistant:'Asistente'}[m.rol]||m.rol)} · ${esc(hace(m.ultimaVisita))}</span></li>`).join('')}</ul>`:'';
 const alumnos=d.alumnos.length?`<table class="ad-tabla"><caption class="sr-only">Alumnos de ${esc(d.consulta)}</caption><thead><tr><th scope="col">Alumno</th><th scope="col">Cuenta</th><th scope="col">Último ingreso</th><th scope="col">Último mensaje</th></tr></thead><tbody>
  ${d.alumnos.map(a=>`<tr><td><span class="ad-celda-persona">${avatar({nombre:a.nombre,foto:a.foto},a.email,28)}<span><b>${esc(a.nombre)}</b><span class="ad-correo">${esc(a.email)}</span></span></span></td>
   <td>${a.cuenta?`<span class="ad-estado es-ok">${icon('circle-check',{size:14})}Activa</span>`:`<span class="ad-estado">${icon('clock',{size:14})}Invitado ${esc(hace(a.invitado))}</span>`}</td>
   <td data-l="Último ingreso:">${esc(a.cuenta?hace(a.ultimaVisita):'')}</td><td data-l="Último mensaje:">${esc(a.ultimoMensaje?hace(a.ultimoMensaje):'')}</td></tr>`).join('')}</tbody></table>`
  :'<p class="ad-vacio">Aún no le da acceso a ningún alumno.</p>';
 const mails=d.correos.length?`<h3>Últimos correos de esta consulta</h3><ul class="ad-mini">${d.correos.slice(0,5).map(c=>`<li><b>${esc(c.para)}</b><span>${esc(TIPOS[c.tipo]||c.tipo)} · ${esc(fechaHora(c.fecha))}${c.ok?'':` · <em class="ad-mal">no se envió</em>`}</span></li>`).join('')}</ul>`:'';
 const e=entrenadores.find(x=>x.id===abierto),plan=planes&&e?`<label class="ad-plan">Nivel de funciones<select data-ad-plan-de="${esc(e.id)}">${planes.planes.map(p=>`<option value="${esc(p.id)}" ${p.id===(e.plan||'gratis')?'selected':''}>${esc(p.nombre)}</option>`).join('')}</select></label>`:'';
 const con=d.alumnos.filter(a=>a.cuenta&&a.ficha),demo=d.demo?`<div class="ad-panel ad-demo-panel"><p><b>Datos ficticios.</b> No cuentan en las cifras de arriba y nadie recibe correos. Al mirarla no se guardan cambios.</p>
  <div class="ad-demo-acciones"><button type="button" class="ad-boton es-fuerte" data-ad-ver="">${icon('eye',{size:16})}<span>Ver como profesional</span></button>${con.length?`<label>Alumno<select data-ad-alumno>${con.map(a=>`<option value="${esc(a.ficha)}">${esc(a.nombre)}</option>`).join('')}</select></label><button type="button" class="ad-boton" data-ad-ver="alumno">${icon('smartphone',{size:16})}<span>Ver como alumno</span></button>`:''}</div>
  <p>Para entrar y probar con cambios, crea una clave. Se muestra una sola vez.</p>
  <div class="ad-demo-acciones"><button type="button" class="ad-boton" data-ad-clave="">${icon('key-round',{size:16})}<span>Clave del profesional</span></button>${con.length?`<button type="button" class="ad-boton" data-ad-clave="alumno">${icon('key-round',{size:16})}<span>Clave del alumno elegido</span></button>`:''}</div><p class="ad-demo-clave" role="status"></p></div>`:'';
 return `${demo}${e?accesoPanel(e):''}${plan}${equipo}<h3>Alumnos <span>${d.alumnos.length}</span></h3>${alumnos}${mails}`;
}
function pintarEntrenadores(){
 const q=buscar.trim().toLowerCase(),lista=entrenadores.filter(e=>!q||[e.nombre,e.email,e.consulta,e.especialidad].join(' ').toLowerCase().includes(q));
 $('#ad-vista').innerHTML=`<div class="nt-hub-herramientas"><label class="nt-hub-buscar"><span class="sr-only">Buscar entrenador</span>${icon('search',{size:16})}<input type="search" data-ad-buscar placeholder="Buscar por nombre, correo o consulta" autocomplete="off" value="${esc(buscar)}"></label></div>
 ${lista.length?`<ul class="ad-lista">${lista.map(filaEntrenador).join('')}</ul>`:`<p class="ad-vacio">${entrenadores.length?'Nadie coincide con esa búsqueda.':'Todavía no hay consultas creadas.'}</p>`}`;
}
const EST={en_revision:['Por revisar','clock',''],aprobado:['Aprobado','circle-check','es-ok'],rechazado:['Con cambios pedidos','circle-alert','es-mal']};
function pintarProfesionales(){
 if(!profesionales){$('#ad-vista').innerHTML='<p class="ad-vacio">Cargando…</p>';return;}
 $('#ad-vista').innerHTML=profesionales.length?`<ul class="ad-prof">${profesionales.map(p=>{const [t,i,c]=EST[p.estado],reg=profesion(p.profesion)?.registro,extra=p.pendiente&&p.estado==='aprobado';return `<li class="ad-panel" data-ad-prof="${esc(p.id)}">${avatar({nombre:p.nombre,foto:p.foto},p.email,64)}<div><div class="ad-prof-cab"><h3>${esc(p.nombre||p.email)}</h3><span class="ad-estado ${extra?'':c}">${icon(extra?'clock':i,{size:14})}${extra?'Aprobado, con un documento nuevo':t}${p.estado==='aprobado'&&!p.visible?' (oculto)':''}</span></div><p class="ad-correo">${esc(profesion(p.profesion)?.nombre)} · ${esc(p.email)}${p.comuna?' · '+esc(p.comuna):''}</p><p><b>${esc(p.titular)}</b></p><p>${esc(p.bio)}</p><p class="ad-correo">${p.especialidades.map(e=>esc(especialidad(e))).join(', ')}</p>
  ${reg?`<p>Registro de la Superintendencia de Salud: <b>${esc(p.registro||'sin número')}</b>. <a href="https://rnpi.superdesalud.gob.cl/" target="_blank" rel="noopener noreferrer">Comprobar en el registro</a></p>`:''}
  <ul class="ad-mini">${p.documentos.map(d=>`<li><b>${esc(d.nombre)}</b><span>${esc(d.institucion)}, ${d.ano} · ${TIPOS_DOCUMENTO[d.tipo]}${d.verificado?' · verificado':''}</span><button type="button" class="ad-boton" data-ad-doc="${esc(d.id)}">${icon('eye',{size:16})}<span>Ver documento</span></button></li>`).join('')}</ul>${p.motivo&&p.estado==='rechazado'?`<p class="ad-correo">Le pediste: ${esc(p.motivo)}</p>`:''}
  ${p.pendiente||p.estado==='aprobado'?`<form data-ad-revision="${esc(p.id)}" novalidate><label>Motivo, si no lo apruebas<input name="motivo" maxlength="400" placeholder="Ej.: la foto del título no se lee"></label><div class="ad-demo-acciones">${p.pendiente?`<button type="submit" value="aprobar" class="ad-boton es-fuerte">${icon('badge-check',{size:16})}<span>Aprobar</span></button>`:''}<button type="submit" value="rechazar" class="ad-boton"><span>${extra?'No aceptar el documento nuevo':p.estado==='aprobado'?'Quitar la aprobación':'Pedir un cambio'}</span></button></div></form>`:''}</div></li>`;}).join('')}</ul>`:`<div class="ad-panel ad-sin-errores">${icon('badge-check',{size:20})}<p><b>Nadie ha enviado su perfil todavía.</b> Cuando un profesional envíe su título, lo revisas aquí antes de publicarlo.</p></div>`;
}
function pintarPlanes(){
 if(!planes){$('#ad-vista').innerHTML='<p class="ad-vacio">Cargando…</p>';return;}
 $('#ad-vista').innerHTML=planes.funciones.map(f=>`<section class="ad-panel ad-funcion"><div><h3>${esc(f.nombre)}</h3><p>${esc(f.detalle)}</p></div><div class="ad-funcion-planes">${planes.planes.map(p=>{const v=f.planes[p.id];return `<form data-ad-funcion="${esc(f.id)}" data-ad-plan="${esc(p.id)}"><label class="ad-marca"><input type="checkbox" name="activa" ${v.activa?'checked':''}>Plan ${esc(p.nombre)}</label><label>Usos al mes por consulta<input type="number" name="limite" min="0" max="100000" step="1" required value="${v.limite}"></label><button type="submit" class="ad-boton">Guardar</button></form>`;}).join('')}</div></section>`).join('')+'<p class="ad-vacio">El plan de cada consulta se cambia en Entrenadores, al abrir su detalle.</p>';
}
function pintarCorreos(){
 const c=correos||{activo:true,correos:[]};
 $('#ad-vista').innerHTML=`<div class="ad-panel ad-correo-estado">
  <div>${c.activo?`<p><b>${icon('circle-check',{size:16})}Envío activo</b> desde hola@nutraining.cl. NuTraining avisa al alumno cuando le escribes o actualizas su plan, sin incluir el contenido.</p>`
   :`<p class="ad-mal"><b>${icon('triangle-alert',{size:16})}El envío de correos está apagado.</b> Falta la clave de Resend en el servidor (RESEND_API_KEY).</p>`}</div>
  <button type="button" class="ad-boton" data-ad-prueba ${c.activo?'':'disabled'}>${icon('send',{size:16})}<span>Enviarme un correo de prueba</span></button></div>
 ${c.correos.length?`<table class="ad-tabla"><caption class="sr-only">Correos enviados</caption><thead><tr><th scope="col">Fecha</th><th scope="col">Para</th><th scope="col">Tipo</th><th scope="col">Consulta</th><th scope="col">Resultado</th></tr></thead><tbody>
  ${c.correos.map(x=>`<tr><td>${esc(fechaHora(x.fecha))}</td><td>${esc(x.para)}</td><td>${esc(TIPOS[x.tipo]||x.tipo||'Otro')}</td><td>${esc(x.consulta)}</td><td>${x.ok?`<span class="ad-estado es-ok">${icon('circle-check',{size:14})}Enviado</span>`:`<span class="ad-estado es-mal" title="${esc(x.error)}">${icon('circle-alert',{size:14})}${esc(x.error||'Falló')}</span>`}</td></tr>`).join('')}</tbody></table>`
  :'<p class="ad-vacio">Aún no se ha enviado ningún correo desde que se activó este registro.</p>'}`;
}
function pintarErrores(){
 const lista=errores||[];
 $('#ad-vista').innerHTML=lista.length?`<ul class="ad-errores">${lista.map(e=>`<li class="${e.resuelto?'es-resuelto':''}">
  <div class="ad-error-cab"><span class="ad-estado ${e.resuelto?'es-ok':'es-mal'}">${icon(e.resuelto?'circle-check':'bug',{size:14})}${e.resuelto?'Resuelto':FUENTES[e.fuente]||e.fuente}</span>
   <b>${esc(e.mensaje)}</b>${e.resuelto?'':`<button type="button" class="ad-boton" data-ad-resolver="${esc(e.id)}">${icon('check',{size:16})}<span>Marcar resuelto</span></button>`}</div>
  <p class="ad-error-meta">${e.veces} ${e.veces===1?'vez':'veces'} · última ${esc(hace(e.ultima))} · primera ${esc(fechaHora(e.primera))}${e.ruta?` · en ${esc(e.ruta)}`:''}</p>
  ${e.detalle||e.agente?`<details><summary>Ver detalle técnico</summary><pre>${esc(e.detalle)}${e.agente?`\n\n${esc(e.agente)}`:''}</pre></details>`:''}</li>`).join('')}</ul>`
  :`<div class="ad-panel ad-sin-errores">${icon('circle-check',{size:20})}<p><b>Sin errores registrados.</b> Cuando algo falle en la página de un profesional o de un alumno, aparecerá aquí con cuántas veces pasó y dónde.</p></div>`;
}
function pintar(){
 for(const b of hub.querySelectorAll('[data-ad-vista]')){const si=b.dataset.adVista===vista;b.setAttribute('aria-selected',String(si));b.tabIndex=si?0:-1;}
 pintarResumen();
 if(vista==='entrenadores')pintarEntrenadores();else if(vista==='profesionales')pintarProfesionales();else if(vista==='planes')pintarPlanes();else if(vista==='correos')pintarCorreos();else pintarErrores();
}
async function cargar(){
 aviso('');
 try{
  resumen=await pedir('/api/admin/resumen');
  if(vista==='entrenadores')entrenadores=(await pedir('/api/admin/entrenadores')).entrenadores;
  if(vista==='planes'||!planes)planes=await pedir('/api/admin/planes');
  if(vista==='profesionales')profesionales=(await pedir('/api/admin/directorio')).profesionales;
  if(vista==='correos')correos=await pedir('/api/admin/correos');
  if(vista==='errores')errores=(await pedir('/api/admin/errores')).errores;
  if(abierto&&vista==='entrenadores')detalle=await pedir('/api/admin/entrenadores/'+abierto).catch(()=>null);
  pintar();
 }catch(e){aviso(e.message,true);}
}

hub.addEventListener('click',async e=>{
 const t=e.target.closest('button');if(!t||t.disabled)return;
 if(t.dataset.adVista||t.dataset.adIr){vista=t.dataset.adVista||t.dataset.adIr;pintar();await cargar();return;}
 if(t.hasAttribute('data-ad-recargar')){await cargar();aviso('Datos actualizados.');return;}
 if(t.dataset.adEntrenador){const id=t.dataset.adEntrenador;if(abierto===id){abierto=null;detalle=null;pintar();return;}
  abierto=id;detalle=null;pintar();try{detalle=await pedir('/api/admin/entrenadores/'+id);}catch(err){aviso(err.message,true);}pintar();hub.querySelector(`[data-ad-entrenador="${CSS.escape(id)}"]`)?.focus();return;}
 if(t.dataset.adDoc){t.disabled=true;try{await verDocumento('/api/admin/directorio/documentos/'+t.dataset.adDoc);}catch(err){aviso(err.message,true);}t.disabled=false;return;}
 const elegido=()=>hub.querySelector('[data-ad-alumno]')?.value||'';
 if(t.dataset.adVer!==undefined){window.open(location.pathname+'?ver='+abierto+(t.dataset.adVer?'/'+elegido():''),'_blank','noopener');return;}
 if(t.dataset.adClave!==undefined){t.disabled=true;const caja=hub.querySelector('.ad-demo-clave');try{const r=await pedir(`/api/admin/demo/${abierto}/clave`,{method:'POST',body:JSON.stringify({paciente:t.dataset.adClave?elegido():''})});caja.innerHTML=`Entra en una ventana privada con <b>${esc(r.email)}</b> y la clave <code>${esc(r.clave)}</code>. Al entrar te pedirá crear la tuya.`;}catch(err){caja.textContent=err.message;}t.disabled=false;return;}
 if(t.hasAttribute('data-ad-prueba')){t.disabled=true;try{const d=await pedir('/api/admin/correos/prueba',{method:'POST'});aviso(`Correo de prueba enviado a ${d.enviado}. Revisa tu bandeja (y la carpeta de spam).`);}catch(err){aviso(err.message,true);}await cargar();return;}
 if(t.dataset.adResolver){t.disabled=true;try{await pedir(`/api/admin/errores/${t.dataset.adResolver}/resuelto`,{method:'POST'});aviso('Marcado como resuelto. Si vuelve a pasar, se reabre solo.');}catch(err){aviso(err.message,true);}await cargar();}
});
hub.addEventListener('submit',async e=>{const f=e.target.closest('[data-ad-revision],[data-ad-acceso]');if(!f)return;e.preventDefault();const b=e.submitter||f.querySelector('button');
 try{if(f.dataset.adAcceso){const v=f.acceso.value,c=entrenadores.find(x=>x.id===f.dataset.adAcceso);if(!confirm(`${f.acceso.selectedOptions[0].textContent.trim()}: ${c.consulta}. ¿Aplicar?`))return;b.disabled=true;await pedir(`/api/admin/entrenadores/${c.id}/acceso`,{method:'POST',body:JSON.stringify(planNT(v)?{acceso:'plan',plan:v}:{acceso:v})});await cargar();aviso('Acceso actualizado.');}
  else{const p=profesionales.find(x=>x.id===f.dataset.adRevision);b.disabled=true;await pedir('/api/admin/directorio/'+p.id,{method:'POST',body:JSON.stringify({accion:b.value,motivo:f.motivo.value,documentos:p.documentos.map(d=>d.id)})});await cargar();aviso(b.value==='aprobar'?`Aprobaste a ${p.nombre}. Le avisamos por correo.`:`Le enviamos el motivo a ${p.nombre}.`);}
 }catch(err){aviso(err.message,true);b.disabled=false;}});
hub.addEventListener('submit',async e=>{const f=e.target.closest('[data-ad-funcion]');if(!f)return;e.preventDefault();try{await pedir('/api/admin/planes',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({plan:f.dataset.adPlan,funcion:f.dataset.adFuncion,activa:f.activa.checked,limite:Number(f.limite.value)})});await cargar();aviso('Cambios guardados.');}catch(err){aviso(err.message,true);}});
hub.addEventListener('change',async e=>{const id=e.target.dataset?.adPlanDe;if(!id)return;const plan=e.target.value;try{await pedir(`/api/admin/entrenadores/${id}/plan`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({plan})});entrenadores.find(x=>x.id===id).plan=plan;aviso('Plan actualizado.');}catch(err){aviso(err.message,true);pintar();}});
hub.addEventListener('input',e=>{if(e.target.matches('[data-ad-buscar]')){buscar=e.target.value;const pos=e.target.selectionStart;pintarEntrenadores();const i=$('[data-ad-buscar]');i.focus();i.setSelectionRange(pos,pos);}});
$('.nt-hub-pestanas').addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const t=[...hub.querySelectorAll('[data-ad-vista]')],i=t.indexOf(document.activeElement);if(i<0)return;const n=t[(i+(e.key==='ArrowRight'?1:t.length-1))%t.length];n.focus();n.click();});

// ---------- sección del menú (al final, separada del trabajo diario) ----------
let boton=null;
function montar(){
 if(hub.isConnected)return;
 document.querySelector('main').append(hub);
 const nav=document.querySelector('.office-rail nav');
 boton=document.createElement('button');boton.type='button';boton.dataset.ntHub='admin';boton.className='nt-nav-admin';boton.innerHTML=`${icon('shield',{size:20})}Administración`;
 nav?.append(boton);
 boton.addEventListener('click',()=>abrirAdmin());
 nav?.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b!==boton)cerrar();},true);
 for(const s of ['#nt-alumnos-abrir','#nt-mensajes-abrir'])document.querySelector(s)?.addEventListener('click',cerrar,true);
 if(nav)new MutationObserver(()=>{if(hub.hidden)return;nav.querySelectorAll('button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
}
function cerrar(){if(hub.hidden)return;hub.hidden=true;if(document.documentElement.dataset.ntHub==='admin')delete document.documentElement.dataset.ntHub;boton?.classList.remove('active');boton?.removeAttribute('aria-current');document.querySelectorAll('.office-rail nav button[data-nt-antes]').forEach(b=>{b.classList.add('active');delete b.dataset.ntAntes;});}
export async function abrirAdmin(){
 montar();
 if(hub.hidden){
  document.querySelectorAll('.office-rail nav button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});
  boton.classList.add('active');boton.setAttribute('aria-current','page');document.documentElement.dataset.ntHub='admin';hub.hidden=false;window.scrollTo({top:0});
  if(innerWidth<=760)boton.scrollIntoView({inline:'center',block:'nearest'});
 }
 await cargar();
}
montar();
