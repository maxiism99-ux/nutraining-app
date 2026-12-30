// Alumnos (versión web, solo el profesional): una sección propia del menú, como centro de accesos.
// Arriba el resumen; a la izquierda la lista con buscador y filtros (correo, cuenta, qué ve hoy, mensajes);
// las fichas que aún no tienen cuenta. «Dar acceso» abre un solo formulario en dos pasos. Quien crea su cuenta solo pide unirse
// con el código de la consulta (backend/asociar.js) y aquí se acepta o se rechaza. Cada alumno se puede editar en su lugar:
// cambiar el correo, darle una contraseña temporal, copiar la invitación o quitar el acceso.
import {icon} from './icons.js';

const ENLACE='https://nutraining.cl/app/?alumno';
// Antes de la invitación por correo, el alumno puede crear su cuenta él mismo; después ya existe y entra con un enlace.
const ENLACE_CREAR=ENLACE+'#crear';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nombreCorto=n=>String(n||'').trim().split(/\s+/)[0]||'';
const iniciales=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(p=>p[0]||'').join('').toUpperCase()||'?';
const fecha=iso=>{try{return new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso)?iso+'T12:00:00':iso).toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'numeric'});}catch{return '';}};
const pedir=async(ruta,opciones={})=>{const r=await fetch(ruta,{...opciones,headers:{'Content-Type':'application/json'}});const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.error||'No se pudo completar.'),{datos:d});return d;};
const invitacion=a=>`Hola ${nombreCorto(a.nombre)}. Ya puedes ver tu plan de entrenamiento y alimentación en NuTraining.\n\n${a.invitado?`1. Entra a ${ENLACE}\n2. Toca «Recibir un enlace por correo» y escribe ${a.email}\n3. Abre el correo que te llega y toca «Entrar a mi plan».`:`1. Entra a ${ENLACE_CREAR}\n2. Crea tu cuenta con este correo: ${a.email}\n3. Listo: entras directo y ves tu plan.`}\n\nTus sesiones aparecen día por día, con el video de cada ejercicio, junto a tu pauta de alimentación.`;
const mensajeClave=(nombre,email,clave)=>`Hola ${nombreCorto(nombre)}. Ya tienes tu cuenta en NuTraining para ver tu entrenamiento y tu alimentación.\n\nEntra a: ${ENLACE}\nCorreo: ${email}\nContraseña temporal: ${clave}\n\nAl entrar te pedirá crear una contraseña propia.`;

const hub=document.createElement('section');hub.id='nt-alumnos';hub.className='nt-alumnos nt-hub';hub.hidden=true;hub.setAttribute('aria-labelledby','nt-alumnos-titulo');
hub.innerHTML=`<div class="nt-hub-cab"><div><h1 id="nt-alumnos-titulo">Accesos a la app</h1>
 <p class="nt-alumnos-sub">Quién entra a la app y qué ve hoy. Solo ven lo publicado y su pauta vigente.</p></div>
 <div class="nt-hub-cab-acc"><button type="button" class="nt-hub-nuevo" data-app-alumnos>${icon('smartphone',{size:16})}<span>Avisos y marca</span></button><button type="button" class="primary nt-hub-nuevo" data-nuevo>${icon('user-plus',{size:16})}<span>Dar acceso</span></button></div></div>
<div id="nt-vista-accesos" class="nt-hub-vista">
<div class="nt-solicitudes" aria-live="polite"></div>
<section class="nt-hub-panel nt-codigo" aria-labelledby="nt-codigo-titulo"></section>
<div class="nt-hub-resumen" aria-live="polite"></div>
<div class="nt-hub-cuerpo">
 <div class="nt-hub-principal">
  <div class="nt-hub-herramientas">
   <label class="nt-hub-buscar"><span class="sr-only">Buscar cliente</span>${icon('search',{size:16})}<input type="search" placeholder="Buscar por nombre o correo" autocomplete="off"></label>
   <div class="nt-hub-filtros" role="group" aria-label="Filtrar clientes"></div>
  </div>
  <p class="nt-alumnos-aviso" role="status" aria-live="polite"></p>
  <div class="nt-alumnos-clave" hidden></div>
  <div class="nt-alumnos-lista"></div>
 </div>
 <aside class="nt-hub-lado">
  <section class="nt-hub-panel nt-hub-sin" aria-labelledby="nt-hub-sin-titulo"><h2 id="nt-hub-sin-titulo">Clientes sin cuenta en la app</h2><div class="nt-hub-sin-lista"></div></section>
 </aside>
</div></div>
  <dialog class="nt-acceso-dialogo" aria-labelledby="nt-hub-nuevo-titulo"><div class="nt-acceso-cab"><h2 id="nt-hub-nuevo-titulo">Dar acceso</h2><button type="button" class="nt-acceso-cerrar" data-cerrar-acceso aria-label="Cerrar">${icon('x',{size:16})}</button></div>
   <form class="nt-alumnos-form" novalidate>
    <fieldset class="nt-paso"><legend><span aria-hidden="true">1</span>Quién es</legend>
     <div class="nt-alumnos-campo"><label for="nt-alumno-ficha">Ficha</label><select id="nt-alumno-ficha"></select></div>
     <div class="nt-alumnos-campo" data-nombre><label for="nt-alumno-nombre">Nombre y apellido</label><input id="nt-alumno-nombre" autocomplete="off" maxlength="100"></div>
     <div class="nt-alumnos-campo"><label for="nt-alumno-correo">Correo con el que va a entrar</label><input id="nt-alumno-correo" type="email" autocomplete="off" placeholder="cliente@correo.cl" required></div></fieldset>
    <fieldset class="nt-paso"><legend><span aria-hidden="true">2</span>Cómo recibe su acceso</legend><div class="nt-vias">
     <label><input type="radio" name="nt-via" value="correo" checked>${icon('mail',{size:20})}<span><b>Le enviamos un correo</b><small>Toca un botón y entra, sin contraseña.</small></span></label>
     <label><input type="radio" name="nt-via" value="mensaje">${icon('message-circle',{size:20})}<span><b>Le escribo yo</b><small>Te damos el mensaje listo para WhatsApp.</small></span></label>
     <label><input type="radio" name="nt-via" value="clave">${icon('key-round',{size:20})}<span><b>Le creo la cuenta</b><small>Con una contraseña temporal que cambia al entrar.</small></span></label></div></fieldset>
    <button class="primary" type="submit">${icon('user-plus',{size:16})}<span>Dar acceso</span></button>
   <p class="nt-acceso-error" role="alert"></p></form></dialog>
  <dialog class="nt-acceso-dialogo nt-aceptar" aria-labelledby="nt-aceptar-titulo"><div class="nt-acceso-cab"><h2 id="nt-aceptar-titulo"></h2><button type="button" class="nt-acceso-cerrar" data-cerrar-acceso aria-label="Cerrar">${icon('x',{size:16})}</button></div>
   <form class="nt-aceptar-form" novalidate><p class="nt-acceso-intro">Elige qué ficha va a ver en su app.</p><div class="nt-alumnos-campo"><label for="nt-aceptar-ficha">Ficha</label><select id="nt-aceptar-ficha"></select></div><p class="nt-aceptar-nota"></p>
    <button class="primary" type="submit">${icon('user-check',{size:16})}<span>Aceptar y unir</span></button><p class="nt-acceso-error" role="alert"></p></form></dialog>`;
const $=s=>hub.querySelector(s);
const aviso=(t,error=false)=>{const p=$('.nt-alumnos-aviso');p.textContent=t;p.classList.toggle('es-error',error);};
let pagosMod=null,cobros=new Map();
let alumnos=[],fichas=[],correos=new Map(),porAlumno=new Map(),filtro='todos',busqueda='',editando=null;
const verNombre=()=>{$('[data-nombre]').hidden=!!$('#nt-alumno-ficha').value;};
// Un solo formulario de acceso, en un diálogo: lo abren «Nuevo acceso» y «Dar acceso» de cada ficha.
function abrirAcceso(ficha=''){const d=$('.nt-acceso-dialogo'),sel=$('#nt-alumno-ficha');$('.nt-acceso-error').textContent='';$('.nt-alumnos-form').reset();sel.value=ficha;sel.dispatchEvent(new Event('change'));if(!d.open)d.showModal();$(ficha?'#nt-alumno-correo':'#nt-alumno-nombre').focus();}
const errorAcceso=t=>{$('.nt-acceso-error').textContent=t;};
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

// Mensaje listo para enviar: se copia o se abre en WhatsApp con el texto puesto.
function mostrarMensaje(a){
 const caja=$('.nt-alumnos-clave'),texto=invitacion(a);caja.hidden=false;caja.dataset.mensaje=texto;
 caja.innerHTML=`<div><h3>Envíale este mensaje a ${esc(nombreCorto(a.nombre))}</h3><p class="nt-mensaje-listo">${esc(texto)}</p></div>
 <div class="nt-alumnos-clave-acciones"><a class="nt-boton-enlace primary" href="https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">${icon('message-circle',{size:16})}Abrir WhatsApp</a><button type="button" class="quiet" data-copiar-clave>${icon('copy',{size:16})}Copiar mensaje</button><button type="button" class="quiet" data-ocultar-clave>Listo</button></div>`;
 caja.scrollIntoView({block:'nearest',behavior:'smooth'});
}

// Código de la consulta y solicitudes de quienes crearon su cuenta solos.
let codigo='',solicitudes=[],aceptando=null;
const enlaceCodigo=()=>ENLACE+'&codigo='+codigo,mensajeCodigo=()=>`Hola. Crea tu cuenta en NuTraining para ver tu plan:\n\n1. Abre ${enlaceCodigo()}\n2. Crea tu cuenta con tu correo\n3. Envíame la solicitud y te acepto\n\nMi código es ${codigo}.`;
function pintarCodigo(){
 $('.nt-codigo').innerHTML=codigo?`<div class="nt-codigo-dato"><h2 id="nt-codigo-titulo">Tu código para clientes</h2><p class="nt-codigo-valor" aria-label="${codigo.split('').join(' ')}"><span>${codigo.slice(0,3)}</span><span>${codigo.slice(3)}</span></p>
  <div class="nt-codigo-acc"><button type="button" class="primary" data-codigo="mensaje">${icon('copy',{size:16})}Copiar mensaje</button><a class="nt-boton-enlace quiet" href="https://api.whatsapp.com/send?text=${encodeURIComponent(mensajeCodigo())}" target="_blank" rel="noopener">${icon('message-circle',{size:16})}WhatsApp</a><button type="button" class="nt-codigo-nuevo" data-codigo="cambiar"><span>Cambiar código</span></button></div></div>
  <ol class="nt-tres"><li><b>Compartes tu código</b>Sirve para todos tus clientes.</li><li><b>Crean su cuenta</b>Con su propio correo y contraseña.</li><li><b>Aceptas la solicitud</b>Aparece aquí y eliges su ficha.</li></ol>`:'';$('.nt-codigo').hidden=!codigo;
 $('.nt-solicitudes').innerHTML=solicitudes.length?`<section class="nt-hub-panel nt-pide" aria-labelledby="nt-pide-titulo"><h2 id="nt-pide-titulo">${solicitudes.length===1?'1 persona pide unirse a tu consulta':solicitudes.length+' personas piden unirse a tu consulta'}</h2><ul>${solicitudes.map(x=>`<li>${x.foto?`<img class="nt-mensaje-avatar nt-avatar" src="${esc(x.foto)}" alt="">`:`<span class="nt-mensaje-avatar" aria-hidden="true">${esc(iniciales(x.nombre))}</span>`}<span><b>${esc(x.nombre)}</b><small>${esc(x.email)} · ${esc(fecha(x.fecha))}</small></span><span class="nt-pide-acc"><button type="button" class="primary" data-aceptar="${esc(x.id)}">Aceptar</button><button type="button" class="quiet" data-rechazar="${esc(x.id)}"><span>Rechazar</span></button></span></li>`).join('')}</ul></section>`:'';
}
async function cargarCodigo(){try{const d=await pedir('/api/asociar');codigo=d.codigo;solicitudes=d.solicitudes;}catch{codigo='';solicitudes=[];}pintarCodigo();}
const sinTildes=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function abrirAceptar(x){
 aceptando=x;const con=new Set(alumnos.filter(a=>a.activo||a.email!==x.email).map(a=>a.patientId)),libres=fichas.filter(p=>!con.has(p.id)),igual=libres.find(p=>correos.get(p.id)?.toLowerCase()===x.email)||libres.find(p=>sinTildes(p.name)===sinTildes(x.nombre));
 $('#nt-aceptar-titulo').textContent='Aceptar a '+x.nombre;$('.nt-aceptar .nt-acceso-error').textContent='';
 $('#nt-aceptar-ficha').innerHTML=`<option value="">Crear ficha nueva: ${esc(x.nombre)}</option>`+libres.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');$('#nt-aceptar-ficha').value=igual?.id||'';
 $('.nt-aceptar-nota').textContent=igual?'Encontramos una ficha que coincide. Revisa que sea la misma persona: verá todo lo publicado en ella.':'';
 $('.nt-aceptar').showModal();
}
$('.nt-aceptar-form').addEventListener('submit',async e=>{
 e.preventDefault();const x=aceptando,b=e.currentTarget.querySelector('[type=submit]'),err=$('.nt-aceptar .nt-acceso-error');if(!x)return;b.disabled=true;err.textContent='';
 try{await pedir(`/api/asociar/${x.id}/aceptar`,{method:'POST',body:JSON.stringify({patientId:$('#nt-aceptar-ficha').value})});$('.nt-aceptar').close();filtro='todos';await cargar();avisarCambio();aviso(`${x.nombre} ya está en tu consulta. Publica su pauta o sus sesiones para que las vea.`);}
 catch(x2){err.textContent=x2.message;}finally{b.disabled=false;}
});
hub.addEventListener('click',async e=>{
 const t=e.target.closest('[data-codigo],[data-aceptar],[data-rechazar]');if(!t)return;
 if(t.dataset.aceptar){const x=solicitudes.find(y=>y.id===t.dataset.aceptar);if(x)abrirAceptar(x);return;}
 if(t.dataset.codigo==='mensaje'){try{await navigator.clipboard.writeText(mensajeCodigo());aviso('Mensaje copiado. Pégalo donde le escribes a tu cliente.');}catch{aviso('No se pudo copiar. Comparte este enlace: '+enlaceCodigo(),true);}return;}
 const cambiar=t.dataset.codigo==='cambiar';
 if(t.dataset.confirmar!=='1'){t.dataset.confirmar='1';t.querySelector('span').textContent=cambiar?'Confirmar: cambiar código':'Confirmar rechazo';if(cambiar)aviso('El código actual dejará de servir. Tus clientes vinculados no cambian.');return;}
 t.disabled=true;try{if(cambiar){codigo=(await pedir('/api/asociar/codigo',{method:'POST'})).codigo;pintarCodigo();aviso('Tu código nuevo ya está activo.');}
  else{await pedir(`/api/asociar/${t.dataset.rechazar}/rechazar`,{method:'POST'});await cargarCodigo();avisarCambio();aviso('Solicitud rechazada. Esa persona no ve nada de tu consulta.');}}catch(x){aviso(x.message,true);t.disabled=false;}
});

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
const FILTROS=[['todos','Todos',()=>true],['activos','Vinculados',a=>a.activo],['por-activar','Invitados',a=>!a.activo],['por-publicar','Por publicar',pendiente],['mensajes','Con mensajes',a=>(porAlumno.get(a.patientId)?.noLeidos||0)>0]];

// Los filtros llevan su cantidad: un toque filtra, sin una franja de cifras aparte.
function pintarResumen(){
 $('.nt-hub-resumen').innerHTML='';$('.nt-hub-resumen').hidden=true;
 $('.nt-hub-filtros').innerHTML=FILTROS.map(([id,t,f])=>`<button type="button" class="nt-hub-chip" data-filtro="${id}" aria-pressed="${filtro===id}">${t}<span>${alumnos.filter(f).length}</span></button>`).join('');
}

// Selección múltiple: casilla por alumno, «Seleccionar todo» sobre lo filtrado y una barra con acciones en bloque.
let elegidos=new Set(),ultimoMarcado=null,visibles=[],confirmarQuitar=false;
const elegidosVisibles=()=>visibles.filter(a=>elegidos.has(a.id));

function tarjeta(a){
 const m=porAlumno.get(a.patientId),ed=editando===a.id,sel=elegidos.has(a.id);
 const principal=a.activo?`<button type="button" class="quiet" data-escribir-a="${esc(a.patientId)}">${icon('message-circle',{size:16})}Escribirle</button>`:`<button type="button" class="quiet" data-invitar="${esc(a.id)}">${icon('send',{size:16})}${a.invitado?'Reenviar invitación':'Enviar invitación'}</button>`;
 const mas=`${a.activo?`<button type="button" data-avisar="${esc(a.id)}">${icon('mail',{size:16})}Avisarle por correo</button>`:`<button type="button" data-copiar="${esc(a.id)}">${icon('copy',{size:16})}Copiar invitación</button>`}<button type="button" data-clave="${esc(a.id)}">${icon('key-round',{size:16})}<span>${a.activo?'Nueva contraseña temporal':'Crearle la cuenta'}</span></button><button type="button" class="nt-alumnos-quitar" data-quitar="${esc(a.id)}">${icon('user-x',{size:16})}<span>Quitar acceso</span></button>`;
 return `<li class="nt-alumnos-tarjeta nt-hub-alumno nt-fila${a.activo?'':' es-pendiente'}${sel?' es-elegido':''}" data-id="${esc(a.id)}">
  <label class="nt-elegir-fila"><input type="checkbox" data-elegir="${esc(a.id)}"${sel?' checked':''}><span class="sr-only">Seleccionar a ${esc(a.nombre)}</span></label>
  <div class="nt-hub-alumno-cab">${a.foto?`<img class="nt-mensaje-avatar nt-avatar" src="${esc(a.foto)}" alt="">`:`<span class="nt-mensaje-avatar" aria-hidden="true">${esc(iniciales(a.nombre))}</span>`}
   <div class="nt-alumnos-quien"><strong>${esc(a.nombre)}${m?.total?` <button type="button" class="nt-hub-msj${m.noLeidos?' es-nuevo':''}" data-mensajes aria-label="Mensajes de ${esc(a.nombre)}: ${m.noLeidos} sin leer">${icon('message-circle',{size:16})}${m.noLeidos?m.noLeidos+' nuevo'+(m.noLeidos===1?'':'s'):m.total}</button>`:''}</strong>
    ${ed?`<form class="nt-hub-correo" data-correo-form="${esc(a.id)}" novalidate><label class="sr-only" for="nt-correo-${esc(a.id)}">Nuevo correo de ${esc(a.nombre)}</label><input id="nt-correo-${esc(a.id)}" type="email" value="${esc(a.email)}" autocomplete="off" required><button type="submit" class="primary">Guardar</button><button type="button" class="quiet" data-cancelar-correo>Cancelar</button></form>`
     :`<span class="nt-hub-email"><span>${esc(a.email)}</span><button type="button" class="nt-hub-editar" data-editar="${esc(a.id)}" aria-label="Cambiar el correo de ${esc(a.nombre)}">Cambiar</button></span>`}
    ${a.activo?`<span class="nt-alumnos-estado es-activo">${icon('circle-check',{size:16})}Vinculado</span>`:`<span class="nt-alumnos-estado">${icon('clock',{size:16})}${a.invitado?`Invitado el ${esc(fecha(a.invitado))}, aún no entra`:'Falta enviarle su invitación'}</span>`}
   </div>
  </div>
  <div class="nt-fila-areas">${estadoAreas(a)}
  ${(()=>{const c=cobros.get(a.patientId);return c?`<button type="button" class="nt-hub-cobro es-${c.estado}" data-ver-pagos="${esc(a.patientId)}">${icon(c.estado==='vencido'?'clock':'calendar-days',{size:16})}${c.estado==='vencido'?'Pago vencido':'Próximo pago'}: ${esc(new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(c.monto))} · ${esc(fecha(c.vence))}</button>`:'';})()}</div>
  <div class="nt-alumnos-acciones">${principal}<details class="nt-mas"><summary aria-label="Más acciones para ${esc(a.nombre)}" title="Más acciones">${icon('ellipsis',{size:20})}</summary><div class="nt-mas-menu" role="group" aria-label="Más acciones para ${esc(a.nombre)}">${mas}</div></details></div></li>`;
}

function pintarBarra(){
 const caja=$('.nt-bloque'),sel=elegidosVisibles(),n=sel.length,todo=$('[data-elegir-todo]');
 if(todo){todo.checked=n>0&&n===visibles.length;todo.indeterminate=n>0&&n<visibles.length;}
 const tt=$('.nt-elegir-todo-texto');if(tt)tt.textContent=n?`${n} de ${visibles.length} seleccionados`:`Seleccionar todo (${visibles.length})`;
 if(!caja)return;caja.hidden=!n;caja.closest('.nt-lista-cab').classList.toggle('es-seleccion',!!n);if(!n){confirmarQuitar=false;return;}
 const invitar=sel.filter(a=>!a.activo),avisar=sel.filter(a=>a.activo),publicar=sel.filter(a=>a.falta?.borradores);
 const b=(accion,ic,texto,lista,clase='quiet')=>lista.length?`<button type="button" class="${clase}" data-bloque="${accion}">${icon(ic,{size:16})}${texto}${lista.length!==n?` <span class="nt-bloque-n">${lista.length}</span>`:''}</button>`:'';
 caja.innerHTML=`<div class="nt-bloque-acciones">${b('publicar','send','Publicar borradores',publicar,'nt-bloque-principal')}${b('invitar','send','Enviar invitaciones',invitar)}${b('copiar','copy','Copiar invitaciones',invitar)}${b('avisar','mail','Avisar por correo',avisar)}
  <button type="button" class="nt-bloque-peligro${confirmarQuitar?' es-confirmar':''}" data-bloque="quitar">${icon('user-x',{size:16})}${confirmarQuitar?`Confirmar: quitar ${n===1?'1 acceso':n+' accesos'}`:'Quitar acceso'}</button></div>
  <button type="button" class="nt-bloque-cerrar" data-bloque="limpiar" aria-label="Quitar la selección">${icon('x',{size:16})}</button>`;
}

function pintarLista(){
 pintarResumen();
 const caja=$('.nt-alumnos-lista'),f=FILTROS.find(x=>x[0]===filtro)?.[2]||(()=>true),q=busqueda.toLowerCase();
 const lista=alumnos.filter(f).filter(a=>!q||a.nombre.toLowerCase().includes(q)||a.email.toLowerCase().includes(q))
  .sort((x,y)=>((porAlumno.get(y.patientId)?.noLeidos||0)-(porAlumno.get(x.patientId)?.noLeidos||0))||(Number(pendiente(y))-Number(pendiente(x)))||x.nombre.localeCompare(y.nombre,'es'));
 visibles=lista;const ids=new Set(alumnos.map(a=>a.id));elegidos=new Set([...elegidos].filter(id=>ids.has(id)));
 caja.innerHTML=!alumnos.length?`<div class="nt-mensajes-vacio">${icon('users',{size:20})}<p><b>Aún no tienes clientes en la app.</b><br>Comparte tu código o toca «Dar acceso».</p></div>`
  :lista.length?`<div class="nt-lista-cab"><label class="nt-elegir-todo"><input type="checkbox" data-elegir-todo><span class="nt-elegir-todo-texto"></span></label><div class="nt-bloque" hidden></div></div>
   <ul class="nt-alumnos-tarjetas nt-filas">${lista.map(tarjeta).join('')}</ul>`
  :`<p class="nt-alumnos-vacio">Ningún cliente coincide con ${q?'tu búsqueda':'este filtro'}.</p>`;
 pintarBarra();
}

const invitar=id=>pedir('/api/alumnos/'+id+'/invitar',{method:'POST'});
// Invitar desde Clientes: crea el acceso si falta y envía el correo. Quien ya entra a la app no recibe nada.
window.ntInvitarClientes=async personas=>{
 const {alumnos:hay}=await pedir('/api/alumnos'),r={enviadas:0,activos:0,sinCorreo:[],errores:[]};
 for(const p of personas){const a=hay.find(x=>x.patientId===p.id),email=a?.email||p.email;if(a?.activo){r.activos++;continue;}if(!email){r.sinCorreo.push(p.nombre);continue;}
  try{await invitar(a?.id||(await pedir('/api/alumnos',{method:'POST',body:JSON.stringify({patientId:p.id,email})})).alumno.id);r.enviadas++;}catch(e){r.errores.push(p.nombre+': '+e.message);}}
 avisarCambio();return r;
};
async function accionBloque(accion,boton){
 const sel=elegidosVisibles();if(!sel.length)return;
 if(accion==='limpiar'){elegidos.clear();confirmarQuitar=false;pintarLista();return;}
 if(accion==='copiar'){const xs=sel.filter(a=>!a.activo),texto=xs.map(a=>`Para ${a.nombre} (${a.email}):\n\n${invitacion(a)}`).join('\n\n\n');
  try{await navigator.clipboard.writeText(texto);aviso(xs.length===1?'Invitación copiada para '+xs[0].nombre+'.':xs.length+' invitaciones copiadas, una tras otra con el nombre de cada cliente.');}catch{aviso('No se pudo copiar. Envíales este enlace: '+ENLACE_CREAR+' y que creen su cuenta con su correo.',true);}return;}
 boton.disabled=true;
 try{
  if(accion==='invitar'){let ok=0;const errores=[];for(const a of sel.filter(a=>!a.activo)){try{await invitar(a.id);ok++;}catch(e){errores.push(a.nombre+': '+e.message);}}
   await cargar();aviso((ok?`${ok===1?'1 invitación enviada':ok+' invitaciones enviadas'} por correo.`:'')+(errores.length?' No se envió a '+errores.join('; '):''),!!errores.length&&!ok);return;}
  if(accion==='avisar'){let ok=0;const errores=[];for(const a of sel.filter(a=>a.activo)){try{await pedir('/api/alumnos/'+a.id+'/avisar',{method:'POST'});ok++;}catch(e){errores.push(a.nombre+': '+e.message);}}
   aviso((ok?`Listo: ${ok===1?'le enviamos un correo a 1 cliente':'les enviamos un correo a '+ok+' clientes'} para que revisen su plan.`:'')+(errores.length?' No se pudo avisar a '+errores.join('; '):''),!!errores.length&&!ok);return;}
  if(accion==='publicar'){if(!window.ntPublicarBorradores)throw new Error('Abre Planificación una vez y vuelve a intentarlo.');let pub=0,faltan=0;
   for(const a of sel.filter(a=>a.falta?.borradores)){const r=await window.ntPublicarBorradores(a.patientId);pub+=r.publicadas;faltan+=r.faltan;}
   await cargar();avisarCambio();aviso((pub?`${pub===1?'1 sesión publicada':pub+' sesiones publicadas'}: tus clientes ya las ven.`:'No había borradores listos.')+(faltan?` ${faltan===1?'1 sesión tiene':faltan+' sesiones tienen'} datos pendientes y quedó en borrador.`:''),!pub&&!!faltan);return;}
  if(accion==='quitar'){if(!confirmarQuitar){confirmarQuitar=true;pintarBarra();aviso(`Pulsa de nuevo para quitarle el acceso a ${sel.length===1?sel[0].nombre:sel.length+' clientes'}. Dejarán de ver su plan; sus fichas no se borran.`);return;}
   confirmarQuitar=false;let ok=0;for(const a of sel){try{await pedir('/api/alumnos/'+a.id,{method:'DELETE'});ok++;}catch(e){aviso(e.message,true);}}
   elegidos.clear();await cargar();avisarCambio();aviso(ok===1?'Acceso quitado a 1 cliente.':`Acceso quitado a ${ok} clientes. Ya no ven su plan.`);return;}
 }catch(err){aviso(err.message,true);}finally{boton.disabled=false;}
}

hub.addEventListener('change',e=>{
 const t=e.target;
 if(t.matches('[data-elegir-todo]')){if(t.checked)visibles.forEach(a=>elegidos.add(a.id));else visibles.forEach(a=>elegidos.delete(a.id));confirmarQuitar=false;hub.querySelectorAll('[data-elegir]').forEach(c=>{c.checked=elegidos.has(c.dataset.elegir);c.closest('.nt-fila').classList.toggle('es-elegido',c.checked);});pintarBarra();return;}
 if(t.matches('[data-elegir]')){
  const id=t.dataset.elegir,i=visibles.findIndex(a=>a.id===id);
  // Mayúscula + clic marca el tramo desde el último alumno marcado.
  if(e.shiftKey!==undefined&&hub.dataset.shift==='1'&&ultimoMarcado!=null){const j=visibles.findIndex(a=>a.id===ultimoMarcado);if(j>=0){const [d,h]=i<j?[i,j]:[j,i];for(const a of visibles.slice(d,h+1))t.checked?elegidos.add(a.id):elegidos.delete(a.id);}}
  if(t.checked)elegidos.add(id);else elegidos.delete(id);ultimoMarcado=id;confirmarQuitar=false;
  hub.querySelectorAll('[data-elegir]').forEach(c=>{c.checked=elegidos.has(c.dataset.elegir);c.closest('.nt-fila').classList.toggle('es-elegido',c.checked);});pintarBarra();}
});
hub.addEventListener('click',e=>{hub.dataset.shift=e.shiftKey?'1':'0';},true);
hub.addEventListener('keydown',e=>{if(e.key==='Escape'&&elegidos.size&&!document.querySelector('dialog[open]')){elegidos.clear();confirmarQuitar=false;pintarLista();}
 // Cmd/Ctrl + A sobre la lista selecciona todo lo filtrado.
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='a'&&!e.target.closest('input[type=search],input[type=email],textarea,select')&&e.target.closest('.nt-alumnos-lista')){e.preventDefault();visibles.forEach(a=>elegidos.add(a.id));pintarLista();}});
// Un solo menú «Más» abierto a la vez; se cierra al tocar fuera.
document.addEventListener('click',e=>{hub.querySelectorAll('details.nt-mas[open]').forEach(d=>{if(!d.contains(e.target))d.open=false;});});

function pintarSinAcceso(){
 const con=new Set(alumnos.map(a=>a.patientId)),sin=fichas.filter(p=>!con.has(p.id));
 $('.nt-hub-sin-lista').innerHTML=sin.length?`<ul>${sin.slice(0,8).map(p=>`<li><span class="nt-mensaje-avatar" aria-hidden="true">${esc(iniciales(p.name))}</span><span>${esc(p.name)}${correos.get(p.id)?`<small>${esc(correos.get(p.id))}</small>`:''}</span><button type="button" class="nt-alumnos-ir" data-dar="${esc(p.id)}">Agregar</button></li>`).join('')}</ul>${sin.length>8?`<p class="nt-alumnos-vacio">Y ${sin.length-8} más al tocar «Dar acceso».</p>`:''}`
  :'<p class="nt-alumnos-vacio">Todas tus fichas ya tienen cuenta.</p>';
 const sel=$('#nt-alumno-ficha'),actual=sel.value;
 sel.innerHTML='<option value="">Crear ficha nueva</option>'+fichas.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}${con.has(p.id)?' (ya tiene acceso)':''}</option>`).join('');sel.value=actual;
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
 pintarLista();pintarSinAcceso();await cargarCodigo();
}

// La sección vive dentro de <main>: al abrirla se ocultan las demás vistas; al tocar otra sección se cierra.
let boton=null;
function montar(){
 if(hub.isConnected)return;
 const main=document.querySelector('main');main.append(hub);
 const nav=document.querySelector('.office-rail nav'),personas=nav?.querySelector('[data-nt-page="people"]');
 boton=document.createElement('button');boton.type='button';boton.dataset.ntHub='alumnos';boton.innerHTML=`${icon('smartphone',{size:20})}Accesos`;
 if(personas)personas.after(boton);else nav?.prepend(boton);
 boton.addEventListener('click',()=>abrirAlumnos());
 nav?.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b!==boton)cerrar();},true);
 // Si otra sección se vuelve a pintar mientras Alumnos está abierta, solo Alumnos queda marcada.
 if(nav)new MutationObserver(()=>{if(hub.hidden)return;nav.querySelectorAll('button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
}
function cerrar(){if(hub.hidden)return;hub.hidden=true;delete document.documentElement.dataset.ntHub;boton?.classList.remove('active');boton?.removeAttribute('aria-current');document.querySelectorAll('.office-rail nav button[data-nt-antes]').forEach(b=>{b.classList.add('active');delete b.dataset.ntAntes;});}
export async function darAccesoA(patientId){await abrirAlumnos();abrirAcceso(patientId);}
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

$('#nt-alumno-ficha').addEventListener('change',e=>{verNombre();const c=correos.get(e.target.value),campo=$('#nt-alumno-correo');if(c&&!campo.value.trim())campo.value=c;});
$('.nt-hub-buscar input').addEventListener('input',e=>{busqueda=e.target.value.trim();pintarLista();});
$('.nt-alumnos-form').addEventListener('submit',async e=>{
 e.preventDefault();
 const patientId=$('#nt-alumno-ficha').value,nombre=$('#nt-alumno-nombre').value.trim(),email=$('#nt-alumno-correo').value.trim(),via=$('[name=nt-via]:checked').value,b=e.currentTarget.querySelector('button[type=submit]');
 if(!patientId&&nombre.length<2){errorAcceso('Escribe su nombre y apellido.');$('#nt-alumno-nombre').focus();return;}
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){errorAcceso('Escribe un correo válido.');$('#nt-alumno-correo').focus();return;}
 b.disabled=true;errorAcceso('');
 try{const d=await pedir('/api/alumnos',{method:'POST',body:JSON.stringify({patientId,nombre,email,crearCuenta:via==='clave'})});
  $('.nt-acceso-dialogo').close();filtro='todos';await cargar();avisarCambio();
  const a=alumnos.find(x=>x.id===d.alumno.id),quien=a?.nombre||nombre||'Tu cliente';
  if(d.clave){aviso('');mostrarClave({nombre:quien,email:d.email,clave:d.clave,cuentaNueva:d.cuentaNueva});}
  else if(d.cuentaExistente)aviso(quien+' ya tenía cuenta en NuTraining: entra con su contraseña de siempre y ve tu plan.');
  else if(a?.activo)aviso('Listo: '+quien+' ya puede ver su plan.');
  else if(via==='mensaje'){aviso('');mostrarMensaje(a);}
  else try{await invitar(d.alumno.id);await cargar();aviso(`Le enviamos la invitación a ${d.alumno.email}. Aquí verás cuando entre.`);}catch(err){aviso('El correo no salió, pero su acceso está listo: envíale tú el mensaje.',true);mostrarMensaje(a);}
 }catch(err){if(err.datos?.alumno)await cargar();errorAcceso(err.message);}finally{b.disabled=false;}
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
export async function ir(area,patientId){
 const seccion=area==='entrenamiento'?'Planificación':'Evaluación y plan',b=[...document.querySelectorAll('.office-rail nav button')].find(x=>x.textContent.trim()===seccion);
 b?.click();
 const selector=area==='entrenamiento'?`[data-nt="pick-person"][data-id="${CSS.escape(patientId)}"]`:`[data-pick-patient="${CSS.escape(patientId)}"]`;
 for(let i=0;i<30;i++){const p=document.querySelector(selector);if(p){if(p.getAttribute('aria-pressed')!=='true')p.click();return;}await new Promise(r=>setTimeout(r,100));}
}

hub.addEventListener('click',async e=>{
 const t=e.target.closest('button');if(!t)return;
 if(t.dataset.verPagos){document.dispatchEvent(new CustomEvent('nt-abrir-consulta',{detail:{cobrosDe:t.dataset.verPagos}}));return;}
 if(t.dataset.filtro){filtro=t.dataset.filtro;pintarLista();return;}
 if(t.dataset.bloque){await accionBloque(t.dataset.bloque,t);return;}
 if(t.matches('[data-nuevo]')){abrirAcceso();return;}
 if(t.closest('[data-cerrar-acceso]')){t.closest('dialog').close();return;}
 if(t.matches('[data-dar]')){abrirAcceso(t.dataset.dar);return;}
 if(t.matches('[data-mensajes]')){document.getElementById('nt-mensajes-abrir')?.click();return;}
 if(t.matches('[data-editar]')){editando=t.dataset.editar;pintarLista();const i=hub.querySelector(`#nt-correo-${CSS.escape(editando)}`);i?.focus();i?.select();return;}
 if(t.matches('[data-cancelar-correo]')){editando=null;pintarLista();return;}
 if(t.matches('[data-ir]')){await ir(t.dataset.ir,t.dataset.paciente);return;}
 if(t.matches('[data-ocultar-clave]')){const c=$('.nt-alumnos-clave');c.hidden=true;c.innerHTML='';delete c.dataset.mensaje;return;}
 if(t.matches('[data-copiar-clave]')){try{await navigator.clipboard.writeText($('.nt-alumnos-clave').dataset.mensaje);aviso('Mensaje copiado. Pégalo en WhatsApp o en un correo.');}catch{aviso('No se pudo copiar: selecciona el texto y cópialo a mano.',true);}return;}
 const a=alumnos.find(x=>x.id===(t.dataset.copiar||t.dataset.clave||t.dataset.quitar||t.dataset.avisar||t.dataset.invitar));if(!a)return;
 if(t.dataset.invitar){t.disabled=true;try{await invitar(a.id);await cargar();aviso(`Invitación enviada a ${a.email}.`);}catch(err){aviso(err.message,true);t.disabled=false;}return;}
 if(t.dataset.avisar){t.disabled=true;try{await pedir('/api/alumnos/'+a.id+'/avisar',{method:'POST'});aviso('Listo: le enviamos un correo a '+a.nombre+' para que revise su plan.');}catch(err){aviso(err.message,true);}finally{t.disabled=false;}return;}
 if(t.dataset.copiar){try{await navigator.clipboard.writeText(invitacion(a));aviso('Invitación copiada. Pégala en WhatsApp o en un correo para '+a.nombre+'.');}catch{aviso('No se pudo copiar. Envíale este enlace: '+(a.invitado?ENLACE:ENLACE_CREAR)+' y que entre con '+a.email+'.');}return;}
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
