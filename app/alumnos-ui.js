// Acceso a la app (versión web, solo el profesional). Ya no es una pantalla: es una columna de Clientes.
// Aquí viven las solicitudes de quienes crearon su cuenta con el código, el estado de cada acceso (window.ntAccesos),
// sus acciones (invitar, copiar, contraseña, correo, quitar) y los diálogos. La lista la pinta app/web/program-studio.js.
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

const cajas=document.createElement('div');cajas.id='nt-accesos';
cajas.innerHTML=`  <dialog class="nt-acceso-dialogo" aria-labelledby="nt-hub-nuevo-titulo"><div class="nt-acceso-cab"><h2 id="nt-hub-nuevo-titulo">Dar acceso</h2><button type="button" class="nt-acceso-cerrar" data-cerrar-acceso aria-label="Cerrar">${icon('x',{size:16})}</button></div>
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
    <button class="primary" type="submit">${icon('user-check',{size:16})}<span>Aceptar y unir</span></button><p class="nt-acceso-error" role="alert"></p></form></dialog>
  <dialog class="nt-acceso-dialogo nt-correo" aria-labelledby="nt-correo-titulo"><div class="nt-acceso-cab"><h2 id="nt-correo-titulo">Cambiar correo</h2><button type="button" class="nt-acceso-cerrar" data-cerrar-acceso aria-label="Cerrar">${icon('x',{size:16})}</button></div>
   <form class="nt-correo-form" novalidate><p class="nt-acceso-intro">Desde ahora entrará con este correo. El anterior deja de ver su plan.</p><div class="nt-alumnos-campo"><label for="nt-correo-nuevo">Correo</label><input id="nt-correo-nuevo" type="email" autocomplete="off" required></div>
    <button class="primary" type="submit"><span>Guardar</span></button><p class="nt-acceso-error" role="alert"></p></form></dialog>
  <dialog class="nt-acceso-dialogo nt-codigo-dialogo" aria-labelledby="nt-codigo-titulo"><div class="nt-acceso-cab"><h2 id="nt-codigo-titulo">Tu código para clientes</h2><button type="button" class="nt-acceso-cerrar" data-cerrar-acceso aria-label="Cerrar">${icon('x',{size:16})}</button></div><div class="nt-codigo-cuerpo"></div></dialog>`;
document.body.append(cajas);
// Lo que se suma arriba de la lista de Clientes: solicitudes, avisos y el mensaje o la contraseña por enviar.
const tope=document.createElement('div');tope.className='nt-clientes-tope';tope.innerHTML='<div class="nt-solicitudes" aria-live="polite"></div><div class="nt-alumnos-clave" hidden></div>';
const extra=document.createElement('details');extra.className='pc-mas nt-clientes-extra';
extra.innerHTML=`<summary aria-label="Más opciones de clientes" title="Más opciones">${icon('ellipsis',{size:20})}</summary><div class="pc-menu"><button type="button" class="nt-button text" data-clientes="codigo">${icon('link',{size:18})}Compartir mi código</button><button type="button" class="nt-button text" data-app-alumnos>${icon('smartphone',{size:18})}Avisos y marca de la app</button><button type="button" class="nt-button text" data-clientes="papelera">${icon('trash-2',{size:18})}Papelera</button></div>`;
document.addEventListener('nt-clientes-pintada',e=>{const r=e.detail.root;r.querySelector('[data-nt-clientes=tope]')?.append(tope);extra.open=false;r.querySelector('[data-nt-clientes=extra]')?.append(extra);});
const $=s=>cajas.querySelector(s)||tope.querySelector(s);
const aviso=(texto,error=false)=>{if(texto)document.dispatchEvent(new CustomEvent('nt-aviso',{detail:{texto,error}}));};
const enClientes=()=>document.body.dataset.brandPage==='people'&&document.body.dataset.view==='training'&&!document.documentElement.dataset.ntHub;
let alumnos=[],fichas=[],correos=new Map();
const verNombre=()=>{$('[data-nombre]').hidden=!!$('#nt-alumno-ficha').value;};
// Las fichas y sus correos los entrega la lista de Clientes: no se vuelven a pedir.
function leerFichas(){fichas=window.ntFichas?.()||[];correos=new Map(fichas.filter(p=>p.email).map(p=>[p.id,p.email]));}
function abrirAcceso(ficha=''){leerFichas();const d=$('.nt-acceso-dialogo'),sel=$('#nt-alumno-ficha'),con=new Set(alumnos.map(a=>a.patientId));$('.nt-acceso-error').textContent='';$('.nt-alumnos-form').reset();
 sel.innerHTML='<option value="">Crear ficha nueva</option>'+fichas.filter(p=>p.id===ficha||!con.has(p.id)).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');sel.value=ficha;sel.closest('.nt-alumnos-campo').hidden=!!ficha;
 $('#nt-hub-nuevo-titulo').textContent=ficha?'Invitar a '+(fichas.find(p=>p.id===ficha)?.name||'tu cliente'):'Dar acceso a la app';
 sel.dispatchEvent(new Event('change'));if(!d.open)d.showModal();$(ficha?'#nt-alumno-correo':'#nt-alumno-nombre').focus();}
const errorAcceso=t=>{$('.nt-acceso-error').textContent=t;};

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
let codigo='',sinCodigo=false,solicitudes=[],aceptando=null;
const enlaceCodigo=()=>ENLACE+'&codigo='+codigo,mensajeCodigo=()=>`Hola. Crea tu cuenta en NuTraining para ver tu plan:\n\n1. Abre ${enlaceCodigo()}\n2. Crea tu cuenta con tu correo\n3. Envíame la solicitud y te acepto\n\nMi código es ${codigo}.`;
function pintarCodigo(){
 $('.nt-codigo-cuerpo').innerHTML=codigo?`<p class="nt-codigo-valor" aria-label="${codigo.split('').join(' ')}"><span>${codigo.slice(0,3)}</span><span>${codigo.slice(3)}</span></p>
  <p class="nt-acceso-intro">Tu cliente crea su cuenta con este código y tú aceptas la solicitud en Clientes.</p>
  <div class="nt-codigo-acc"><button type="button" class="primary" data-codigo="mensaje">${icon('copy',{size:16})}<span>Copiar mensaje</span></button><a class="nt-boton-enlace quiet" href="https://api.whatsapp.com/send?text=${encodeURIComponent(mensajeCodigo())}" target="_blank" rel="noopener">${icon('message-circle',{size:16})}WhatsApp</a><button type="button" class="nt-codigo-nuevo" data-codigo="cambiar"><span>Cambiar código</span></button></div><p class="nt-acceso-error" role="status"></p>`:sinCodigo?'<p class="nt-acceso-intro">La consulta de ejemplo no recibe clientes, así que no tiene código.</p>':'<p class="nt-acceso-intro">No se pudo cargar tu código. Revisa tu conexión y vuelve a abrir esta ventana.</p>';
 $('.nt-solicitudes').innerHTML=solicitudes.length?`<section class="nt-hub-panel nt-pide" aria-labelledby="nt-pide-titulo"><h2 id="nt-pide-titulo">${solicitudes.length===1?'1 persona pide unirse':solicitudes.length+' personas piden unirse'}</h2><ul>${solicitudes.map(x=>`<li>${x.foto?`<img class="nt-mensaje-avatar nt-avatar" src="${esc(x.foto)}" alt="">`:`<span class="nt-mensaje-avatar" aria-hidden="true">${esc(iniciales(x.nombre))}</span>`}<span><b>${esc(x.nombre)}</b><small>${esc(x.email)}</small></span><span class="nt-pide-acc"><button type="button" class="primary" data-aceptar="${esc(x.id)}">Aceptar</button><button type="button" class="quiet" data-rechazar="${esc(x.id)}"><span>Rechazar</span></button></span></li>`).join('')}</ul></section>`:'';
}
const sinTildes=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function abrirAceptar(x){
 leerFichas();
 aceptando=x;const con=new Set(alumnos.filter(a=>a.activo||a.email!==x.email).map(a=>a.patientId)),libres=fichas.filter(p=>!con.has(p.id)),igual=libres.find(p=>correos.get(p.id)?.toLowerCase()===x.email)||libres.find(p=>sinTildes(p.name)===sinTildes(x.nombre));
 $('#nt-aceptar-titulo').textContent='Aceptar a '+x.nombre;$('.nt-aceptar .nt-acceso-error').textContent='';
 $('#nt-aceptar-ficha').innerHTML=`<option value="">Crear ficha nueva: ${esc(x.nombre)}</option>`+libres.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');$('#nt-aceptar-ficha').value=igual?.id||'';
 $('.nt-aceptar-nota').textContent=igual?'Encontramos una ficha que coincide. Revisa que sea la misma persona: verá todo lo publicado en ella.':'';
 $('.nt-aceptar').showModal();
}
$('.nt-aceptar-form').addEventListener('submit',async e=>{
 e.preventDefault();const x=aceptando,b=e.currentTarget.querySelector('[type=submit]'),err=$('.nt-aceptar .nt-acceso-error');if(!x)return;b.disabled=true;err.textContent='';
 try{await pedir(`/api/asociar/${x.id}/aceptar`,{method:'POST',body:JSON.stringify({patientId:$('#nt-aceptar-ficha').value})});$('.nt-aceptar').close();await cargar();aviso(`${x.nombre} ya está en tu consulta. Publica su pauta o sus sesiones para que las vea.`);}
 catch(x2){err.textContent=x2.message;}finally{b.disabled=false;}
});
const alTocarCodigo=async e=>{
 const t=e.target.closest('[data-codigo],[data-aceptar],[data-rechazar]');if(!t)return;
 if(t.dataset.aceptar){const x=solicitudes.find(y=>y.id===t.dataset.aceptar);if(x)abrirAceptar(x);return;}
 const nota=x=>{$('.nt-codigo-cuerpo .nt-acceso-error').textContent=x;};
 if(t.dataset.codigo==='mensaje'){try{await navigator.clipboard.writeText(mensajeCodigo());nota('Mensaje copiado.');}catch{nota('No se pudo copiar. Comparte este enlace: '+enlaceCodigo());}return;}
 const cambiar=t.dataset.codigo==='cambiar';
 if(t.dataset.confirmar!=='1'){t.dataset.confirmar='1';t.querySelector('span').textContent=cambiar?'Confirmar: cambiar código':'Confirmar rechazo';if(cambiar)nota('El código actual dejará de servir. Tus clientes vinculados no cambian.');return;}
 t.disabled=true;try{if(cambiar){codigo=(await pedir('/api/asociar/codigo',{method:'POST'})).codigo;pintarCodigo();nota('Tu código nuevo ya está activo.');}
  else{await pedir(`/api/asociar/${t.dataset.rechazar}/rechazar`,{method:'POST'});await cargar();aviso('Solicitud rechazada. Esa persona no ve nada de tu consulta.');}}catch(x){cambiar?nota(x.message):aviso(x.message,true);t.disabled=false;}
};
cajas.addEventListener('click',alTocarCodigo);tope.addEventListener('click',alTocarCodigo);

const pendiente=a=>!!(a.falta?.borradores||a.falta?.pautaBorrador);
const invitar=id=>pedir('/api/alumnos/'+id+'/invitar',{method:'POST'});
// Invitar desde Clientes: crea el acceso si falta y envía el correo. Quien ya entra a la app no recibe nada.
window.ntInvitarClientes=async personas=>{
 const {alumnos:hay}=await pedir('/api/alumnos'),r={enviadas:0,activos:0,sinCorreo:[],errores:[]};
 for(const p of personas){const a=hay.find(x=>x.patientId===p.id),email=a?.email||p.email;if(a?.activo){r.activos++;continue;}if(!email){r.sinCorreo.push(p.nombre);continue;}
  try{await invitar(a?.id||(await pedir('/api/alumnos',{method:'POST',body:JSON.stringify({patientId:p.id,email})})).alumno.id);r.enviadas++;}catch(e){r.errores.push(p.nombre+': '+e.message);}}
 await cargar();return r;
};
// Acciones para varios desde la barra de Clientes. Devuelve la frase que se muestra.
window.ntAccesoBloque=async(accion,ids)=>{
 const sel=alumnos.filter(a=>ids.includes(a.patientId)),errores=[];let ok=0;
 for(const a of accion==='avisar'?sel.filter(a=>a.activo):sel){try{await pedir('/api/alumnos/'+a.id+(accion==='avisar'?'/avisar':''),{method:accion==='avisar'?'POST':'DELETE'});ok++;}catch(e){errores.push(a.nombre+': '+e.message);}}
 if(accion==='quitar')await cargar();
 return [accion==='avisar'?ok?`${ok===1?'Le enviamos un correo a 1 cliente':'Les enviamos un correo a '+ok+' clientes'} para que revisen su plan.`:'':ok?`${ok===1?'1 cliente ya no entra':ok+' clientes ya no entran'} a la app. Sus fichas no se borran.`:'',errores.length?'No se pudo con '+errores.join('; '):''].filter(Boolean).join(' ')||'Nadie de la selección tiene acceso a la app.';
};

// Estado de cada acceso, una sola lectura para la lista, la barra superior e Inicio.
let leyendo=null,otra=false;
export function cargar(){
 if(leyendo){otra=true;return leyendo;}
 leyendo=(async()=>{do{otra=false;try{const [a,c]=await Promise.all([pedir('/api/alumnos'),pedir('/api/asociar').catch(()=>null)]);alumnos=a.alumnos;if(c){codigo=c.codigo;sinCodigo=!!c.demo;solicitudes=c.solicitudes;}
   window.ntAccesos=new Map(alumnos.map(x=>[x.patientId,{estado:x.activo?'activo':x.invitado?'invitado':'por-invitar',email:x.email,publicar:pendiente(x)}]));
   pintarCodigo();document.dispatchEvent(new CustomEvent('nt-accesos',{detail:{alumnos,solicitudes}}));document.dispatchEvent(new CustomEvent('nt-personas',{detail:{forzar:true}}));}catch(e){if(enClientes())aviso('No se pudo cargar quién entra a la app. '+e.message,true);}}while(otra);})().finally(()=>{leyendo=null;});
 return leyendo;
}
document.addEventListener('nt-alumnos-cambio',cargar);
export async function darAccesoA(patientId){if(!window.ntAccesos)await cargar();abrirAcceso(patientId);}
// Abre Clientes, con un filtro si hace falta.
export async function abrirAlumnos(filtro=''){document.querySelector('.office-rail [data-nt-page="people"]')?.click();document.dispatchEvent(new CustomEvent('nt-clientes-filtro',{detail:{filtro}}));}
document.addEventListener('nt-abrir-alumnos',()=>abrirAlumnos());

$('#nt-alumno-ficha').addEventListener('change',e=>{verNombre();const c=correos.get(e.target.value),campo=$('#nt-alumno-correo');if(c&&!campo.value.trim())campo.value=c;});
$('.nt-alumnos-form').addEventListener('submit',async e=>{
 e.preventDefault();
 const patientId=$('#nt-alumno-ficha').value,nombre=$('#nt-alumno-nombre').value.trim(),email=$('#nt-alumno-correo').value.trim(),via=$('[name=nt-via]:checked').value,b=e.currentTarget.querySelector('button[type=submit]');
 if(b.disabled)return;
 if(!patientId&&nombre.length<2){errorAcceso('Escribe su nombre y apellido.');$('#nt-alumno-nombre').focus();return;}
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){errorAcceso('Escribe un correo válido.');$('#nt-alumno-correo').focus();return;}
 b.disabled=true;errorAcceso('');
 try{const d=await pedir('/api/alumnos',{method:'POST',body:JSON.stringify({patientId,nombre,email,crearCuenta:via==='clave'})});
  $('.nt-acceso-dialogo').close();if(!patientId)document.dispatchEvent(new CustomEvent('patients-updated',{detail:{source:'accesos'}}));await cargar();
  const a=alumnos.find(x=>x.id===d.alumno.id),quien=a?.nombre||nombre||'Tu cliente';if((d.clave||via==='mensaje')&&!enClientes())await abrirAlumnos();
  if(d.clave){aviso('');mostrarClave({nombre:quien,email:d.email,clave:d.clave,cuentaNueva:d.cuentaNueva});}
  else if(d.cuentaExistente)aviso(quien+' ya tenía cuenta en NuTraining: entra con su contraseña de siempre y ve tu plan.');
  else if(a?.activo)aviso('Listo: '+quien+' ya puede ver su plan.');
  else if(via==='mensaje'){aviso('');mostrarMensaje(a);}
  else try{await invitar(d.alumno.id);await cargar();aviso(`Le enviamos la invitación a ${d.alumno.email}.`);}catch{aviso('El correo no salió, pero su acceso está listo: envíale tú el mensaje.',true);mostrarMensaje(a);}
 }catch(err){if(err.datos?.alumno)await cargar();errorAcceso(err instanceof TypeError?'No hay conexión. Intenta de nuevo.':err.message);}finally{b.disabled=false;}
});
// Cambiar el correo: se reemplaza el acceso de esa ficha por el correo nuevo (el anterior deja de ver el plan).
let conCorreo=null;
$('.nt-correo-form').addEventListener('submit',async e=>{
 e.preventDefault();const a=conCorreo,campo=$('#nt-correo-nuevo'),email=campo.value.trim().toLowerCase(),b=e.currentTarget.querySelector('[type=submit]'),err=$('.nt-correo .nt-acceso-error');if(!a||b.disabled)return;
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){err.textContent='Escribe un correo válido.';campo.focus();return;}
 if(email===a.email){$('.nt-correo').close();return;}
 b.disabled=true;err.textContent='';
 try{await pedir('/api/alumnos',{method:'POST',body:JSON.stringify({patientId:a.patientId,email})});$('.nt-correo').close();ocultarMensaje();await cargar();aviso(`Correo de ${a.nombre} cambiado. Ahora entra con ${email}.`);}
 catch(x){err.textContent=x.message;}finally{b.disabled=false;}
});

// Ir a resolver lo que falta: abre la sección con la persona ya elegida.
export async function ir(area,patientId){
 const seccion=area==='entrenamiento'?'Planificación':'Evaluación y plan',b=[...document.querySelectorAll('.office-rail nav button')].find(x=>x.textContent.trim()===seccion);
 b?.click();
 const selector=area==='entrenamiento'?`[data-nt="pick-person"][data-id="${CSS.escape(patientId)}"]`:`[data-pick-patient="${CSS.escape(patientId)}"]`;
 for(let i=0;i<30;i++){const p=document.querySelector(selector);if(p){if(p.getAttribute('aria-pressed')!=='true')p.click();return;}await new Promise(r=>setTimeout(r,100));}
}

const ocultarMensaje=()=>{const c=$('.nt-alumnos-clave');c.hidden=true;c.innerHTML='';delete c.dataset.mensaje;};
const alTocar=async e=>{
 const t=e.target.closest('button');if(!t)return;
 if(t.closest('[data-cerrar-acceso]')){t.closest('dialog').close();return;}
 if(t.matches('[data-ocultar-clave]')){ocultarMensaje();return;}
 if(t.matches('[data-copiar-clave]')){try{await navigator.clipboard.writeText($('.nt-alumnos-clave').dataset.mensaje);aviso('Mensaje copiado. Pégalo en WhatsApp o en un correo.');}catch{aviso('No se pudo copiar: selecciona el texto y cópialo a mano.',true);}}
};
cajas.addEventListener('click',alTocar);tope.addEventListener('click',alTocar);
extra.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;extra.open=false;
 if(b.dataset.clientes==='codigo'){pintarCodigo();$('.nt-codigo-dialogo').showModal();if(!codigo)cargar();}
 if(b.dataset.clientes==='papelera')document.querySelector('.office-rail [data-nt-page="trash"]')?.click();});
// Acciones de acceso en la fila de cada cliente (data-acceso).
document.addEventListener('click',async e=>{
 const t=e.target.closest('[data-acceso]');if(!t)return;const id=t.dataset.id,que=t.dataset.acceso,a=alumnos.find(x=>x.patientId===id);
 if(que==='invitar'&&!a){abrirAcceso(id);return;}if(!a||t.disabled)return;
 const texto=t.querySelector('span')||t,confirmar=(x,y)=>{if(t.dataset.confirmar==='1')return true;t.dataset.confirmar='1';texto.textContent=x;aviso(y);return false;};
 try{
  if(que==='invitar'){t.disabled=true;await invitar(a.id);await cargar();aviso(`Invitación enviada a ${a.email}.`);}
  if(que==='mensaje'){aviso('');mostrarMensaje(a);t.closest('details')?.removeAttribute('open');}
  if(que==='correo'){conCorreo=a;$('.nt-correo .nt-acceso-error').textContent='';$('#nt-correo-nuevo').value=a.email;$('.nt-correo').showModal();$('#nt-correo-nuevo').select();}
  if(que==='avisar'){t.disabled=true;await pedir('/api/alumnos/'+a.id+'/avisar',{method:'POST'});aviso('Le enviamos un correo a '+a.nombre+' para que revise su plan.');t.closest('details')?.removeAttribute('open');}
  if(que==='clave'){if(a.activo&&!confirmar('Confirmar: nueva contraseña','La contraseña actual de '+a.nombre+' dejará de servir.'))return;t.disabled=true;const d=await pedir('/api/alumnos/'+a.id+'/clave',{method:'POST'});aviso('');await cargar();mostrarClave({nombre:a.nombre,email:d.email,clave:d.clave,cuentaNueva:d.cuentaNueva});}
  if(que==='quitar'){if(!confirmar('Confirmar: quitar acceso',a.nombre+' dejará de ver su plan. Su ficha no se borra.'))return;t.disabled=true;await pedir('/api/alumnos/'+a.id,{method:'DELETE'});ocultarMensaje();await cargar();aviso(a.nombre+' ya no entra a la app.');}
 }catch(err){aviso(err instanceof TypeError?'No hay conexión. Intenta de nuevo.':err.message,true);}finally{t.disabled=false;}
});
window.ntAccesos??=null;cargar();
