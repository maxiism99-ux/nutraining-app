// Alumnos (versión web, solo el profesional): una sección propia del menú, como centro de accesos.
// Arriba el resumen; a la izquierda la lista con buscador y filtros (correo, cuenta, qué ve hoy, mensajes);
// a la derecha «Nuevo acceso» y las fichas que aún no tienen acceso. Cada alumno se puede editar en su lugar:
// cambiar el correo, darle una contraseña temporal, copiar la invitación o quitar el acceso.
import {icon} from './icons.js';

const ENLACE='https://nutraining.cl/app/?alumno';
// La invitación sin cuenta creada abre directo «Crear mi cuenta» en el acceso de alumnos.
const ENLACE_CREAR=ENLACE+'#crear';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nombreCorto=n=>String(n||'').trim().split(/\s+/)[0]||'';
const iniciales=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(p=>p[0]||'').join('').toUpperCase()||'?';
const fecha=iso=>{try{return new Date(iso).toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'numeric'});}catch{return '';}};
const pedir=async(ruta,opciones={})=>{const r=await fetch(ruta,{...opciones,headers:{'Content-Type':'application/json'}});const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.error||'No se pudo completar.'),{datos:d});return d;};
const invitacion=a=>`Hola ${nombreCorto(a.nombre)}. Ya puedes ver tu plan de entrenamiento y alimentación en NuTraining.\n\n1. Entra a ${ENLACE_CREAR}\n2. Crea tu cuenta con este correo: ${a.email}\n3. Listo: entras directo y ves tu plan.\n\nTus sesiones aparecen día por día, con el video de cada ejercicio, junto a tu pauta de alimentación.`;
const mensajeClave=(nombre,email,clave)=>`Hola ${nombreCorto(nombre)}. Ya tienes tu cuenta en NuTraining para ver tu entrenamiento y tu alimentación.\n\nEntra a: ${ENLACE}\nCorreo: ${email}\nContraseña temporal: ${clave}\n\nAl entrar te pedirá crear una contraseña propia.`;

const hub=document.createElement('section');hub.id='nt-alumnos';hub.className='nt-alumnos nt-hub';hub.hidden=true;hub.setAttribute('aria-labelledby','nt-alumnos-titulo');
hub.innerHTML=`<div class="nt-hub-cab"><div><span class="nt-alumnos-ceja">Espacio de trabajo</span><h1 id="nt-alumnos-titulo">Alumnos</h1>
 <p class="nt-alumnos-sub">Accesos, correos y lo que cada alumno ve hoy en su celular. Solo ven lo <b>publicado</b> y su pauta <b>vigente</b>.</p></div>
 <button type="button" class="primary nt-hub-nuevo" data-nuevo>${icon('plus',{size:16})}<span>Nuevo acceso</span></button></div>
<div class="nt-hub-pestanas" role="tablist" aria-label="Apartados de alumnos">
 <button type="button" role="tab" id="nt-tab-accesos" aria-controls="nt-vista-accesos" aria-selected="true" data-vista="accesos">${icon('users',{size:16})}Accesos</button>
 <button type="button" role="tab" id="nt-tab-pagos" aria-controls="nt-vista-pagos" aria-selected="false" tabindex="-1" data-vista="pagos">${icon('wallet',{size:16})}Pagos y cobros</button>
</div>
<div id="nt-vista-pagos" class="nt-hub-vista" role="tabpanel" aria-labelledby="nt-tab-pagos" hidden></div>
<div id="nt-vista-accesos" class="nt-hub-vista" role="tabpanel" aria-labelledby="nt-tab-accesos">
<div class="nt-hub-resumen" aria-live="polite"></div>
<div class="nt-hub-cuerpo">
 <div class="nt-hub-principal">
  <div class="nt-hub-herramientas">
   <label class="nt-hub-buscar"><span class="sr-only">Buscar alumno</span>${icon('search',{size:16})}<input type="search" placeholder="Buscar por nombre o correo" autocomplete="off"></label>
   <div class="nt-hub-filtros" role="group" aria-label="Filtrar alumnos"></div>
  </div>
  <p class="nt-alumnos-aviso" role="status" aria-live="polite"></p>
  <div class="nt-alumnos-clave" hidden></div>
  <div class="nt-alumnos-lista"></div>
 </div>
 <aside class="nt-hub-lado">
  <section class="nt-hub-panel" aria-labelledby="nt-hub-nuevo-titulo"><h2 id="nt-hub-nuevo-titulo">Nuevo acceso</h2>
   <form class="nt-alumnos-form" novalidate>
    <div class="nt-alumnos-campo"><label for="nt-alumno-ficha">Ficha del alumno</label><select id="nt-alumno-ficha" required></select></div>
    <div class="nt-alumnos-campo"><label for="nt-alumno-correo">Correo del alumno</label><input id="nt-alumno-correo" type="email" autocomplete="off" placeholder="alumno@correo.cl" required></div>
    <label class="nt-alumnos-crear"><input id="nt-alumno-crear" type="checkbox"><span><b>Crearle la cuenta yo</b> con una contraseña temporal que le envío. Si no, el alumno crea su cuenta con ese correo y entra directo.</span></label>
    <button class="primary" type="submit">${icon('plus',{size:16})}<span>Dar acceso</span></button>
   </form></section>
  <section class="nt-hub-panel nt-hub-sin" aria-labelledby="nt-hub-sin-titulo"><h2 id="nt-hub-sin-titulo">Fichas sin acceso</h2><div class="nt-hub-sin-lista"></div></section>
 </aside>
</div></div>`;
const $=s=>hub.querySelector(s);
const aviso=(t,error=false)=>{const p=$('.nt-alumnos-aviso');p.textContent=t;p.classList.toggle('es-error',error);};
let pagosMod=null,cobros=new Map(),vista='accesos';
let alumnos=[],fichas=[],correos=new Map(),porAlumno=new Map(),filtro='todos',busqueda='',editando=null;
const botonCrear=()=>{$('.nt-alumnos-form button[type=submit] span').textContent=$('#nt-alumno-crear').checked?'Crear cuenta y acceso':'Dar acceso';};
const avisarCambio=()=>document.dispatchEvent(new CustomEvent('nt-alumnos-cambio'));

// La contraseña temporal se muestra una sola vez (no se guarda en ningún lado).
function mostrarClave({nombre,email,clave,cuentaNueva}){
 const caja=$('.nt-alumnos-clave');caja.hidden=false;
 caja.innerHTML=`<div><h3>${cuentaNueva?'Cuenta creada':'Nueva contraseña temporal'} para ${esc(nombre)}</h3>
 <dl><dt>Entra en</dt><dd>nutraining.cl/app</dd><dt>Correo</dt><dd>${esc(email)}</dd><dt>Contraseña temporal</dt><dd><code>${esc(clave)}</code></dd></dl>
 <p>Envíasela ahora: por seguridad no se vuelve a mostrar. Al entrar le pediremos crear una propia.</p></div>
 <div class="nt-alumnos-clave-acciones"><button type="button" class="primary" data-copiar-clave>${icon('copy',{size:16})}Copiar mensaje</button><button type="button" class="quiet" data-ocultar-clave>Listo</button></div>`;
 caja.dataset.mensaje=mensajeClave(nombre,email,clave);
 caja.scrollIntoView({block:'nearest',behavior:'smooth'});caja.querySelector('[data-copiar-clave]').focus();
}

// Qué ve hoy y qué falta, por área, con un botón para ir a resolverlo.
function estadoAreas(a){
 const ve=a.ve||{},falta=a.falta||{},areas=a.areas||{entrenamiento:true,nutricion:true},filas=[];
 if(areas.entrenamiento){const s=ve.sesiones||0,b=falta.borradores||0;
  filas.push(`<li class="${s?'es-listo':'es-falta'}">${icon(s?'circle-check':'clock',{size:16})}<span><b>Entrenamiento:</b> ${s?(s===1?'ve 1 sesión':'ve '+s+' sesiones'):'aún no ve sesiones'}${b?` · ${b===1?'1 en borrador':b+' en borrador'}`:''}</span>${b||!s?`<button type="button" class="nt-alumnos-ir" data-ir="entrenamiento" data-paciente="${esc(a.patientId)}">${b?'Publicar':'Planificar'}</button>`:''}</li>`);}
 if(areas.nutricion)filas.push(ve.pauta?`<li class="es-listo">${icon('circle-check',{size:16})}<span><b>Alimentación:</b> ve su pauta vigente</span></li>`
  :`<li class="es-falta">${icon('clock',{size:16})}<span><b>Alimentación:</b> ${falta.pautaBorrador?'su pauta está en borrador':'aún no tiene pauta'}</span><button type="button" class="nt-alumnos-ir" data-ir="nutricion" data-paciente="${esc(a.patientId)}">${falta.pautaBorrador?'Publicar pauta':'Crear pauta'}</button></li>`);
 return `<ul class="nt-alumnos-areas">${filas.join('')}</ul>`;
}
const pendiente=a=>!!(a.falta?.borradores||a.falta?.pautaBorrador);
const FILTROS=[['todos','Todos',()=>true],['activos','Cuenta activa',a=>a.activo],['por-activar','Por activar',a=>!a.activo],['por-publicar','Por publicar',pendiente],['mensajes','Con mensajes',a=>(porAlumno.get(a.patientId)?.noLeidos||0)>0]];

function pintarResumen(){
 const activos=alumnos.filter(a=>a.activo).length,pub=alumnos.filter(pendiente).length,msj=[...porAlumno.values()].reduce((n,x)=>n+x.noLeidos,0);
 const dato=(n,t,f,icono)=>`<button type="button" class="nt-hub-dato${filtro===f?' es-activo':''}" data-filtro="${f}" aria-pressed="${filtro===f}"><span class="nt-hub-dato-icono" aria-hidden="true">${icon(icono,{size:18})}</span><strong>${n}</strong><span>${t}</span></button>`;
 $('.nt-hub-resumen').innerHTML=dato(alumnos.length,'con acceso','todos','users')+dato(activos,'cuenta activa','activos','circle-check')+dato(alumnos.length-activos,'por activar','por-activar','clock')+dato(pub,'por publicar','por-publicar','send')+dato(msj,'mensajes sin leer','mensajes','message-circle');
 $('.nt-hub-filtros').innerHTML=FILTROS.map(([id,t])=>`<button type="button" class="nt-hub-chip" data-filtro="${id}" aria-pressed="${filtro===id}">${t}</button>`).join('');
}

function tarjeta(a){
 const m=porAlumno.get(a.patientId),ed=editando===a.id;
 return `<li class="nt-alumnos-tarjeta nt-hub-alumno${a.activo?'':' es-pendiente'}" data-id="${esc(a.id)}">
  <div class="nt-hub-alumno-cab"><span class="nt-mensaje-avatar" aria-hidden="true">${esc(iniciales(a.nombre))}</span>
   <div class="nt-alumnos-quien"><strong>${esc(a.nombre)}</strong>
    ${ed?`<form class="nt-hub-correo" data-correo-form="${esc(a.id)}" novalidate><label class="sr-only" for="nt-correo-${esc(a.id)}">Nuevo correo de ${esc(a.nombre)}</label><input id="nt-correo-${esc(a.id)}" type="email" value="${esc(a.email)}" autocomplete="off" required><button type="submit" class="primary">Guardar</button><button type="button" class="quiet" data-cancelar-correo>Cancelar</button></form>`
     :`<span class="nt-hub-email">${icon('mail',{size:14})}<span>${esc(a.email)}</span><button type="button" class="nt-hub-editar" data-editar="${esc(a.id)}" aria-label="Cambiar el correo de ${esc(a.nombre)}">Cambiar</button></span>`}
    ${a.activo?`<span class="nt-alumnos-estado es-activo">${icon('circle-check',{size:16})}Cuenta activa${a.desde?` · desde ${esc(fecha(a.desde))}`:''}</span>`:`<span class="nt-alumnos-estado">${icon('clock',{size:16})}Falta que cree su cuenta</span>`}
   </div>
   ${m?.total?`<button type="button" class="nt-hub-msj${m.noLeidos?' es-nuevo':''}" data-mensajes aria-label="Mensajes de ${esc(a.nombre)}: ${m.noLeidos} sin leer">${icon('message-circle',{size:16})}${m.noLeidos?m.noLeidos+' nuevo'+(m.noLeidos===1?'':'s'):m.total}</button>`:''}
  </div>
  ${estadoAreas(a)}
  ${(()=>{const c=cobros.get(a.patientId);return c?`<button type="button" class="nt-hub-cobro es-${c.estado}" data-ver-pagos="${esc(a.patientId)}">${icon(c.estado==='vencido'?'clock':'calendar-days',{size:14})}${c.estado==='vencido'?'Pago vencido':'Próximo pago'}: ${esc(new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(c.monto))} · ${esc(fecha(c.vence))}</button>`:'';})()}
  <div class="nt-alumnos-acciones">${a.activo?`<button type="button" class="quiet" data-escribir-a="${esc(a.patientId)}">${icon('message-circle',{size:16})}Escribirle</button>`:''}${a.activo?`<button type="button" class="quiet" data-avisar="${esc(a.id)}">${icon('mail',{size:16})}Avisarle por correo</button>`:`<button type="button" class="quiet" data-copiar="${esc(a.id)}">${icon('copy',{size:16})}Copiar invitación</button>`}<button type="button" class="quiet" data-clave="${esc(a.id)}">${icon('key-round',{size:16})}<span>${a.activo?'Nueva contraseña temporal':'Crearle la cuenta'}</span></button><button type="button" class="nt-alumnos-quitar" data-quitar="${esc(a.id)}">Quitar acceso</button></div></li>`;
}

function pintarLista(){
 pintarResumen();
 const caja=$('.nt-alumnos-lista'),f=FILTROS.find(x=>x[0]===filtro)?.[2]||(()=>true),q=busqueda.toLowerCase();
 const lista=alumnos.filter(f).filter(a=>!q||a.nombre.toLowerCase().includes(q)||a.email.toLowerCase().includes(q))
  .sort((x,y)=>((porAlumno.get(y.patientId)?.noLeidos||0)-(porAlumno.get(x.patientId)?.noLeidos||0))||(Number(pendiente(y))-Number(pendiente(x)))||x.nombre.localeCompare(y.nombre,'es'));
 caja.innerHTML=!alumnos.length?`<div class="nt-mensajes-vacio">${icon('users',{size:20})}<p><b>Aún no das acceso a ningún alumno.</b><br>Elige una ficha y su correo en «Nuevo acceso».</p></div>`
  :lista.length?`<ul class="nt-alumnos-tarjetas">${lista.map(tarjeta).join('')}</ul>`
  :`<p class="nt-alumnos-vacio">Ningún alumno coincide con ${q?'tu búsqueda':'este filtro'}.</p>`;
}

function pintarSinAcceso(){
 const con=new Set(alumnos.map(a=>a.patientId)),sin=fichas.filter(p=>!con.has(p.id));
 $('.nt-hub-sin-lista').innerHTML=sin.length?`<ul>${sin.slice(0,8).map(p=>`<li><span class="nt-mensaje-avatar" aria-hidden="true">${esc(iniciales(p.name))}</span><span>${esc(p.name)}${correos.get(p.id)?`<small>${esc(correos.get(p.id))}</small>`:''}</span><button type="button" class="nt-alumnos-ir" data-dar="${esc(p.id)}">Dar acceso</button></li>`).join('')}</ul>${sin.length>8?`<p class="nt-alumnos-vacio">Y ${sin.length-8} más en el selector de arriba.</p>`:''}`
  :'<p class="nt-alumnos-vacio">Todas tus fichas tienen acceso.</p>';
 const sel=$('#nt-alumno-ficha'),actual=sel.value;
 sel.innerHTML='<option value="">Elige una ficha</option>'+fichas.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}${con.has(p.id)?' (ya tiene acceso)':''}</option>`).join('');sel.value=actual;
}

async function cargar(){
 try{
  const [a,{patients},entreno,msj]=await Promise.all([pedir('/api/alumnos'),pedir('/api/anthro/patients'),pedir('/api/anthro/training').catch(()=>null),pedir('/api/mensajes').catch(()=>({mensajes:[]}))]);
  alumnos=a.alumnos;fichas=patients||[];
  // Correo guardado en su perfil de entrenamiento: se completa solo al elegir la ficha.
  correos=new Map((entreno?.data?.profiles||[]).filter(p=>p.email).map(p=>[p.id,p.email]));
  pagosMod??=await import('./pagos-ui.js');const pg=await pagosMod.cargarPagos();
  cobros=new Map();for(const x of pg){if(x.pagado)continue;const e=pagosMod.estadoDe(x),c=cobros.get(x.patientId);if(!c||(e==='vencido'&&c.estado!=='vencido')||(e===c.estado&&x.vence<c.vence))cobros.set(x.patientId,{estado:e,vence:x.vence,monto:x.monto});}
  porAlumno=new Map();for(const m of msj.mensajes||[]){const x=porAlumno.get(m.patientId)||{total:0,noLeidos:0};x.total++;if(!m.leido)x.noLeidos++;porAlumno.set(m.patientId,x);}
 }catch(e){aviso(e.message,true);}
 pintarLista();pintarSinAcceso();
 if(vista==='pagos'&&pagosMod)await pagosMod.pintarPagos($('#nt-vista-pagos'),fichas);
}

// La sección vive dentro de <main>: al abrirla se ocultan las demás vistas; al tocar otra sección se cierra.
let boton=null;
function montar(){
 if(hub.isConnected)return;
 const main=document.querySelector('main');main.append(hub);
 const nav=document.querySelector('.office-rail nav'),personas=nav?.querySelector('[data-nt-page="people"]');
 boton=document.createElement('button');boton.type='button';boton.dataset.ntHub='alumnos';boton.innerHTML=`${icon('graduation-cap',{size:20})}Alumnos`;
 if(personas)personas.after(boton);else nav?.prepend(boton);
 boton.addEventListener('click',()=>abrirAlumnos());
 nav?.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b!==boton)cerrar();},true);
 // Si otra sección se vuelve a pintar mientras Alumnos está abierta, solo Alumnos queda marcada.
 if(nav)new MutationObserver(()=>{if(hub.hidden)return;nav.querySelectorAll('button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
}
function cerrar(){if(hub.hidden)return;hub.hidden=true;delete document.documentElement.dataset.ntHub;boton?.classList.remove('active');boton?.removeAttribute('aria-current');document.querySelectorAll('.office-rail nav button[data-nt-antes]').forEach(b=>{b.classList.add('active');delete b.dataset.ntAntes;});}
export async function abrirAlumnos(){
 montar();
 if(hub.hidden){
  const mostrar=()=>{document.querySelectorAll('.office-rail nav button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});
   boton.classList.add('active');boton.setAttribute('aria-current','page');document.documentElement.dataset.ntHub='alumnos';hub.hidden=false;window.scrollTo({top:0});};
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.startViewTransition(mostrar);else mostrar();
  // En el celular el menú es una franja: se centra la sección elegida.
  boton.scrollIntoView({inline:'center',block:'nearest'});
 }
 aviso('');await cargar();
}
// Las demás secciones (Inicio, Personas…) se reconstruyen solas: se marca la que estaba activa para devolverla.
document.addEventListener('nt-abrir-alumnos',()=>abrirAlumnos());

$('#nt-alumno-crear').addEventListener('change',botonCrear);
$('#nt-alumno-ficha').addEventListener('change',e=>{const c=correos.get(e.target.value),campo=$('#nt-alumno-correo');if(c&&!campo.value.trim())campo.value=c;});
$('.nt-hub-buscar input').addEventListener('input',e=>{busqueda=e.target.value.trim();pintarLista();});
$('.nt-alumnos-form').addEventListener('submit',async e=>{
 e.preventDefault();
 const patientId=$('#nt-alumno-ficha').value,email=$('#nt-alumno-correo').value.trim(),crearCuenta=$('#nt-alumno-crear').checked,b=e.currentTarget.querySelector('button[type=submit]');
 if(!patientId){aviso('Elige la ficha del alumno.',true);$('#nt-alumno-ficha').focus();return;}
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){aviso('Escribe un correo válido.',true);$('#nt-alumno-correo').focus();return;}
 b.disabled=true;aviso(crearCuenta?'Creando la cuenta…':'');
 try{const d=await pedir('/api/alumnos',{method:'POST',body:JSON.stringify({patientId,email,crearCuenta})});
  $('#nt-alumno-correo').value='';$('#nt-alumno-ficha').value='';filtro='todos';await cargar();avisarCambio();
  const a=alumnos.find(x=>x.id===d.alumno.id);
  if(d.clave){aviso('');mostrarClave({nombre:a?.nombre||'',email:d.email,clave:d.clave,cuentaNueva:d.cuentaNueva});}
  else if(d.cuentaExistente)aviso((a?.nombre||'Tu alumno')+' ya tenía cuenta en NuTraining: entra con su contraseña de siempre y ya ve tu plan.');
  else aviso(a?.activo?'Listo: ya puede ver su plan.':'Acceso creado. Copia la invitación y envíasela a tu alumno.');
 }catch(err){if(err.datos?.alumno)await cargar();aviso(err.message,true);}finally{b.disabled=false;}
});
// Cambiar el correo: se reemplaza el acceso de esa ficha por el correo nuevo (el anterior deja de ver el plan).
hub.addEventListener('submit',async e=>{
 const f=e.target.closest('[data-correo-form]');if(!f)return;e.preventDefault();
 const a=alumnos.find(x=>x.id===f.dataset.correoForm),email=f.querySelector('input').value.trim().toLowerCase();if(!a)return;
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){aviso('Escribe un correo válido.',true);f.querySelector('input').focus();return;}
 if(email===a.email){editando=null;pintarLista();return;}
 f.querySelector('button[type=submit]').disabled=true;
 try{await pedir('/api/alumnos',{method:'POST',body:JSON.stringify({patientId:a.patientId,email})});editando=null;await cargar();avisarCambio();aviso(`Correo de ${a.nombre} cambiado. Ahora entra con ${email}; el correo anterior ya no ve su plan.`);}
 catch(err){aviso(err.message,true);f.querySelector('button[type=submit]').disabled=false;}
});

// Ir a resolver lo que falta: abre la sección con la persona ya elegida.
async function ir(area,patientId){
 const seccion=area==='entrenamiento'?'Planificación':'Evaluación y plan',b=[...document.querySelectorAll('.office-rail nav button')].find(x=>x.textContent.trim()===seccion);
 b?.click();
 const selector=area==='entrenamiento'?`[data-nt="pick-person"][data-id="${CSS.escape(patientId)}"]`:`[data-pick-patient="${CSS.escape(patientId)}"]`;
 for(let i=0;i<30;i++){const p=document.querySelector(selector);if(p){if(p.getAttribute('aria-pressed')!=='true')p.click();return;}await new Promise(r=>setTimeout(r,100));}
}

async function mostrarVista(v){
 vista=v;for(const b of hub.querySelectorAll('[data-vista]')){const si=b.dataset.vista===v;b.setAttribute('aria-selected',String(si));b.tabIndex=si?0:-1;}
 const cambiar=()=>{$('#nt-vista-accesos').hidden=v!=='accesos';$('#nt-vista-pagos').hidden=v!=='pagos';
  $('.nt-hub-nuevo span').textContent=v==='pagos'?'Nuevo cobro':'Nuevo acceso';};
 if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.startViewTransition(cambiar);else cambiar();
 if(v==='pagos'){pagosMod??=await import('./pagos-ui.js');await pagosMod.pintarPagos($('#nt-vista-pagos'),fichas,()=>cargar());}
}
hub.querySelector('.nt-hub-pestanas').addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const t=[...hub.querySelectorAll('[data-vista]')],i=t.indexOf(document.activeElement);if(i<0)return;const n=t[(i+(e.key==='ArrowRight'?1:t.length-1))%t.length];n.focus();n.click();});
hub.addEventListener('click',async e=>{
 const t=e.target.closest('button');if(!t)return;
 if(t.dataset.vista){await mostrarVista(t.dataset.vista);return;}
 if(t.dataset.verPagos){await mostrarVista('pagos');const s=hub.querySelector('[data-alumno-pago]');if(s){s.value=t.dataset.verPagos;s.dispatchEvent(new Event('change',{bubbles:true}));}return;}
 if(t.dataset.filtro){filtro=t.dataset.filtro;pintarLista();return;}
 if(t.matches('[data-nuevo]')&&vista==='pagos'){const f=hub.querySelector('#nt-pago-ficha');f?.closest('section')?.scrollIntoView({behavior:'smooth',block:'start'});f?.focus();return;}
 if(t.matches('[data-nuevo]')){$('#nt-vista-accesos .nt-hub-lado').scrollIntoView({behavior:'smooth',block:'start'});$('#nt-alumno-ficha').focus();return;}
 if(t.matches('[data-dar]')){const sel=$('#nt-alumno-ficha');sel.value=t.dataset.dar;sel.dispatchEvent(new Event('change'));$('#nt-alumno-correo').focus();return;}
 if(t.matches('[data-mensajes]')){document.getElementById('nt-mensajes-abrir')?.click();return;}
 if(t.matches('[data-editar]')){editando=t.dataset.editar;pintarLista();const i=hub.querySelector(`#nt-correo-${CSS.escape(editando)}`);i?.focus();i?.select();return;}
 if(t.matches('[data-cancelar-correo]')){editando=null;pintarLista();return;}
 if(t.matches('[data-ir]')){await ir(t.dataset.ir,t.dataset.paciente);return;}
 if(t.matches('[data-ocultar-clave]')){const c=$('.nt-alumnos-clave');c.hidden=true;c.innerHTML='';delete c.dataset.mensaje;return;}
 if(t.matches('[data-copiar-clave]')){try{await navigator.clipboard.writeText($('.nt-alumnos-clave').dataset.mensaje);aviso('Mensaje copiado. Pégalo en WhatsApp o en un correo.');}catch{aviso('No se pudo copiar: selecciona el texto y cópialo a mano.',true);}return;}
 const a=alumnos.find(x=>x.id===(t.dataset.copiar||t.dataset.clave||t.dataset.quitar||t.dataset.avisar));if(!a)return;
 if(t.dataset.avisar){t.disabled=true;try{await pedir('/api/alumnos/'+a.id+'/avisar',{method:'POST'});aviso('Listo: le enviamos un correo a '+a.nombre+' para que revise su plan.');}catch(err){aviso(err.message,true);}finally{t.disabled=false;}return;}
 if(t.dataset.copiar){try{await navigator.clipboard.writeText(invitacion(a));aviso('Invitación copiada. Pégala en WhatsApp o en un correo para '+a.nombre+'.');}catch{aviso('No se pudo copiar. Envíale este enlace: '+ENLACE_CREAR+' y que cree su cuenta con '+a.email+'.');}return;}
 if(t.dataset.clave){
  if(a.activo&&t.dataset.confirmar!=='1'){t.dataset.confirmar='1';t.querySelector('span').textContent='Confirmar: nueva contraseña';aviso('Pulsa de nuevo: la contraseña actual de '+a.nombre+' dejará de servir.');return;}
  t.disabled=true;
  try{const d=await pedir('/api/alumnos/'+a.id+'/clave',{method:'POST'});aviso('');await cargar();avisarCambio();mostrarClave({nombre:a.nombre,email:d.email,clave:d.clave,cuentaNueva:d.cuentaNueva});}
  catch(err){aviso(err.message,true);t.disabled=false;}
  return;}
 if(t.dataset.quitar){
  if(t.dataset.confirmar!=='1'){t.dataset.confirmar='1';t.textContent='Confirmar: quitar';aviso('Pulsa de nuevo para quitarle el acceso a '+a.nombre+'. Dejará de ver su plan.');return;}
  t.disabled=true;try{await pedir('/api/alumnos/'+a.id,{method:'DELETE'});aviso('Acceso quitado. '+a.nombre+' ya no ve su plan.');await cargar();avisarCambio();}catch(err){aviso(err.message,true);t.disabled=false;}}
});
montar();
