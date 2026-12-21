// Versión web: inicio de sesión con Supabase Auth y luego la app completa, que habla con la API
// (Supabase Edge Function) llevando la sesión de la persona en cada pedido.
import {CONFIG} from './config.js';
// Versión empaquetada: un solo archivo en vez de ~10 en cadena (la página de acceso aparece antes).
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.49.4/es2022/supabase-js.bundle.mjs';
import {icon} from './icons.js';
import {puedeInstalar,instalar,alCambiar as alCambiarInstalar} from './instalar.js';

const root=document.documentElement;
const sb=createClient(CONFIG.supabaseUrl,CONFIG.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
window.ntSupabase=sb;

// Todo pedido a /api/... va a la API con la sesión.
const fetchOriginal=window.fetch.bind(window);
function perfilElegido(){try{return localStorage.getItem('nt-perfil-activo')||'';}catch{return '';}}
// Cambia entre la consulta y el plan de alumno (solo para quien es las dos cosas).
window.ntCambiarPerfil=p=>{try{localStorage.setItem('nt-perfil-activo',p);}catch{}location.replace(location.pathname+(p==='alumno'?'?alumno':''));};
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
  if(perfilElegido()==='alumno')headers.set('x-nt-perfil','alumno');
  const r=await fetchOriginal(CONFIG.api+raw,{...init,method:init.method||(input instanceof Request?input.method:'GET'),headers});
  if(r.status===401){mostrarAcceso('Tu sesión terminó. Vuelve a entrar.');}
  // Plan vencido mientras se usaba la app: se muestra «Activa tu plan» (la API ya no entrega datos).
  if(r.status===402&&modo!=='plan'&&!raw.startsWith('/api/suscripcion/'))r.clone().json().then(d=>{if(d?.sinPlan)mostrarPlan();}).catch(()=>{});
  return r;
 }
 return fetchOriginal(input,init);
};

// Sello oficial NuTraining (tres órbitas y el monograma), con el color del texto que lo rodea.
const SELLO='<svg viewBox="0 0 1000 1000" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="5" vector-effect="non-scaling-stroke"><ellipse cx="462" cy="494" rx="430" ry="285" transform="rotate(40 462 494)"/><ellipse cx="482" cy="474" rx="360" ry="285" transform="rotate(75 482 474)"/><ellipse cx="582" cy="529" rx="395" ry="280" transform="rotate(50 582 529)"/></g><g fill="currentColor"><path d="M320 370H360L520 522V584L365 444V600H320Z"/><path d="M445 370H680L659 406H577V630H565L530 596V406H468Z"/></g></svg>';
const caja=document.getElementById('nt-acceso');
// nutraining.cl/app/#crear abre directo el formulario de cuenta nueva (lo usa la página de inicio).
// nutraining.cl/app/?alumno (o #alumno) abre el acceso de alumnos (lo usa la invitación del entrenador).
// Sin indicación (y sin un acceso recordado en este equipo) se muestra primero «¿Cómo quieres entrar?».
const pideAlumno=/(^|[?&])alumno(=|&|$)/.test(location.search.slice(1))||location.hash==='#alumno';
let recordado='';try{recordado=localStorage.getItem('nt-acceso-perfil')||'';}catch{}
let modo=location.hash==='#crear'?'crear':pideAlumno||recordado?'entrar':'elegir';
let publico=pideAlumno||(location.hash!=='#crear'&&recordado==='alumno')?'alumno':'profesional';
if(modo==='crear'||location.hash==='#alumno')history.replaceState(null,'',location.pathname+location.search);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const botonVer=`<button type="button" class="nt-ver-clave" data-ver-clave aria-label="Mostrar contraseña" aria-pressed="false">${icon('eye',{size:18})}</button>`;
// Registro del profesional en tres pasos, siempre a la vista: cuenta, correo, plan.
function pasos(n){
 return `<ol class="nt-pasos" aria-label="Paso ${n} de 3">${['Tu cuenta','Confirma tu correo','Activa tu plan'].map((t,i)=>`<li class="${i+1<n?'hecho':i+1===n?'actual':''}"${i+1===n?' aria-current="step"':''}><span>${i+1<n?icon('check',{size:12}):i+1}</span>${t}</li>`).join('')}</ol>`;
}
const pesos=n=>'$'+Number(n).toLocaleString('es-CL');
// Después de registrarse: revisar el correo (si Supabase pide confirmarlo).
function pantallaRevisa(correo,aviso,error){
 return `<section class="nt-acceso-caja" aria-labelledby="nt-revisa-titulo">
  ${publico==='alumno'?'':pasos(2)}
  <span class="nt-acceso-icono">${icon('mail',{size:26})}</span>
  <h1 id="nt-revisa-titulo">Revisa tu correo</h1>
  <p class="nt-acceso-sub">Te enviamos un enlace a <b>${esc(correo)}</b>. Ábrelo y toca «Confirmar mi correo»: entrarás directo${publico==='alumno'?'':' a activar tu plan'}.</p>
  <p class="nt-acceso-aviso${error?' error':''}" role="status">${esc(aviso)}</p>
  <p class="nt-acceso-reenviar">¿No te llegó en un par de minutos? Revisa spam o <button type="button" data-reenviar="${esc(correo)}">reenvía el correo</button>.</p>
  <div class="nt-acceso-links"><button type="button" data-modo="entrar">Ya lo confirmé: entrar</button><button type="button" data-modo="crear">Usar otro correo</button></div>
 </section>`;
}
// Cuenta sin plan pagado (nueva o vencida): no entra a la consulta hasta pagar.
let plan=null;
function pantallaPlan(aviso,error){
 const s=plan?.suscripcion||{},vencido=s.estado==='activa'||s.estado==='cancelada';
 const incluye=[['users','Pacientes ilimitados, con su ficha y evolución'],['clipboard-list','Evaluación antropométrica y pauta de alimentación'],['dumbbell','Planificación de entrenamiento con videos'],['smartphone','App para tus alumnos, que se actualiza sola']];
 return `<section class="nt-acceso-caja nt-acceso-plan" aria-labelledby="nt-plan-titulo">
  ${vencido?'':pasos(3)}
  <span class="nt-acceso-eyebrow">${vencido?'TU PLAN':'ÚLTIMO PASO'}</span>
  <h1 id="nt-plan-titulo">${vencido?'Tu plan está vencido':'Activa tu plan'}</h1>
  <p class="nt-acceso-sub">${vencido?'Tus pacientes y tus planes siguen guardados. Renueva el pago para seguir trabajando.':'Tu cuenta ya está creada. Activa el plan para empezar a planificar con tus pacientes.'}</p>
  <div class="nt-plan-tarjeta">
   <div class="nt-plan-precio">${s.precio?`<b>${pesos(s.precio)}</b><span>al mes</span>`:'<b>Plan profesional</b>'}</div>
   <ul>${incluye.map(([n,t])=>`<li>${icon(n,{size:16})}${t}</li>`).join('')}</ul>
  </div>
  ${s.pagoEnLinea?`<button type="button" class="primary" data-pagar>${icon('credit-card',{size:16})}Pagar con Mercado Pago</button>
  <p class="nt-acceso-ayuda nt-plan-seguro">${icon('lock',{size:13})}Pago mensual en Mercado Pago. Cancelas cuando quieras.</p>`
  :`<a class="primary" href="mailto:hola@nutraining.cl?subject=${encodeURIComponent('Activar mi plan NuTraining')}">${icon('mail',{size:16})}Escríbenos para activarlo</a>
  <p class="nt-acceso-ayuda">Te respondemos en hola@nutraining.cl con los datos de pago y activamos tu cuenta.</p>`}
  <p class="nt-acceso-aviso${error?' error':''}" role="status">${esc(aviso)}</p>
  <div class="nt-acceso-links">${s.iniciado||!s.pagoEnLinea?'<button type="button" data-verificar>Ya pagué: revisar</button>':''}<button type="button" data-salir>Salir${plan?.email?' ('+esc(plan.email)+')':''}</button></div>
 </section>`;
}
async function mostrarPlan(aviso='',error=false){
 try{const r=await fetch('/api/cuenta');if(r.ok){const c=await r.json();plan={email:c.email,suscripcion:c.suscripcion};if(c.suscripcion?.acceso&&modo==='plan'){location.replace(location.pathname);return;}}}catch{}
 modo='plan';publico='profesional';abierta=false;mostrarAcceso();pintarAcceso(aviso,error);
}
// reenviar: correo al que se puede volver a mandar la confirmación (después de registrarse o si falta confirmar).
function pintarAcceso(aviso='',error=false,reenviar=''){
 const alumno=publico==='alumno';
 // [texto del botón, título, bajada]
 const titulos={entrar:['Entrar',alumno?'Entrar a mi entrenamiento':'Entrar a tu consulta',alumno?'Usa el correo que le diste a tu profesional.':'Usa el correo y la contraseña de tu cuenta.'],crear:['Crear cuenta',alumno?'Crear mi cuenta':'Crea tu cuenta',alumno?'Usa el mismo correo que le diste a tu profesional: así tu plan aparece solo.':'Toma menos de un minuto. Después confirmas tu correo y activas tu plan.'],olvido:['Enviar enlace','Recuperar contraseña',alumno?'Te enviamos un enlace a tu correo. Si no te llega, pídele a tu profesional una contraseña temporal: la cambias al entrar.':'Te enviamos un enlace a tu correo para crear una nueva.'],nueva:['Guardar contraseña','Nueva contraseña','Escribe tu nueva contraseña, de al menos 8 caracteres.'],temporal:['Guardar y entrar','Crea tu contraseña','Entraste con una contraseña temporal. Elige una propia que recuerdes, de al menos 8 caracteres.']};
 const elegir=modo==='elegir';
 const [boton,titulo,sub]=titulos[modo]||[];
 caja.dataset.publico=elegir?'':publico;caja.dataset.modo=modo;
 const lema=elegir?['Nutrición y entrenamiento, en un solo lugar.',[['users','Para alumnos y para profesionales'],['smartphone','Funciona en el celular y en el computador'],['lock','Cada persona ve solo lo suyo']]]:alumno?['Tu entrenamiento de cada semana, siempre al día.',[['calendar-days','Tus sesiones de la semana, día por día'],['play','El video de cada ejercicio'],['refresh-cw','Se actualiza sola cuando tu profesional cambia algo']]]
  :['La consulta completa de cada paciente, en un solo lugar.',[['clipboard-list','Evaluación antropométrica y pauta de alimentación'],['dumbbell','Programas de entrenamiento y seguimiento'],['lock','Datos privados de cada profesional']]];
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
   ${modo==='plan'?pantallaPlan(aviso,error):modo==='revisa'?pantallaRevisa(reenviar,aviso,error):elegir?`<section class="nt-acceso-elegir" aria-labelledby="nt-elegir-titulo">
    <span class="nt-acceso-eyebrow">BIENVENIDO A NUTRAINING</span>
    <h1 id="nt-elegir-titulo">¿Cómo quieres entrar?</h1>
    <p class="nt-acceso-sub">${aviso||'Elige tu acceso. Para cambiarlo después, toca el logo.'}</p>
    <div class="nt-elegir-opciones">
     <button type="button" class="nt-elegir es-alumno" data-publico="alumno"><span class="nt-elegir-icono">${icon('dumbbell',{size:26})}</span><span class="nt-elegir-texto"><b>Soy alumno</b><small>Veo mi entrenamiento y mi alimentación, y le escribo a mi profesional.</small></span><span class="nt-elegir-flecha">${icon('arrow-right',{size:20})}</span></button>
     <button type="button" class="nt-elegir es-pro" data-publico="profesional"><span class="nt-elegir-icono">${icon('clipboard-list',{size:26})}</span><span class="nt-elegir-texto"><b>Soy profesional</b><small>Entro a mi consulta: pacientes, pautas y programas.</small></span><span class="nt-elegir-flecha">${icon('arrow-right',{size:20})}</span></button>
    </div>
    <button type="button" class="nt-acceso-instalar" data-instalar hidden>${icon('download',{size:18})}<span><b>Instala NuTraining en tu celular</b><small>Queda el ícono en tu pantalla de inicio, como una app.</small></span></button>
   </section>`:`<form class="nt-acceso-caja" novalidate>
    ${modo==='entrar'||modo==='crear'||modo==='olvido'?`<button type="button" class="nt-acceso-cambiar" data-elegir>${icon('chevron-left',{size:16})}${alumno?'Acceso alumnos':'Acceso profesional'} · cambiar</button>`:''}
    <span class="nt-acceso-eyebrow">${alumno?'TU PLAN · ALUMNOS':'ACCESO PROFESIONAL'}</span>
    ${modo==='crear'&&!alumno?pasos(1):''}
    <h1>${titulo}</h1><p class="nt-acceso-sub">${sub}</p>
    ${modo==='crear'&&!alumno?'<label for="nt-nombre">Tu nombre</label><input id="nt-nombre" type="text" autocomplete="name" placeholder="Nombre y apellido" maxlength="80" required>':''}
    ${modo!=='nueva'&&modo!=='temporal'?'<label for="nt-correo">Correo</label><input id="nt-correo" type="email" autocomplete="email" placeholder="nombre@correo.cl" required>':''}
    ${modo!=='olvido'?`<label for="nt-clave">Contraseña</label><div class="nt-clave-campo"><input id="nt-clave" type="password" minlength="8" autocomplete="${modo==='entrar'?'current-password':'new-password'}" ${modo==='entrar'?'':'aria-describedby="nt-clave-ayuda" '}required>${botonVer}</div>${modo==='entrar'?'':'<p class="nt-acceso-ayuda" id="nt-clave-ayuda">Mínimo 8 caracteres.</p>'}`:''}
    ${modo==='nueva'||modo==='temporal'?`<label for="nt-clave2">Repite la contraseña</label><div class="nt-clave-campo"><input id="nt-clave2" type="password" minlength="8" autocomplete="new-password" required>${botonVer}</div>`:''}
    <button class="primary" type="submit">${boton}${icon('arrow-right',{size:16})}</button>
    <p class="nt-acceso-aviso${error?' error':''}" role="status">${aviso}</p>
    ${reenviar?`<p class="nt-acceso-reenviar">¿No te llegó? Revisa spam o <button type="button" data-reenviar="${reenviar.replace(/[&<>"']/g,'')}">reenvía el correo</button>.</p>`:''}
    <div class="nt-acceso-links">${modo==='entrar'?'<button type="button" data-modo="crear">Crear cuenta</button><button type="button" data-modo="olvido">Olvidé mi contraseña</button>':modo==='nueva'?'':modo==='temporal'?'<button type="button" data-salir>Salir</button>':'<button type="button" data-modo="entrar">Ya tengo cuenta</button>'}</div>
    ${modo==='crear'?(alumno?'<p class="nt-acceso-legal">Tu profesional verá que activaste tu cuenta. Tú ves solo tu propio plan.</p>':'<p class="nt-acceso-legal">Al crear tu cuenta aceptas que NuTraining guarde los datos de tus pacientes para prestarte el servicio, con su consentimiento. <a href="../privacidad.html">Privacidad y datos</a>.</p>'):''}
   </form>`}
  </div>
 </div>`;
 // Correo que el alumno escribió en la página de inicio (se pasa por sessionStorage, nunca en la dirección).
 let previo=reenviar;if(!previo)try{previo=sessionStorage.getItem('nt-correo-alumno')||'';sessionStorage.removeItem('nt-correo-alumno');}catch{}
 const ins=caja.querySelector('[data-instalar]');if(ins)ins.hidden=!puedeInstalar();
 const campo=caja.querySelector('#nt-correo');if(caja.querySelector('#nt-nombre')&&!previo){caja.querySelector('#nt-nombre').focus({preventScroll:true});return;}
 if(previo&&campo&&!campo.value){campo.value=previo;caja.querySelector('#nt-clave')?.focus();}else (caja.querySelector('input')||caja.querySelector('.nt-elegir'))?.focus({preventScroll:true});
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
 if(e.target.closest('[data-salir]')){await sb.auth.signOut();return;}
 const ver=e.target.closest('[data-ver-clave]');
 if(ver){const mostrar=ver.getAttribute('aria-pressed')!=='true';for(const b of caja.querySelectorAll('[data-ver-clave]')){b.setAttribute('aria-pressed',String(mostrar));b.setAttribute('aria-label',mostrar?'Ocultar contraseña':'Mostrar contraseña');b.innerHTML=icon(mostrar?'eye-off':'eye',{size:18});b.previousElementSibling.type=mostrar?'text':'password';}return;}
 const pagar=e.target.closest('[data-pagar]');
 if(pagar){pagar.disabled=true;const p=caja.querySelector('.nt-acceso-aviso');p.classList.remove('error');p.textContent='Abriendo Mercado Pago…';
  try{const r=await fetch('/api/suscripcion/pagar',{method:'POST'});const d=await r.json().catch(()=>({}));if(!r.ok||!d.url)throw new Error(d.error||'No se pudo abrir el pago.');location.href=d.url;}
  catch(err){p.textContent=traducir(err);p.classList.add('error');pagar.disabled=false;}return;}
 const verif=e.target.closest('[data-verificar]');
 if(verif){verif.disabled=true;if(await revisarPago(1))return;pintarAcceso('Todavía no vemos tu pago. Si acabas de pagar, espera un minuto y vuelve a revisar.',true);return;}
 if(e.target.closest('button[data-elegir]')){if(modo==='nueva'||modo==='temporal'||modo==='plan')return;modo='elegir';transicion(()=>pintarAcceso());return;}
 const p=e.target.closest('button.nt-elegir[data-publico]');if(p){publico=p.dataset.publico;modo='entrar';try{localStorage.setItem('nt-acceso-perfil',publico);}catch{}transicion(()=>pintarAcceso());return;}
 const b=e.target.closest('button[data-modo]');if(!b)return;modo=b.dataset.modo;transicion(()=>pintarAcceso());});
caja.addEventListener('submit',async e=>{
 e.preventDefault();
 const nombre=caja.querySelector('#nt-nombre')?.value.replace(/\s+/g,' ').trim()||'';
 const correo=caja.querySelector('#nt-correo')?.value.trim(),clave=caja.querySelector('#nt-clave')?.value||'',boton=caja.querySelector('button.primary');
 const aviso=(t,err=true)=>{const p=caja.querySelector('.nt-acceso-aviso');p.textContent=t;p.classList.toggle('error',err);};
 if(caja.querySelector('#nt-nombre')&&nombre.length<2){caja.querySelector('#nt-nombre').focus();return aviso('Escribe tu nombre.');}
 if(modo!=='nueva'&&modo!=='temporal'&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo||''))return aviso('Escribe un correo válido.');
 if(modo!=='olvido'&&clave.length<8)return aviso('La contraseña debe tener al menos 8 caracteres.');
 if((modo==='nueva'||modo==='temporal')&&clave!==caja.querySelector('#nt-clave2')?.value)return aviso('Las dos contraseñas no coinciden.');
 boton.disabled=true;
 // La puerta por la que entra decide qué ve quien es profesional y alumno a la vez.
 if(modo==='entrar'||modo==='crear'){try{localStorage.setItem('nt-perfil-activo',publico==='alumno'?'alumno':'profesional');}catch{}}
 try{
  if(modo==='entrar'){let {error}=await sb.auth.signInWithPassword({email:correo,password:clave});
   if(error&&/email not confirmed/i.test(String(error.message||''))){const act=await activar(correo);
    if(act.ok)({error}=await sb.auth.signInWithPassword({email:correo,password:clave}));
    else if(publico==='alumno'&&act.error==='no-invitado'){pintarAcceso('Tu cuenta todavía no está conectada a un profesional. Pídele que te dé acceso en NuTraining con este correo y vuelve a entrar.',true);caja.querySelector('#nt-correo').value=correo;return;}}
   if(error)throw error;}
  if(modo==='crear'&&publico==='alumno'){const r=await activar(correo,clave);
   if(r.accion==='creada'){const {error}=await sb.auth.signInWithPassword({email:correo,password:clave});if(error)throw error;return;}
   // Sin invitación no se crea una cuenta que quede esperando un correo de confirmación: primero lo invita su profesional.
   if(r.error==='no-invitado'){pintarAcceso('Ese correo todavía no tiene acceso. Pídele a tu profesional que te dé acceso en NuTraining con este mismo correo, o revisa si le diste otro.',true);caja.querySelector('#nt-correo').value=correo;return;}
   if(r.error==='ya-existe'){modo='entrar';pintarAcceso('Ese correo ya tiene cuenta. Entra con tu contraseña o toca «Olvidé mi contraseña».',false,correo);return;}}
  if(modo==='crear'){const {data,error}=await sb.auth.signUp({email:correo,password:clave,options:{emailRedirectTo:volverA(),data:publico==='alumno'?{rol:'alumno'}:{nombre}}});if(error)throw error;
   // Supabase no avisa con error si el correo ya tiene cuenta (para no revelarlo): llega un usuario sin identidades.
   if(data.user&&Array.isArray(data.user.identities)&&!data.user.identities.length){modo='entrar';pintarAcceso('Ese correo ya tiene cuenta. Entra con tu contraseña o toca «Olvidé mi contraseña».',false,correo);caja.querySelector('#nt-correo').value=correo;return;}
   if(!data.session){modo='revisa';transicion(()=>pintarAcceso('',false,correo));return;}}
  if(modo==='olvido'){const {error}=await sb.auth.resetPasswordForEmail(correo,{redirectTo:location.origin+location.pathname});if(error)throw error;modo='entrar';pintarAcceso('Si ese correo tiene cuenta, te llegará un enlace para crear una nueva contraseña.',false);return;}
  if(modo==='nueva'||modo==='temporal'){const {error}=await sb.auth.updateUser({password:clave,data:{clave_temporal:false}});if(error)throw error;modo='entrar';const {data:{session}}=await sb.auth.getSession();if(session)abrirApp(session);}
 }catch(err){if(/email not confirmed/i.test(String(err?.message||''))){pintarAcceso(traducir(err),true,correo);return;}aviso(traducir(err));}
 finally{boton.disabled=false;}
});
// Alumnos invitados por su profesional: su cuenta se activa sin esperar el correo de confirmación.
async function activar(email,clave){
 try{const r=await fetchOriginal(CONFIG.api+'/api/publico/alumno-activar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(clave?{email,clave}:{email})});
  const d=await r.json().catch(()=>({}));return {...d,ok:r.ok};}catch{return {ok:false};}
}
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
const MODULOS_PRO=['app.js','program-studio.js','patient-picker.js','theme-toggle.js','brand-system.js','web-ui.js','dates.js','portion-balance.js','core.js','program-ui.js','workspace-data.js','anthropometry.js','patients-ui.js','anthro-ui.js','excel.js','client-document.js','exercise-links.js','exercise-library.js','program-model.js','file-download.js','exercise-taxonomy.js','brand-mark.js','nutrition-brand.js','patient-summary.js','program-pdf.js','program-brand.js','pdf-preview.js','alumnos-ui.js'];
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
 const enviar=(mensaje,detalle)=>{const m=String(mensaje||'').slice(0,500);if(!m||/ResizeObserver loop|Script error\.?$|AbortError|Load failed|Failed to fetch|NetworkError/i.test(m))return;
  const clave=m+'|'+String(detalle||'').split('\n')[0];if(vistos.has(clave)||enviados>=10)return;vistos.add(clave);enviados++;
  fetch('/api/errores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mensaje:m,detalle:String(detalle||'').slice(0,2000),ruta:(location.pathname+location.search).slice(0,200)+(rol==='alumno'?'':' · '+(document.querySelector('.office-rail nav button.active')?.textContent.trim()||''))})}).catch(()=>{});};
 addEventListener('error',e=>{if(e.error||e.message)enviar(e.message||String(e.error),e.error?.stack||`${e.filename||''}:${e.lineno||''}:${e.colno||''}`);});
 addEventListener('unhandledrejection',e=>{const r=e.reason;enviar(r?.message||String(r),r?.stack||'');});
}
// Pregunta por el pago (Mercado Pago puede tardar unos segundos). Con acceso, recarga y entra a la consulta.
async function revisarPago(intentos){
 for(let i=0;i<intentos;i++){
  if(i)await new Promise(r=>setTimeout(r,2500));
  try{const r=await fetch('/api/suscripcion/verificar',{method:'POST'});const d=await r.json().catch(()=>({}));if(d?.suscripcion)plan={...plan,suscripcion:d.suscripcion};if(d?.suscripcion?.acceso){location.replace(location.pathname);return true;}}catch{}
 }
 return false;
}
let abierta=false;
async function abrirApp(session){
 if(abierta)return;abierta=true;
 // Oculta todo (queda el anillo de carga) hasta que la vista final esté lista.
 root.classList.add('nt-booting');
 document.body.classList.remove('nt-sin-sesion');caja.hidden=true;
 if(publico!=='alumno')precargarPro();
 window.ntCuenta={email:session.user.email};
 // ¿Profesional o alumno? Lo decide la API (el alumno nunca carga el espacio profesional).
 let rol='profesional';
 try{const r=await fetch('/api/cuenta');if(r.ok){const c=await r.json();rol=c.rol||'profesional';
  // Cuenta creada por su entrenador con contraseña temporal: primero elige una propia.
  if(c.claveTemporal){abierta=false;modo='temporal';if(rol==='alumno')publico='alumno';mostrarAcceso();pintarAcceso();return;}
  // Profesional sin plan pagado: no carga la consulta. Al volver de Mercado Pago se revisa el pago antes.
  if(rol!=='alumno'&&c.suscripcion&&!c.suscripcion.acceso){
   plan={email:c.email,suscripcion:c.suscripcion};
   const volvioDePagar=/(^|[?&])pago=listo/.test(location.search.slice(1));
   if(volvioDePagar){history.replaceState(null,'',location.pathname);if(await revisarPago(4))return;}
   abierta=false;modo='plan';publico='profesional';mostrarAcceso();pintarAcceso(volvioDePagar?'Mercado Pago todavía está confirmando tu pago. Revisa de nuevo en un minuto.':'',false);return;}
  window.ntCuenta.tambienAlumno=!!c.tambienAlumno;window.ntCuenta.tambienProfesional=!!c.tambienProfesional;window.ntCuenta.admin=!!c.admin;window.ntCuenta.perfil=c.perfil||null;}}catch(e){console.warn('Cuenta:',e);}
 reportarErrores(rol);
 try{localStorage.setItem('nt-acceso-perfil',rol==='alumno'?'alumno':'profesional');}catch{}
 if(rol==='alumno'){
  root.classList.add('nt-alumno');
  try{const {iniciarAlumno}=await import('./alumno.js');await iniciarAlumno(session);}
  catch(e){console.error(e);document.getElementById('nt-alumno').textContent='No se pudo abrir tu entrenamiento. Recarga la página.';}
  finally{root.classList.remove('nt-booting');}
  return;
 }
 const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';document.head.append(s);
 try{
  await import('./app.js');
  await import('./program-studio.js');
  await import('./patient-picker.js');
  await import('./theme-toggle.js');
  await import('./brand-system.js');
  await import('./web-ui.js');
 }catch(e){console.error(e);const n=document.getElementById('notice');if(n)n.textContent='No se pudo abrir NuTraining. Recarga la página.';}
 finally{root.classList.remove('nt-booting');}
}

sb.auth.onAuthStateChange((evento,session)=>{
 if(evento==='PASSWORD_RECOVERY'){modo='nueva';mostrarAcceso();pintarAcceso();return;}
 if(evento==='SIGNED_OUT'){location.reload();return;}
 if(session&&modo!=='nueva'&&modo!=='temporal'&&modo!=='plan')abrirApp(session);
});
const {data:{session}}=await sb.auth.getSession();
if(session&&!location.hash.includes('type=recovery'))abrirApp(session);else if(!session)mostrarAcceso();
