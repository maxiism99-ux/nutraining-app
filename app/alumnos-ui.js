// Accesos (versión web, solo el profesional): quién entra a la app. La lista de Alumnos solo muestra el estado y enlaza aquí.
// Aquí viven las solicitudes de quienes crearon su cuenta con el código, el estado de cada acceso (window.ntAccesos),
// sus acciones (invitar, copiar, contraseña, correo, quitar) y los diálogos. Las fichas las entrega app/web/program-studio.js.
import {icon} from './icons.js';
import {porTramos,conPausa} from './listas.js';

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
     <div class="nt-alumnos-campo"><label for="nt-alumno-correo">Correo con el que va a entrar</label><input id="nt-alumno-correo" type="email" autocomplete="off" placeholder="alumno@correo.cl" required></div></fieldset>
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
  <dialog class="nt-acceso-dialogo nt-codigo-dialogo" aria-labelledby="nt-codigo-titulo"><div class="nt-acceso-cab"><h2 id="nt-codigo-titulo">Tu código para alumnos</h2><button type="button" class="nt-acceso-cerrar" data-cerrar-acceso aria-label="Cerrar">${icon('x',{size:16})}</button></div><div class="nt-codigo-cuerpo"></div></dialog>`;
document.body.append(cajas);
// La sección Accesos: solicitudes, el mensaje o la contraseña por enviar y una fila por persona.
const hub=document.createElement('section');hub.id='nt-alumnos';hub.className='nt-alumnos nt-hub nt-accesos';hub.hidden=true;hub.setAttribute('aria-labelledby','nt-alumnos-titulo');
hub.innerHTML=`<div class="nt-heading"><div><h1 id="nt-alumnos-titulo">Accesos</h1></div><div class="nt-actions"><details class="pc-mas ac-extra"><summary aria-label="Más opciones de accesos" title="Más opciones">${icon('ellipsis',{size:20})}</summary><div class="pc-menu"><button type="button" class="nt-button text" data-app-alumnos>${icon('smartphone',{size:18})}Avisos y marca de la app</button></div></details><button type="button" class="nt-button subtle" data-ac="codigo">${icon('link',{size:16})}Mi código</button><button type="button" class="nt-button accent" data-ac="nuevo">${icon('user-plus',{size:16})}Dar acceso</button></div></div>
<div class="nt-clientes-tope"><div class="nt-solicitudes" aria-live="polite"></div><div class="nt-alumnos-clave" hidden></div></div>
<div class="pc-herramientas"><label class="pc-buscar">${icon('search',{size:18})}<input id="ac-busca" class="ac-busca" type="search" placeholder="Buscar por nombre o correo" aria-label="Buscar en accesos" autocomplete="off"></label><div class="pc-chips ac-filtros" role="group" aria-label="Filtrar accesos"></div></div>
<div class="ac-lista"></div>`;
document.querySelector('main').append(hub);
const tope=hub.querySelector('.nt-clientes-tope');
const $=s=>cajas.querySelector(s)||hub.querySelector(s);
const aviso=(texto,error=false)=>{if(texto)document.dispatchEvent(new CustomEvent('nt-aviso',{detail:{texto,error}}));};
const enAccesos=()=>!hub.hidden;
let alumnos=[],fichas=[],correos=new Map();
const verNombre=()=>{$('[data-nombre]').hidden=!!$('#nt-alumno-ficha').value;};
// Las fichas y sus correos los entrega la lista de Alumnos: no se vuelven a pedir.
function leerFichas(){fichas=window.ntFichas?.()||[];correos=new Map(fichas.filter(p=>p.email).map(p=>[p.id,p.email]));}
function abrirAcceso(ficha=''){leerFichas();const d=$('.nt-acceso-dialogo'),sel=$('#nt-alumno-ficha'),con=new Set(alumnos.map(a=>a.patientId));$('.nt-acceso-error').textContent='';$('.nt-alumnos-form').reset();
 sel.innerHTML='<option value="">Crear ficha nueva</option>'+fichas.filter(p=>p.id===ficha||!con.has(p.id)).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');sel.value=ficha;sel.closest('.nt-alumnos-campo').hidden=!!ficha;
 $('#nt-hub-nuevo-titulo').textContent=ficha?'Invitar a '+(fichas.find(p=>p.id===ficha)?.name||'tu alumno'):'Dar acceso a la app';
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
  <p class="nt-acceso-intro">Tu alumno crea su cuenta con este código y tú aceptas la solicitud en Accesos.</p>
  <div class="nt-codigo-acc"><button type="button" class="primary" data-codigo="mensaje">${icon('copy',{size:16})}<span>Copiar mensaje</span></button><a class="nt-boton-enlace quiet" href="https://api.whatsapp.com/send?text=${encodeURIComponent(mensajeCodigo())}" target="_blank" rel="noopener">${icon('message-circle',{size:16})}WhatsApp</a><button type="button" class="nt-codigo-nuevo" data-codigo="cambiar"><span>Cambiar código</span></button></div><p class="nt-acceso-error" role="status"></p>`:sinCodigo?'<p class="nt-acceso-intro">La consulta de ejemplo no recibe alumnos, así que no tiene código.</p>':'<p class="nt-acceso-intro">No se pudo cargar tu código. Revisa tu conexión y vuelve a abrir esta ventana.</p>';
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
 if(t.dataset.confirmar!=='1'){t.dataset.confirmar='1';t.querySelector('span').textContent=cambiar?'Confirmar: cambiar código':'Confirmar rechazo';if(cambiar)nota('El código actual dejará de servir. Tus alumnos vinculados no cambian.');return;}
 t.disabled=true;try{if(cambiar){codigo=(await pedir('/api/asociar/codigo',{method:'POST'})).codigo;pintarCodigo();nota('Tu código nuevo ya está activo.');}
  else{await pedir(`/api/asociar/${t.dataset.rechazar}/rechazar`,{method:'POST'});await cargar();aviso('Solicitud rechazada. Esa persona no ve nada de tu consulta.');}}catch(x){cambiar?nota(x.message):aviso(x.message,true);t.disabled=false;}
};
cajas.addEventListener('click',alTocarCodigo);tope.addEventListener('click',alTocarCodigo);

const pendiente=a=>!!(a.falta?.borradores||a.falta?.pautaBorrador);
const invitar=id=>pedir('/api/alumnos/'+id+'/invitar',{method:'POST'});
// Invitar: crea el acceso si falta y envía el correo. Quien ya entra a la app no recibe nada.
window.ntInvitarClientes=async personas=>{
 const {alumnos:hay}=await pedir('/api/alumnos'),r={enviadas:0,activos:0,sinCorreo:[],errores:[]};
 for(const p of personas){const a=hay.find(x=>x.patientId===p.id),email=a?.email||p.email;if(a?.activo){r.activos++;continue;}if(!email){r.sinCorreo.push(p.nombre);continue;}
  try{await invitar(a?.id||(await pedir('/api/alumnos',{method:'POST',body:JSON.stringify({patientId:p.id,email})})).alumno.id);r.enviadas++;}catch(e){r.errores.push(p.nombre+': '+e.message);}}
 await cargar();return r;
};
// Acciones para varios desde la barra de Alumnos. Devuelve la frase que se muestra.
window.ntAccesoBloque=async(accion,ids)=>{
 const sel=alumnos.filter(a=>ids.includes(a.patientId)),errores=[];let ok=0;
 for(const a of accion==='avisar'?sel.filter(a=>a.activo):sel){try{await pedir('/api/alumnos/'+a.id+(accion==='avisar'?'/avisar':''),{method:accion==='avisar'?'POST':'DELETE'});ok++;}catch(e){errores.push(a.nombre+': '+e.message);}}
 if(accion==='quitar')await cargar();
 return [accion==='avisar'?ok?`${ok===1?'Le enviamos un correo a 1 alumno':'Les enviamos un correo a '+ok+' alumnos'} para que revisen su plan.`:'':ok?`${ok===1?'1 alumno ya no entra':ok+' alumnos ya no entran'} a la app. Sus fichas no se borran.`:'',errores.length?'No se pudo con '+errores.join('; '):''].filter(Boolean).join(' ')||'Nadie de la selección tiene acceso a la app.';
};

// Estado de cada acceso, una sola lectura para la lista, la barra superior e Inicio.
let leyendo=null,otra=false;
export function cargar(){
 if(leyendo){otra=true;return leyendo;}
 leyendo=(async()=>{do{otra=false;try{const [a,c]=await Promise.all([pedir('/api/alumnos'),pedir('/api/asociar').catch(()=>null)]);alumnos=a.alumnos;if(c){codigo=c.codigo;sinCodigo=!!c.demo;solicitudes=c.solicitudes;}
   window.ntAccesos=new Map(alumnos.map(x=>[x.patientId,{estado:x.activo?'activo':x.invitado?'invitado':'por-invitar',email:x.email,publicar:pendiente(x)}]));
   pintarCodigo();pintarAccesos(true);document.dispatchEvent(new CustomEvent('nt-accesos',{detail:{alumnos,solicitudes}}));document.dispatchEvent(new CustomEvent('nt-personas',{detail:{forzar:true}}));}catch(e){if(enAccesos())aviso('No se pudo cargar quién entra a la app. '+e.message,true);}}while(otra);})().finally(()=>{leyendo=null;});
 return leyendo;
}
document.addEventListener('nt-alumnos-cambio',cargar);
export async function darAccesoA(patientId){if(!window.ntAccesos)await cargar();abrirAcceso(patientId);}

// ---------- la lista ----------
let filtro='',busca='',elegidas=new Set(),preguntando='';
const estadoDe=p=>window.ntAccesos?.get(p.id)?.estado||'sin';
const FILTROS=[['','Todos',()=>true],['activo','Entran a la app',p=>estadoDe(p)==='activo'],['invitado','Por entrar',p=>['invitado','por-invitar'].includes(estadoDe(p))],['sin','Sin acceso',p=>estadoDe(p)==='sin']];
const ESTADOS={activo:['circle-check','Entra a la app'],invitado:['clock','Invitación enviada'],'por-invitar':['mail','Falta enviar la invitación'],sin:['','Sin acceso']};
const correoDe=p=>window.ntAccesos?.get(p.id)?.email||p.email;
const vistas=()=>{const q=sinTildes(busca);return fichas.filter(FILTROS.find(f=>f[0]===filtro)[2]).filter(p=>!q||sinTildes(p.name+' '+correoDe(p)).includes(q)).sort((a,b)=>a.name.localeCompare(b.name,'es'));};
let accesoPor=new Map();
function fila(p){
 const a=accesoPor.get(p.id),e=estadoDe(p),[ic,txt]=ESTADOS[e],id=`data-id="${esc(p.id)}"`,it=(i,t,q)=>`<button type="button" class="nt-button text" ${id} data-acceso="${q}">${icon(i,{size:18})}<span>${t}</span></button>`;
 const [q,t,et]=e==='activo'?['avisar','Avisar','Avisarle por correo a']:e==='invitado'?['invitar','Reenviar','Reenviar la invitación a']:['invitar','Invitar','Invitar a la app a'];
 return `<li class="nt-persona${elegidas.has(p.id)?' es-elegido':''}"><label class="nt-elegir-fila"><input type="checkbox" data-ac-sel="${esc(p.id)}"${elegidas.has(p.id)?' checked':''}><span class="sr-only">Seleccionar a ${esc(p.name)}</span></label>
 <div class="ac-persona"><span class="pc-foto">${window.ntPersonas?.get(p.id)?.foto?`<img src="${esc(window.ntPersonas.get(p.id).foto)}" alt="">`:esc(iniciales(p.name))}</span><span class="pc-quien"><strong>${esc(p.name)}</strong><small>${esc(a?.email||p.email||'Sin correo')}</small></span></div>
 <p class="ac-estado es-${e}">${ic?icon(ic,{size:18}):''}<span>${txt}${e==='invitado'&&a?.invitado?`<small>${esc(fecha(a.invitado))}</small>`:''}</span></p>
 <div class="pc-acciones"><button type="button" class="nt-button subtle pc-principal" ${id} data-acceso="${q}" aria-label="${et} ${esc(p.name)}"><span>${t}</span></button>${a?`<details class="pc-mas"><summary aria-label="Más acciones para ${esc(p.name)}" title="Más acciones">${icon('ellipsis',{size:20})}</summary><div class="pc-menu">${e==='activo'?'':it('copy','Copiar su invitación','mensaje')}${it('key-round',e==='activo'?'Nueva contraseña':'Crearle la cuenta','clave')}${it('pencil','Cambiar su correo','correo')}<hr>${it('user-x','Quitar acceso','quitar')}</div></details>`:'<span class="ac-hueco"></span>'}</div></li>`;
}
let pintarLuego=false;
function pintarAccesos(forzar=false){
 if(hub.hidden)return;if(!forzar&&(hub.querySelector('.pc-mas[open]')||document.querySelector('dialog[open]'))){pintarLuego=true;return;}pintarLuego=false;leerFichas();
 const ids=new Set(fichas.map(p=>p.id));elegidas=new Set([...elegidas].filter(id=>ids.has(id)));
 $('.ac-filtros').innerHTML=FILTROS.map(([k,t,f])=>`<button type="button" data-ac-filtro="${k}" aria-pressed="${filtro===k}">${t} <span class="ac-n">${fichas.filter(f).length}</span></button>`).join('');
 $('.pc-herramientas').hidden=!fichas.length;const l=vistas();
 $('.ac-lista').innerHTML=!window.ntAccesos?'<div class="pc-vacio"><p>Cargando los accesos…</p></div>':l.length?`<div class="nt-lista-cab nt-people-cab"><label class="nt-elegir-todo"><input type="checkbox" data-ac-todos><span class="nt-elegir-todo-texto"></span></label><div class="nt-bloque" hidden></div></div><ul class="nt-personas"></ul>`:fichas.length?'<div class="pc-vacio"><h2>Nadie coincide</h2><button type="button" class="nt-button subtle" data-ac="limpiar">Quitar filtros</button></div>':'<div class="pc-vacio"><h2>Aquí verás quién entra a la app</h2><p>Comparte tu código o dale acceso a tu primer alumno.</p></div>';
 accesoPor=new Map(alumnos.map(a=>[a.patientId,a]));const ul=$('.ac-lista .nt-personas');if(ul)porTramos(ul,l,fila,{clave:'accesos '+filtro+sinTildes(busca)});
 pintarBarra();
}
function pintarBarra(){
 const bar=$('.ac-lista .nt-bloque');if(!bar)return;const l=vistas(),sel=l.filter(p=>elegidas.has(p.id)),n=sel.length,todos=$('[data-ac-todos]'),con=sel.filter(p=>estadoDe(p)==='activo').length,acc=sel.filter(p=>estadoDe(p)!=='sin').length;
 todos.checked=n>0&&n===l.length;todos.indeterminate=n>0&&n<l.length;$('.nt-elegir-todo-texto').textContent=n?`${n} de ${l.length} seleccionados`:`Seleccionar todo (${l.length})`;
 hub.querySelectorAll('[data-ac-sel]').forEach(c=>{c.checked=elegidas.has(c.dataset.acSel);c.closest('li').classList.toggle('es-elegido',c.checked);});
 bar.hidden=!n;bar.closest('.nt-lista-cab').classList.toggle('es-seleccion',!!n);if(!n)preguntando='';
 const b=(k,i,t,c,cuantos)=>cuantos?`<button type="button" class="${preguntando===k?'es-confirmar':''}" data-ac-bloque="${k}">${icon(i,{size:16})}${preguntando===k?`Confirmar: ${c}`:t}</button>`:'',correos=x=>x===1?'enviar 1 correo':`enviar ${x} correos`;
 bar.innerHTML=!n?'':`<div class="nt-bloque-acciones">${b('invitar','mail','Invitar',correos(n-con),n-con)}${b('avisar','send','Avisarles',correos(con),con)}${b('quitar','user-x','Quitar acceso',acc===1?'quitar 1 acceso':`quitar ${acc} accesos`,acc)}</div><button type="button" class="nt-bloque-cerrar" data-ac-bloque="limpiar" aria-label="Quitar la selección">${icon('x',{size:16})}</button>`;
}
const buscar=conPausa(()=>pintarAccesos(true));
hub.addEventListener('input',e=>{if(e.target.matches('.ac-busca')){busca=e.target.value;buscar();}});
hub.addEventListener('change',e=>{const t=e.target;if(t.matches('[data-ac-todos]'))vistas().forEach(p=>t.checked?elegidas.add(p.id):elegidas.delete(p.id));else if(t.matches('[data-ac-sel]'))t.checked?elegidas.add(t.dataset.acSel):elegidas.delete(t.dataset.acSel);else return;preguntando='';pintarBarra();});
hub.addEventListener('click',async e=>{
 for(const d of hub.querySelectorAll('.pc-mas[open]'))if(!d.contains(e.target))d.open=false;
 const t=e.target.closest('button');if(!t){if(pintarLuego)pintarAccesos();return;}const d=t.dataset;
 if('acFiltro' in d){filtro=d.acFiltro;pintarAccesos(true);$(`[data-ac-filtro="${filtro}"]`)?.focus();return;}
 if(d.ac==='limpiar'){filtro=busca='';$('.ac-busca').value='';pintarAccesos(true);$('.ac-busca').focus();return;}
 if(d.ac==='nuevo'){abrirAcceso();return;}if('appAlumnos' in d){t.closest('details').open=false;return;}
 if(d.ac==='codigo'){pintarCodigo();$('.nt-codigo-dialogo').showModal();if(!codigo)cargar();return;}
 const k=d.acBloque;if(!k)return;if(k==='limpiar'){elegidas.clear();pintarBarra();return;}
 if(preguntando!==k){preguntando=k;pintarBarra();$(`[data-ac-bloque="${k}"]`)?.focus();return;}
 preguntando='';t.disabled=true;const sel=vistas().filter(p=>elegidas.has(p.id));
 try{if(k==='invitar'){const r=await window.ntInvitarClientes(sel.map(p=>({id:p.id,nombre:p.name,email:p.email}))),n=r.enviadas;aviso([n?(n===1?'1 invitación enviada.':n+' invitaciones enviadas.'):'',r.sinCorreo.length?'Falta el correo de '+r.sinCorreo.join(', ')+'.':'',r.errores.length?'No se pudo con '+r.errores.join('; '):''].filter(Boolean).join(' ')||'Todos ya entran a la app.',!n&&!!(r.sinCorreo.length||r.errores.length));}
  else aviso(await window.ntAccesoBloque(k,sel.map(p=>p.id)));elegidas.clear();}catch(err){aviso(err.message,true);}pintarAccesos(true);
});
document.addEventListener('nt-personas',()=>pintarAccesos());

// ---------- en el menú, después de Alumnos ----------
let boton=null;const reducido=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function montar(){
 const nav=document.querySelector('.office-rail nav');if(boton?.isConnected||!nav)return;boton=document.createElement('button');boton.type='button';boton.dataset.ntHub='alumnos';boton.innerHTML=`${icon('key-round',{size:20})}Accesos`;
 const tras=nav.querySelector('[data-nt-page="people"]');tras?tras.after(boton):nav.append(boton);
 boton.addEventListener('click',()=>abrirAlumnos());
 nav.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b!==boton)cerrar();},true);
 for(const v of ['nt-abrir-consulta','nt-abrir-agenda','nt-abrir-config'])document.addEventListener(v,cerrar,true);
 new MutationObserver(()=>{if(hub.hidden)return;nav.querySelectorAll('button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
}
function cerrar(){if(hub.hidden)return;hub.hidden=true;ocultarMensaje();if(document.documentElement.dataset.ntHub==='alumnos')delete document.documentElement.dataset.ntHub;boton?.classList.remove('active');boton?.removeAttribute('aria-current');document.querySelectorAll('.office-rail nav button[data-nt-antes]').forEach(b=>{b.classList.add('active');delete b.dataset.ntAntes;});}
// Abre Accesos. Con «patientId» deja a la vista solo a esa persona.
export async function abrirAlumnos({patientId=''}={}){
 montar();if(!boton)return;leerFichas();filtro='';busca=fichas.find(p=>p.id===patientId)?.name||'';$('.ac-busca').value=busca;
 if(hub.hidden){
  for(const s of document.querySelectorAll('main>.nt-hub'))if(s!==hub)s.hidden=true;
  const m=()=>{document.querySelectorAll('.office-rail nav button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.removeAttribute('aria-current');if(!b.dataset.ntHub)b.dataset.ntAntes='1';}});boton.classList.add('active');boton.setAttribute('aria-current','page');document.documentElement.dataset.ntHub='alumnos';hub.hidden=false;scrollTo({top:0});pintarAccesos(true);};
  if(document.startViewTransition&&!reducido())await document.startViewTransition(m).updateCallbackDone;else m();boton.scrollIntoView({inline:'center',block:'nearest'});
 }else pintarAccesos(true);
 if(!window.ntAccesos)await cargar();
}
document.addEventListener('nt-abrir-alumnos',e=>abrirAlumnos(e.detail||{}));montar();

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
  const a=alumnos.find(x=>x.id===d.alumno.id),quien=a?.nombre||nombre||'Tu alumno';if((d.clave||via==='mensaje')&&!enAccesos())await abrirAlumnos();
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
// Acciones de cada fila (data-acceso).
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
