// Versión web: inicio de sesión con Supabase Auth y luego la app completa, que habla con la API
// (Supabase Edge Function) llevando la sesión de la persona en cada pedido.
import {CONFIG} from './config.js';
// Versión empaquetada: un solo archivo en vez de ~10 en cadena (la página de acceso aparece antes).
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.49.4/es2022/supabase-js.bundle.mjs';
import {icon} from './icons.js';
import {PRECARGA} from './precarga.js';
import {PROFESIONES} from './directorio-datos.js';
import {puedeInstalar,instalar,alCambiar as alCambiarInstalar} from './instalar.js';

const root=document.documentElement;
const precargar=p=>{for(const m of (PRECARGA[p]||[]).splice(0)){const l=document.createElement('link');l.rel='modulepreload';l.href=m;document.head.append(l);}};
const sb=createClient(CONFIG.supabaseUrl,CONFIG.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
window.ntSupabase=sb;

// Administración mirando la consulta de ejemplo (?ver=<consulta> o ?ver=<consulta>/<ficha>): vale solo en esta pestaña.
const mirando=(()=>{try{const v=new URLSearchParams(location.search).get('ver');if(v!==null){if(/^[0-9a-f-]{36}(\/[a-zA-Z0-9-]{1,80})?$/.test(v))sessionStorage.setItem('nt-ver',v);else sessionStorage.removeItem('nt-ver');}return sessionStorage.getItem('nt-ver')||'';}catch{return '';}})();
if(mirando){window.ntMirando=mirando;document.documentElement.classList.add('nt-mirando');
 const f=document.createElement('div');f.className='nt-mirando-franja';f.setAttribute('role','status');f.innerHTML=`<span><b>Consulta de ejemplo</b> ${mirando.includes('/')?'vista como alumno':'vista como profesional'}. Puedes recorrerla, pero no se guardan cambios.</span><button type="button">Salir</button>`;
 f.querySelector('button').addEventListener('click',()=>{try{sessionStorage.removeItem('nt-ver');}catch{}location.replace(location.pathname);});document.body.prepend(f);}

// Todo pedido a /api/... va a la API con la sesión.
const fetchOriginal=window.fetch.bind(window);
function perfilElegido(){try{return localStorage.getItem('nt-perfil-activo')||'';}catch{return '';}}
// Cambia entre la consulta y el plan de alumno (solo para quien es las dos cosas).
window.ntCambiarPerfil=p=>{try{localStorage.setItem('nt-perfil-activo',p);}catch{}location.replace(location.pathname+(p==='alumno'?'?alumno':''));};
// Sin internet se avisa una vez, abajo, y el aviso se va solo al volver.
{const red=document.createElement('p');red.className='nt-sin-red';red.setAttribute('role','status');red.hidden=true;document.body.append(red);
 addEventListener('offline',()=>{red.textContent='Sin conexión. Lo que cambies ahora no se guarda hasta que vuelva internet.';red.hidden=false;});addEventListener('online',()=>{red.hidden=true;});}
window.fetch=async function(input,init={}){
 const raw=typeof input==='string'?input:input instanceof URL?input.href:input?.url||'';
 if(typeof raw==='string'&&raw.startsWith('/api/')){
  const {data:{session}}=await sb.auth.getSession();
  if(!session){mostrarAcceso('Tu sesión terminó. Vuelve a entrar.');throw new Error('Inicia sesión para continuar.');}
  const headers=new Headers(init.headers||(input instanceof Request?input.headers:undefined));
  headers.set('Authorization','Bearer '+session.access_token);
  // La API corre en la misma región que la base de datos: cada consulta tarda ~1 ms en vez de ~150 ms.
  if(CONFIG.region)headers.set('x-region',CONFIG.region);
  // Profesional que también es alumno: elige qué ver (lo guarda este equipo).
  if(mirando)headers.set('x-nt-ver',mirando);
  else if(perfilElegido()==='alumno')headers.set('x-nt-perfil','alumno');
  const method=init.method||(input instanceof Request?input.method:'GET'),ir=()=>fetchOriginal(CONFIG.api+raw,{...init,method,headers});
  // Un corte breve no se nota al leer: se reintenta una vez. Lo que guarda no se repite, para no duplicarlo.
  const r=await ir().catch(async e=>{if(e?.name==='AbortError')throw e;if(method==='GET'&&navigator.onLine!==false){await new Promise(x=>setTimeout(x,700));try{return await ir();}catch{}}throw new TypeError('No hay conexión. Revisa tu internet e intenta de nuevo.');});
  if(r.status===401){mostrarAcceso('Tu sesión terminó. Vuelve a entrar.');}
  if(r.status===402)r.clone().json().then(d=>{if(d?.sinPlan)mostrarPlan();}).catch(()=>{});
  return r;
 }
 return fetchOriginal(input,init);
};

// Sello oficial NuTraining (tres órbitas y el monograma), con el color del texto que lo rodea.
const SELLO='<svg viewBox="0 0 1000 1000" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="5" vector-effect="non-scaling-stroke"><ellipse cx="462" cy="494" rx="430" ry="285" transform="rotate(40 462 494)"/><ellipse cx="482" cy="474" rx="360" ry="285" transform="rotate(75 482 474)"/><ellipse cx="582" cy="529" rx="395" ry="280" transform="rotate(50 582 529)"/></g><g fill="currentColor"><path d="M320 370H360L520 522V584L365 444V600H320Z"/><path d="M445 370H680L659 406H577V630H565L530 596V406H468Z"/></g></svg>';
const caja=document.getElementById('nt-acceso');
// nutraining.cl/app/#crear abre directo el formulario de cuenta nueva (lo usa la página de inicio).
// nutraining.cl/app/?alumno (o #alumno) abre el acceso a la apps (lo usa la invitación del entrenador).
// Sin indicación (y sin un acceso recordado en este equipo) se muestra primero «¿Cómo quieres entrar?».
const pideAlumno=/(^|[?&])alumno(=|&|$)/.test(location.search.slice(1))||location.hash==='#alumno';
let recordado='';try{recordado=localStorage.getItem('nt-acceso-perfil')||'';}catch{}
{const p=new URLSearchParams(location.search).get('plan');if(/^(mensual|trimestral|anual)$/.test(p||''))try{localStorage.setItem('nt-plan',p);}catch{}}
let modo=location.hash==='#crear'?'crear':pideAlumno||recordado?'entrar':'elegir';
// ?alumno&codigo=ABC234 viene del enlace que comparte el profesional: se recuerda hasta que el alumno pide unirse.
let codigoPro='',conQuien='';
{const c=(new URLSearchParams(location.search).get('codigo')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);if(c.length===6){try{localStorage.setItem('nt-codigo',c);}catch{}codigoPro=c;modo='crear';}else if(pideAlumno)try{codigoPro=localStorage.getItem('nt-codigo')||'';}catch{}}
let publico=pideAlumno||codigoPro||(location.hash!=='#crear'&&recordado==='alumno')?'alumno':'profesional';
// Enlace de un uso que llega por correo (#enlace=…). Se usa recién al tocar el botón: así no lo gastan los
// antivirus que abren los enlaces de los correos, y nadie entra a una cuenta sin darse cuenta.
let codigoEnlace='',avisoInicial='';
{const h=new URLSearchParams(location.hash.slice(1));codigoEnlace=h.get('enlace')||'';
 if(codigoEnlace){modo='abrir';publico=h.get('pro')?'profesional':'alumno';}
 else if(h.get('error')||h.get('error_code')){modo='enlace';avisoInicial='Ese enlace venció o ya se usó. Pide otro.';}
 if(codigoEnlace||avisoInicial)history.replaceState(null,'',location.pathname+location.search);}
if(modo==='crear'||location.hash==='#alumno')history.replaceState(null,'',location.pathname+location.search);
// Crear cuenta profesional va en dos pasos: tu acceso, y sobre ti (todo opcional). La clave queda solo en memoria.
let paso=1,cuenta={correo:'',clave:''};
const SIN_CLAVE=['olvido','enlace','abrir'];
// Google aparece solo cuando está activado en Supabase (Authentication → Providers).
const GOOGLE='<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
let googleActivo=false;
async function revisarGoogle(){try{const r=await fetchOriginal(CONFIG.supabaseUrl+'/auth/v1/settings',{headers:{apikey:CONFIG.anonKey}});if(!r.ok||(await r.json()).external?.google!==true)return;}catch{return;}
 googleActivo=true;const c=caja.querySelector('#nt-correo'),k=caja.querySelector('#nt-clave');
 // Si la persona ya está escribiendo no se le mueve el formulario.
 if(!caja.hidden&&publico==='profesional'&&(modo==='entrar'||modo==='crear')&&!c?.value&&!k?.value&&!caja.querySelector('.nt-acceso-aviso')?.textContent)pintarAcceso();}
// La puerta por la que se entra decide qué ve quien es profesional y alumno a la vez.
const recordarPuerta=()=>{try{localStorage.setItem('nt-perfil-activo',publico==='alumno'?'alumno':'profesional');}catch{}};
// reenviar: correo al que se puede volver a mandar la confirmación (después de registrarse o si falta confirmar).
function pintarAcceso(aviso='',error=false,reenviar=''){
 const alumno=publico==='alumno';
 // [texto del botón, título, bajada]
 const titulos={entrar:['Entrar',alumno?'Entrar a mi entrenamiento':'Entrar a tu consulta',alumno?'Usa el correo que le diste a tu profesional.':'Usa el correo y la contraseña de tu cuenta.'],crear:['Crear cuenta',alumno?'Crear mi cuenta':paso===2?'Cuéntanos de ti':'Crea tu cuenta',alumno?(conQuien?`Te vas a unir a ${escapar(conQuien)}.`:'Si tu profesional ya te invitó, usa el correo que le diste.'):paso===2?'Es opcional. Lo puedes completar o cambiar después.':'7 días con todo incluido, sin tarjeta.'],enlace:['Enviar enlace','Entrar con un enlace',alumno?'Te enviamos un correo con un botón para entrar, sin contraseña. Usa el correo que le diste a tu profesional.':'Te enviamos un correo con un enlace para entrar, sin contraseña.'],abrir:[alumno?'Entrar a mi plan':'Entrar a mi consulta',alumno?'Tu plan está listo':'Tu consulta está lista','Toca el botón para entrar. El enlace sirve una vez.'],olvido:['Enviar enlace','Recuperar contraseña',alumno?'Te enviamos un enlace a tu correo. Si no te llega, pídele a tu profesional una contraseña temporal: la cambias al entrar.':'Te enviamos un enlace a tu correo para crear una nueva.'],nueva:['Guardar contraseña','Nueva contraseña','Escribe tu nueva contraseña, de al menos 8 caracteres.'],temporal:['Guardar y entrar','Crea tu contraseña','Entraste con una contraseña temporal. Elige una propia que recuerdes, de al menos 8 caracteres.']};
 const elegir=modo==='elegir',conGoogle=googleActivo&&!alumno&&(modo==='entrar'||modo==='crear'&&paso===1);
 const [boton,titulo,sub]=titulos[modo]||[],crearPro=modo==='crear'&&!alumno,dos=crearPro&&paso===2;
 caja.dataset.publico=elegir?'':publico;caja.dataset.modo=modo;
 const lema=elegir?['Nutrición y entrenamiento para cada persona.',[['users','Para alumnos y para profesionales'],['smartphone','Funciona en el celular y en el computador'],['lock','Cada persona ve solo lo suyo']]]:alumno?['Tu entrenamiento de cada semana, siempre al día.',[['calendar-days','Tus sesiones de la semana, día por día'],['play','El video de cada ejercicio'],['refresh-cw','Se actualiza sola cuando tu profesional cambia algo']]]
  :['La evaluación, la pauta y el entrenamiento de cada alumno.',[['clipboard-list','Evaluación antropométrica y pauta de alimentación'],['dumbbell','Programas de entrenamiento y seguimiento'],['lock','Datos privados de cada profesional']]];
 caja.innerHTML=`<div class="nt-acceso-marco">
  <aside class="nt-acceso-panel">
   <button type="button" class="nt-acceso-logo" data-elegir aria-label="NuTraining: elegir cómo entrar (alumno o profesional)"><span class="nt-acceso-sello">${SELLO}</span><span class="nt-acceso-nombre">NuTraining</span></button>
   <p class="nt-acceso-caption">Nutrición + entrenamiento</p>
   <div class="nt-acceso-lema">
    <h2>${lema[0]}</h2>
    <ul>${lema[1].map(([n,t])=>`<li>${icon(n,{size:20})}${t}</li>`).join('')}</ul>
   </div>
   <p class="nt-acceso-pie"><a href="../">Conoce NuTraining · nutraining.cl</a></p>
  </aside>
  <div class="nt-acceso-principal" role="main">
   <span class="nt-acceso-fondo" aria-hidden="true">${SELLO}</span>
   ${elegir?`<section class="nt-acceso-elegir" aria-labelledby="nt-elegir-titulo">
    <h1 id="nt-elegir-titulo">¿Cómo quieres entrar?</h1>
    <p class="nt-acceso-sub">${aviso||'Elige tu acceso. Para cambiarlo después, toca el logo.'}</p>
    <div class="nt-elegir-opciones">
     <button type="button" class="nt-elegir es-alumno" data-publico="alumno"><span class="nt-elegir-icono">${icon('dumbbell',{size:26})}</span><span class="nt-elegir-texto"><b>Soy alumno</b><small>Veo mi entrenamiento y mi alimentación, y le escribo a mi profesional.</small></span><span class="nt-elegir-flecha">${icon('arrow-right',{size:20})}</span></button>
     <button type="button" class="nt-elegir es-pro" data-publico="profesional"><span class="nt-elegir-icono">${icon('clipboard-list',{size:26})}</span><span class="nt-elegir-texto"><b>Soy profesional</b><small>Entro a mi consulta: pacientes, pautas y programas.</small></span><span class="nt-elegir-flecha">${icon('arrow-right',{size:20})}</span></button>
    </div>
    <button type="button" class="nt-acceso-instalar" data-instalar hidden>${icon('download',{size:18})}<span><b>Instala NuTraining en tu celular</b><small>Queda el ícono en tu pantalla de inicio, como una app.</small></span></button>
   </section>`:`<form class="nt-acceso-caja" novalidate>
    ${['entrar','crear','olvido','enlace'].includes(modo)?`<button type="button" class="nt-acceso-cambiar" data-elegir>${icon('chevron-left',{size:16})}${alumno?'Acceso alumnos':'Acceso profesional'} · cambiar</button>`:''}
    ${crearPro?`<ol class="nt-pasos"><li ${dos?'class="es-listo"':'aria-current="step"'}>Tu acceso</li><li ${dos?'aria-current="step"':''}>Sobre ti</li></ol>`:''}
    ${modo==='crear'&&alumno?'<ol class="nt-pasos"><li aria-current="step">1. Tu cuenta</li><li>2. Tu profesional</li><li>3. Tu plan</li></ol>':''}
    <h1>${titulo}</h1><p class="nt-acceso-sub">${sub}</p>
    ${modo==='crear'&&alumno?'<label for="nt-nombre">Nombre y apellido</label><input id="nt-nombre" autocomplete="name" maxlength="80" required>':''}
    ${dos?`<label for="nt-nombre">Tu nombre</label><input id="nt-nombre" autocomplete="name" maxlength="80" placeholder="Como quieres que te vean">
    <fieldset><legend>Tu profesión</legend><div class="nt-elige es-dos">${PROFESIONES.map(x=>`<label><input type="radio" name="nt-profesion" value="${x.id}">${x.nombre}</label>`).join('')}</div></fieldset>
    <fieldset><legend>Cómo atiendes</legend><div class="nt-elige"><label><input type="radio" name="nt-modo" value="agenda">${icon('calendar-days',{size:20})}Con agenda, reservan una hora</label><label><input type="radio" name="nt-modo" value="linea">${icon('smartphone',{size:20})}Solo planes en línea, sin agenda</label></div></fieldset>`:''}
    ${conGoogle?`<button type="button" class="nt-acceso-otro" data-google>${GOOGLE}Continuar con Google</button><p class="nt-acceso-o">o con tu correo</p>`:''}
    ${!dos&&modo!=='nueva'&&modo!=='temporal'&&modo!=='abrir'?'<label for="nt-correo">Correo</label><input id="nt-correo" type="email" autocomplete="email" placeholder="nombre@correo.cl" required>':''}
    ${!dos&&!SIN_CLAVE.includes(modo)?`<label for="nt-clave">Contraseña</label><span class="nt-clave-caja"><input id="nt-clave" type="password" minlength="8" autocomplete="${modo==='entrar'?'current-password':'new-password'}" ${modo==='crear'?'aria-describedby="nt-clave-ayuda"':''} required><button type="button" class="nt-clave-ver" aria-pressed="false" aria-label="Mostrar la contraseña">Ver</button></span>${modo==='crear'?'<p class="nt-clave-ayuda" id="nt-clave-ayuda">Al menos 8 caracteres.</p>':''}`:''}
    ${modo==='nueva'||modo==='temporal'?'<label for="nt-clave2">Repite la contraseña</label><input id="nt-clave2" type="password" minlength="8" autocomplete="new-password" required>':''}
    <button class="primary" type="submit">${crearPro&&!dos?'Continuar':boton}${icon('arrow-right',{size:16})}</button>
    ${modo==='entrar'?`<button type="button" class="nt-acceso-otro" data-modo="enlace">${icon('mail',{size:16})}Recibir un enlace por correo</button>`:''}
    <p class="nt-acceso-aviso${error?' error':''}" role="status">${aviso}</p>
    ${reenviar?`<p class="nt-acceso-reenviar">¿No te llegó? Revisa spam o <button type="button" data-reenviar="${reenviar.replace(/[&<>"']/g,'')}">reenvía el correo</button>.</p>`:''}
    <div class="nt-acceso-links">${dos?'<button type="button" data-paso="1">Volver</button><button type="button" data-omitir>Omitir y crear cuenta</button>':modo==='entrar'?'<button type="button" data-modo="crear">Crear cuenta</button><button type="button" data-modo="olvido">¿Olvidaste tu contraseña?</button>':modo==='nueva'||modo==='abrir'?'':modo==='temporal'?'<button type="button" data-salir>Salir</button>':`<button type="button" data-modo="entrar">${modo==='enlace'?'Entrar con contraseña':'Ya tengo cuenta'}</button>`}</div>
    ${modo==='entrar'&&!alumno?'<p class="nt-acceso-alumno">¿Eres alumno? <button type="button" data-soy-alumno>Ir al acceso a la apps</button></p>':''}
    ${modo==='crear'?(alumno?'<p class="nt-acceso-legal">Es gratis. Tu profesional ve solo lo que registras en tu plan.</p>':'<p class="nt-acceso-legal">Al crear tu cuenta aceptas que NuTraining guarde los datos de tus alumnos para prestarte el servicio. Tú eres responsable de contar con su consentimiento.</p>'):''}
   </form>`}
  </div>
 </div>`;
 // Correo que el alumno escribió en la página de inicio (se pasa por sessionStorage, nunca en la dirección).
 let previo=reenviar;if(!previo)try{previo=sessionStorage.getItem('nt-correo-alumno')||'';sessionStorage.removeItem('nt-correo-alumno');}catch{}
 const ins=caja.querySelector('[data-instalar]');if(ins)ins.hidden=!puedeInstalar();
 const campo=caja.querySelector('#nt-correo');
 if(previo&&campo&&!campo.value){campo.value=previo;caja.querySelector('#nt-clave')?.focus();}else if(dos)caja.querySelector('#nt-nombre').focus({preventScroll:true});else (caja.querySelector('input')||caja.querySelector('.nt-elegir'))?.focus({preventScroll:true});
}
// Cambio de pantalla con transición suave (si el navegador la tiene y la persona no pidió menos movimiento).
const quieta=matchMedia('(prefers-reduced-motion: reduce)');
function transicion(fn){if(document.startViewTransition&&!quieta.matches)document.startViewTransition(fn);else fn();}
const volverA=()=>location.origin+location.pathname+(publico==='alumno'?'?alumno':'');
alCambiarInstalar(()=>{const ins=caja.querySelector('[data-instalar]');if(ins)ins.hidden=!puedeInstalar();});
caja.addEventListener('click',async e=>{
 if(e.target.closest('[data-instalar]')){await instalar();return;}
 const r=e.target.closest('[data-reenviar]');
 if(r){r.disabled=true;const {error}=await sb.auth.resend({type:'signup',email:r.dataset.reenviar,options:{emailRedirectTo:volverA()}});
  const p=caja.querySelector('.nt-acceso-aviso');p.textContent=error?traducir(error):'Listo: te reenviamos el correo a '+r.dataset.reenviar+'.';p.classList.toggle('error',!!error);r.disabled=false;return;}
 const ver=e.target.closest('.nt-clave-ver');if(ver){const i=caja.querySelector('#nt-clave'),v=i.type==='password';i.type=v?'text':'password';ver.textContent=v?'Ocultar':'Ver';ver.setAttribute('aria-pressed',v);ver.setAttribute('aria-label',v?'Ocultar la contraseña':'Mostrar la contraseña');return;}
 if(e.target.closest('[data-paso]')){paso=1;transicion(()=>{pintarAcceso();caja.querySelector('#nt-correo').value=cuenta.correo;});return;}
 if(e.target.closest('[data-omitir]')){caja.querySelector('form').reset();caja.querySelector('form').requestSubmit();return;}
 if(e.target.closest('[data-salir]')){await sb.auth.signOut();return;}
 if(e.target.closest('button[data-elegir]')){if(modo==='nueva'||modo==='temporal')return;modo='elegir';transicion(()=>pintarAcceso());return;}
 if(e.target.closest('[data-soy-alumno]')){publico='alumno';modo='entrar';transicion(()=>pintarAcceso());return;}
 const g=e.target.closest('[data-google]');
 if(g){g.disabled=true;recordarPuerta();const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:volverA()}});if(error){g.disabled=false;const p=caja.querySelector('.nt-acceso-aviso');p.textContent=traducir(error);p.classList.add('error');}return;}
 const p=e.target.closest('button.nt-elegir[data-publico]');if(p){publico=p.dataset.publico;modo='entrar';try{localStorage.setItem('nt-acceso-perfil',publico);}catch{}transicion(()=>pintarAcceso());return;}
 const b=e.target.closest('button[data-modo]');if(!b)return;const escrito=caja.querySelector('#nt-correo')?.value.trim()||'';modo=b.dataset.modo;paso=1;cuenta={correo:'',clave:''};transicion(()=>{pintarAcceso();const c=caja.querySelector('#nt-correo');if(c&&escrito)c.value=escrito;});});
caja.addEventListener('submit',async e=>{
 e.preventDefault();
 const dos=modo==='crear'&&publico==='profesional'&&paso===2;
 const correo=dos?cuenta.correo:caja.querySelector('#nt-correo')?.value.trim(),clave=dos?cuenta.clave:caja.querySelector('#nt-clave')?.value||'',boton=caja.querySelector('button.primary');
 const aviso=(t,err=true)=>{const p=caja.querySelector('.nt-acceso-aviso');p.textContent=t;p.classList.toggle('error',err);};
 if(modo!=='nueva'&&modo!=='temporal'&&modo!=='abrir'&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo||''))return aviso('Escribe un correo válido.');
 if(!SIN_CLAVE.includes(modo)&&clave.length<8)return aviso('La contraseña debe tener al menos 8 caracteres.');
 if((modo==='nueva'||modo==='temporal')&&clave!==caja.querySelector('#nt-clave2')?.value)return aviso('Las dos contraseñas no coinciden.');
 if(modo==='crear'&&publico==='profesional'&&!dos){cuenta={correo,clave};paso=2;transicion(()=>pintarAcceso());return;}
 const elegido=n=>caja.querySelector(`[name=${n}]:checked`)?.value||'',inicio=dos?{nombre:caja.querySelector('#nt-nombre').value.trim(),profesion:elegido('nt-profesion'),sin_agenda:elegido('nt-modo')==='linea'}:{};
 const nombreAl=modo==='crear'&&publico==='alumno'?caja.querySelector('#nt-nombre').value.replace(/\s+/g,' ').trim():'';if(modo==='crear'&&publico==='alumno'&&nombreAl.length<2)return aviso('Escribe tu nombre y apellido.');
 boton.disabled=true;
 if(['entrar','crear','enlace','abrir'].includes(modo))recordarPuerta();
 try{
  if(modo==='abrir'){modo='entrar';const {error}=await sb.auth.verifyOtp({token_hash:codigoEnlace,type:'email'});if(error){modo='enlace';pintarAcceso('Ese enlace venció o ya se usó. Escribe tu correo y te enviamos otro.',true);}return;}
  if(modo==='enlace'){await enviarEnlace(correo);pintarAcceso('Si ese correo tiene acceso, te llegará un enlace en un momento. Revisa también spam.');caja.querySelector('#nt-correo').value=correo;return;}
  if(modo==='entrar'){let {error}=await sb.auth.signInWithPassword({email:correo,password:clave});
   if(error&&/email not confirmed/i.test(String(error.message||''))){const act=await activar(correo);
    if(act.ok)({error}=await sb.auth.signInWithPassword({email:correo,password:clave}));
    }
   if(error)throw error;}
  if(modo==='crear'&&publico==='alumno'){const r=await activar(correo,clave);
   if(r.accion==='creada'){const {error}=await sb.auth.signInWithPassword({email:correo,password:clave});if(error)throw error;return;}
   // Sin invitación: confirma su correo y después pide unirse con el código de su profesional (alumno.js).
   if(r.error==='ya-existe'){modo='entrar';pintarAcceso('Ese correo ya tiene cuenta. Entra con tu contraseña o toca «Recibir un enlace por correo».',false,correo);return;}}
  if(modo==='crear'){const {data,error}=await sb.auth.signUp({email:correo,password:clave,options:{emailRedirectTo:volverA(),data:publico==='alumno'?{rol:'alumno',nombre:nombreAl,...(codigoPro?{codigo:codigoPro}:{})}:inicio}});if(error)throw error;cuenta={correo:'',clave:''};paso=1;if(!data.session){modo='entrar';pintarAcceso('Te enviamos un correo a '+correo+'. Ábrelo y toca «Confirmar»: '+(publico==='alumno'?'entras y te unes a tu profesional.':'entrarás directo.'),false,correo);return;}}
  if(modo==='olvido'){const {error}=await sb.auth.resetPasswordForEmail(correo,{redirectTo:location.origin+location.pathname});if(error)throw error;modo='entrar';pintarAcceso('Si ese correo tiene cuenta, te llegará un enlace para crear una nueva contraseña.',false);return;}
  if(modo==='nueva'||modo==='temporal'){const {error}=await sb.auth.updateUser({password:clave,data:{clave_temporal:false}});if(error)throw error;modo='entrar';const {data:{session}}=await sb.auth.getSession();if(session)abrirApp(session);}
 }catch(err){if(/email not confirmed/i.test(String(err?.message||''))){pintarAcceso(traducir(err),true,correo);return;}aviso(traducir(err));}
 finally{boton.disabled=false;}
});
// La respuesta es la misma exista o no la cuenta: no se revela qué correos están registrados.
async function enviarEnlace(email){
 if(publico==='alumno'){const r=await fetchOriginal(CONFIG.api+'/api/publico/alumno-enlace',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||'No se pudo enviar el enlace. Intenta de nuevo.');return;}
 const {error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:volverA()}});if(error&&!/signups? not allowed|user not found/i.test(error.message||''))throw error;
}
// Alumnos invitados por su profesional: su cuenta se activa sin esperar el correo de confirmación.
async function activar(email,clave){
 try{const r=await fetchOriginal(CONFIG.api+'/api/publico/alumno-activar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(clave?{email,clave}:{email})});
  const d=await r.json().catch(()=>({}));return {...d,ok:r.ok};}catch{return {ok:false};}
}
const escapar=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
if(codigoPro)fetchOriginal(CONFIG.api+'/api/publico/codigo/'+codigoPro).then(r=>r.ok?r.json():null).then(d=>{if(!d){if(modo==='crear'&&!caja.hidden)caja.querySelector('.nt-acceso-aviso').textContent='Ese código no existe. Crea tu cuenta igual y pídele el código correcto a tu profesional.';return;}conQuien=d.profesional;const p=caja.querySelector('.nt-acceso-sub');if(p&&modo==='crear'&&publico==='alumno')p.textContent=`Te vas a unir a ${conQuien}.`;}).catch(()=>{});
function traducir(err){
 const m=String(err?.message||'');
 if(/invalid login credentials/i.test(m))return 'Correo o contraseña incorrectos.';
 if(/email not confirmed/i.test(m))return 'Falta confirmar tu correo. Revisa tu bandeja de entrada (y la de spam).';
 if(/already registered|already exists/i.test(m))return 'Ese correo ya tiene cuenta. Entra o recupera tu contraseña.';
 if(/rate limit|too many/i.test(m))return 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.';
 if(/different from the old/i.test(m))return 'Elige una contraseña distinta a la anterior.';
 if(/password/i.test(m)&&/(weak|short|characters)/i.test(m))return 'Esa contraseña es muy débil. Usa al menos 8 caracteres.';
 if(/fetch|network/i.test(m))return 'No hay conexión. Revisa tu internet e intenta de nuevo.';
 return m||'No se pudo completar. Intenta de nuevo.';
}
function mostrarAcceso(aviso=''){document.body.classList.add('nt-sin-sesion');caja.hidden=false;if(!caja.firstChild||aviso)pintarAcceso(aviso,!!aviso);root.classList.remove('nt-booting');
 // Mientras el profesional escribe su clave, se adelanta la descarga de su espacio.
 if(publico!=='alumno'){const ir=()=>precargarPro();'requestIdleCallback' in window?requestIdleCallback(ir,{timeout:2500}):setTimeout(ir,1200);}}

// Módulos del espacio profesional: se descargan en paralelo (sin ejecutarse) para que, al entrar,
// la consulta aparezca de una vez y no se vea la interfaz a medio armar.
const MODULOS_PRO=['app.js','program-studio.js','patient-picker.js','theme-toggle.js','brand-system.js','web-ui.js','dates.js','portion-balance.js','calzar.js','repartir-ui.js','listas.js','core.js','program-ui.js','workspace-data.js','anthropometry.js','patients-ui.js','anthro-ui.js','excel.js','client-document.js','exercise-links.js','exercise-library.js','program-model.js','file-download.js','exercise-taxonomy.js','brand-mark.js','nutrition-brand.js','patient-summary.js','program-pdf.js','program-brand.js','pdf-preview.js','alumnos-ui.js'];
// Celular en vertical: la página llega al borde del iPhone y la barra de abajo respeta su área segura.
{const vp=document.querySelector('meta[name=viewport]'),alto=matchMedia('(orientation:portrait)'),poner=()=>{vp.content='width=device-width,initial-scale=1'+(alto.matches?',viewport-fit=cover':'');};if(vp){poner();alto.addEventListener('change',poner);}
 // Con el teclado abierto se esconde la barra de secciones.
 const v=window.visualViewport;let mayor=0,ancho=0;if(v){const mirar=()=>{if(v.scale>1.05)return;if(ancho!==innerWidth){ancho=innerWidth;mayor=0;}mayor=Math.max(mayor,v.height);const e=document.activeElement;document.documentElement.classList.toggle('nm-teclado',mayor-v.height>140&&!!e?.matches('input,textarea,select,[contenteditable]'));};v.addEventListener('resize',mirar);document.addEventListener('focusout',()=>setTimeout(mirar,250));mirar();}}
let precargado=false;
function precargarPro(){
 if(precargado)return;precargado=true;
 for(const m of MODULOS_PRO){const l=document.createElement('link');l.rel='modulepreload';l.href=m;document.head.append(l);}
}
// Errores de la página: se avisan al servidor (máximo 10 por visita, sin repetir el mismo) para verlos en Administración.
let reportando=false;
function reportarErrores(rol){
 if(reportando)return;reportando=true;
 const vistos=new Set();let enviados=0;
 const enviar=(mensaje,detalle)=>{const m=String(mensaje||'').slice(0,500);if(!m||/ResizeObserver loop|Script error\.?$|AbortError|Load failed|Failed to fetch|NetworkError|No hay conexión/i.test(m))return;
  const clave=m+'|'+String(detalle||'').split('\n')[0];if(vistos.has(clave)||enviados>=10)return;vistos.add(clave);enviados++;
  fetch('/api/errores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mensaje:m,detalle:String(detalle||'').slice(0,2000),ruta:(location.pathname+location.search).slice(0,200)+(rol==='alumno'?'':' · '+(document.querySelector('.office-rail nav button.active')?.textContent.trim()||''))})}).catch(()=>{});};
 addEventListener('error',e=>{if(e.error||e.message)enviar(e.message||String(e.error),e.error?.stack||`${e.filename||''}:${e.lineno||''}:${e.colno||''}`);});
 addEventListener('unhandledrejection',e=>{const r=e.reason;
  // Una animación entre pantallas que se corta al navegar rápido no es una falla.
  if(/^(Transition was|Skipped ViewTransition)/i.test(r?.message||'')){e.preventDefault();return;}
  enviar(r?.message||String(r),r?.stack||'');});
}
// Terminó la prueba o el plan: se eligen los planes antes de entrar.
let enPlan=false;
async function mostrarPlan(s){
 if(enPlan)return;enPlan=true;modo='plan';
 if(!s)try{s=(await(await fetch('/api/suscripcion')).json()).suscripcion;}catch{enPlan=false;return;}
 const {pantallaPlan}=await import('./planes-ui.js');document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 document.body.classList.add('nt-sin-sesion');caja.hidden=false;caja.dataset.modo='plan';root.classList.remove('nt-booting');
 pantallaPlan(caja,s,{salir:()=>sb.auth.signOut(),respaldo:async()=>{const {crearRespaldo}=await import('./respaldo-web.js'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(await crearRespaldo())],{type:'application/json'}));a.download=`respaldo-nutraining-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);}});
}
let abierta=false;
async function abrirApp(session){
 if(abierta)return;abierta=true;
 // Oculta todo (queda el anillo de carga) hasta que la vista final esté lista.
 root.classList.add('nt-booting');
 document.body.classList.remove('nt-sin-sesion');caja.hidden=true;
 if(publico!=='alumno')precargarPro();
 window.ntCuenta={email:session.user.email,datos:session.user.user_metadata||{}};
 // ¿Profesional o alumno? Lo decide la API (el alumno nunca carga el espacio profesional).
 // Mientras responde, se adelantan los módulos del último perfil usado en este equipo.
 try{precargar(localStorage.getItem('nt-acceso-perfil'));}catch{}
 let rol='profesional';
 try{const r=await fetch('/api/cuenta');if(r.ok){const c=await r.json();rol=c.rol||'profesional';
  // Cuenta creada por su entrenador con contraseña temporal: primero elige una propia.
  if(c.claveTemporal){abierta=false;modo='temporal';if(rol==='alumno')publico='alumno';mostrarAcceso();pintarAcceso();return;}
  window.ntCuenta.tambienAlumno=!!c.tambienAlumno;window.ntCuenta.tambienProfesional=!!c.tambienProfesional;window.ntCuenta.admin=!!c.admin;window.ntCuenta.perfil=c.perfil||null;window.ntCuenta.organizacion=c.organizacion||null;window.ntCuenta.suscripcion=c.suscripcion||null;
  if(rol!=='alumno'&&c.suscripcion&&!c.suscripcion.acceso){await mostrarPlan(c.suscripcion);return;}}}catch(e){console.warn('Cuenta:',e);}
 reportarErrores(rol);
 precargar(rol==='alumno'?'alumno':'profesional');
 try{localStorage.setItem('nt-acceso-perfil',rol==='alumno'?'alumno':'profesional');}catch{}
 if(rol==='alumno'){
  root.classList.add('nt-alumno');
  try{const {iniciarAlumno}=await import('./alumno.js');await iniciarAlumno(session);import('./recorrido.js').then(m=>{if(m.esDemo())m.recorridoDemo('alumno');}).catch(e=>console.error(e));}
  catch(e){console.error(e);document.getElementById('nt-alumno').textContent='No se pudo abrir tu entrenamiento. Recarga la página.';}
  finally{root.classList.remove('nt-booting');}
  return;
 }
 const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';document.head.append(s);
 try{
  await import('./app.js');
  await import('./program-studio.js');
  import('./navegacion.js').then(m=>m.iniciarNavegacion()).catch(e=>console.error(e));
  await import('./patient-picker.js');
  await import('./theme-toggle.js');
  await import('./brand-system.js');
  await import('./web-ui.js');
  import('./recorrido.js').then(m=>{if(m.esDemo())m.recorridoDemo('profesional');}).catch(e=>console.error(e));
 }catch(e){console.error(e);const n=document.getElementById('notice');if(n)n.textContent='No se pudo abrir NuTraining. Recarga la página.';}
 finally{root.classList.remove('nt-booting');}
}

sb.auth.onAuthStateChange((evento,session)=>{
 if(evento==='PASSWORD_RECOVERY'){modo='nueva';mostrarAcceso();pintarAcceso();return;}
 if(evento==='SIGNED_OUT'){location.reload();return;}
 if(session&&modo!=='nueva'&&modo!=='temporal'&&modo!=='abrir')abrirApp(session);
});
const {data:{session}}=await sb.auth.getSession();
if(modo==='abrir')mostrarAcceso();else if(session&&!location.hash.includes('type=recovery'))abrirApp(session);else if(!session)mostrarAcceso(avisoInicial);
if(!session)revisarGoogle();
