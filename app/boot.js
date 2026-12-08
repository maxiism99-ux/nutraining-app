// Versión web: inicio de sesión con Supabase Auth y luego la app completa, que habla con la API
// (Supabase Edge Function) llevando la sesión de la persona en cada pedido.
import {CONFIG} from './config.js';
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import {icon} from './icons.js';

const root=document.documentElement;
const sb=createClient(CONFIG.supabaseUrl,CONFIG.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
window.ntSupabase=sb;

// Todo pedido a /api/... va a la API con la sesión.
const fetchOriginal=window.fetch.bind(window);
window.fetch=async function(input,init={}){
 const raw=typeof input==='string'?input:input instanceof URL?input.href:input?.url||'';
 if(typeof raw==='string'&&raw.startsWith('/api/')){
  const {data:{session}}=await sb.auth.getSession();
  if(!session){mostrarAcceso('Tu sesión terminó. Vuelve a entrar.');throw new Error('Inicia sesión para continuar.');}
  const headers=new Headers(init.headers||(input instanceof Request?input.headers:undefined));
  headers.set('Authorization','Bearer '+session.access_token);
  const r=await fetchOriginal(CONFIG.api+raw,{...init,method:init.method||(input instanceof Request?input.method:'GET'),headers});
  if(r.status===401){mostrarAcceso('Tu sesión terminó. Vuelve a entrar.');}
  return r;
 }
 return fetchOriginal(input,init);
};

// Sello oficial NuTraining (tres órbitas y el monograma), con el color del texto que lo rodea.
const SELLO='<svg viewBox="0 0 1000 1000" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="5" vector-effect="non-scaling-stroke"><ellipse cx="462" cy="494" rx="430" ry="285" transform="rotate(40 462 494)"/><ellipse cx="482" cy="474" rx="360" ry="285" transform="rotate(75 482 474)"/><ellipse cx="582" cy="529" rx="395" ry="280" transform="rotate(50 582 529)"/></g><g fill="currentColor"><path d="M320 370H360L520 522V584L365 444V600H320Z"/><path d="M445 370H680L659 406H577V630H565L530 596V406H468Z"/></g></svg>';
const caja=document.getElementById('nt-acceso');
// nutraining.cl/app/#crear abre directo el formulario de cuenta nueva (lo usa la página de inicio).
let modo=location.hash==='#crear'?'crear':'entrar';
if(modo==='crear')history.replaceState(null,'',location.pathname+location.search);
function pintarAcceso(aviso='',error=false){
 // [texto del botón, título, bajada]
 const titulos={entrar:['Entrar','Entrar a tu consulta','Usa el correo y la contraseña de tu cuenta.'],crear:['Crear cuenta','Crear cuenta','Tu consulta y los datos de tus pacientes quedan solo para ti.'],olvido:['Enviar enlace','Recuperar contraseña','Te enviamos un enlace a tu correo para crear una nueva.'],nueva:['Guardar contraseña','Nueva contraseña','Escribe tu nueva contraseña, de al menos 8 caracteres.']};
 const [boton,titulo,sub]=titulos[modo];
 caja.innerHTML=`<div class="nt-acceso-marco">
  <aside class="nt-acceso-panel">
   <div class="nt-acceso-logo"><span class="nt-acceso-sello">${SELLO}</span><span class="nt-acceso-nombre">NuTraining</span></div>
   <p class="nt-acceso-caption">NUTRICIÓN + ENTRENAMIENTO</p>
   <div class="nt-acceso-lema">
    <h2>La consulta completa de cada paciente, en un solo lugar.</h2>
    <ul>
     <li>${icon('clipboard-list',{size:20})}Evaluación antropométrica y pauta de alimentación</li>
     <li>${icon('dumbbell',{size:20})}Programas de entrenamiento y seguimiento</li>
     <li>${icon('lock',{size:20})}Datos privados de cada profesional</li>
    </ul>
   </div>
   <p class="nt-acceso-pie"><a href="../">Conoce NuTraining · nutraining.cl</a></p>
  </aside>
  <div class="nt-acceso-principal" role="main">
   <span class="nt-acceso-fondo" aria-hidden="true">${SELLO}</span>
   <form class="nt-acceso-caja" novalidate>
    <span class="nt-acceso-eyebrow">ACCESO PROFESIONAL</span>
    <h1>${titulo}</h1><p class="nt-acceso-sub">${sub}</p>
    ${modo!=='nueva'?'<label for="nt-correo">Correo</label><input id="nt-correo" type="email" autocomplete="email" placeholder="nombre@correo.cl" required>':''}
    ${modo!=='olvido'?`<label for="nt-clave">Contraseña</label><input id="nt-clave" type="password" minlength="8" autocomplete="${modo==='entrar'?'current-password':'new-password'}" required>`:''}
    <button class="primary" type="submit">${boton}${icon('arrow-right',{size:16})}</button>
    <p class="nt-acceso-aviso${error?' error':''}" role="status">${aviso}</p>
    <div class="nt-acceso-links">${modo==='entrar'?'<button type="button" data-modo="crear">Crear cuenta</button><button type="button" data-modo="olvido">Olvidé mi contraseña</button>':modo==='nueva'?'':'<button type="button" data-modo="entrar">Ya tengo cuenta</button>'}</div>
    ${modo==='crear'?'<p class="nt-acceso-legal">Al crear tu cuenta aceptas que NuTraining guarde los datos de tus pacientes para prestarte el servicio. Tú eres responsable de contar con su consentimiento.</p>':''}
   </form>
  </div>
 </div>`;
 caja.querySelector('input')?.focus();
}
caja.addEventListener('click',e=>{const b=e.target.closest('[data-modo]');if(!b)return;modo=b.dataset.modo;pintarAcceso();});
caja.addEventListener('submit',async e=>{
 e.preventDefault();
 const correo=caja.querySelector('#nt-correo')?.value.trim(),clave=caja.querySelector('#nt-clave')?.value||'',boton=caja.querySelector('button.primary');
 const aviso=(t,err=true)=>{const p=caja.querySelector('.nt-acceso-aviso');p.textContent=t;p.classList.toggle('error',err);};
 if(modo!=='nueva'&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo||''))return aviso('Escribe un correo válido.');
 if(modo!=='olvido'&&clave.length<8)return aviso('La contraseña debe tener al menos 8 caracteres.');
 boton.disabled=true;
 try{
  if(modo==='entrar'){const {error}=await sb.auth.signInWithPassword({email:correo,password:clave});if(error)throw error;}
  if(modo==='crear'){const {data,error}=await sb.auth.signUp({email:correo,password:clave,options:{emailRedirectTo:location.origin+location.pathname}});if(error)throw error;if(!data.session){modo='entrar';pintarAcceso('Te enviamos un correo a '+correo+'. Abre el enlace para confirmar tu cuenta y después entra.',false);return;}}
  if(modo==='olvido'){const {error}=await sb.auth.resetPasswordForEmail(correo,{redirectTo:location.origin+location.pathname});if(error)throw error;modo='entrar';pintarAcceso('Si ese correo tiene cuenta, te llegará un enlace para crear una nueva contraseña.',false);return;}
  if(modo==='nueva'){const {error}=await sb.auth.updateUser({password:clave});if(error)throw error;modo='entrar';}
 }catch(err){aviso(traducir(err));}
 finally{boton.disabled=false;}
});
function traducir(err){
 const m=String(err?.message||'');
 if(/invalid login credentials/i.test(m))return 'Correo o contraseña incorrectos.';
 if(/email not confirmed/i.test(m))return 'Falta confirmar tu correo. Revisa tu bandeja de entrada (y la de spam).';
 if(/already registered|already exists/i.test(m))return 'Ese correo ya tiene cuenta. Entra o recupera tu contraseña.';
 if(/rate limit|too many/i.test(m))return 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.';
 if(/password/i.test(m)&&/(weak|short|characters)/i.test(m))return 'Esa contraseña es muy débil. Usa al menos 8 caracteres.';
 if(/fetch|network/i.test(m))return 'No hay conexión. Revisa tu internet e intenta de nuevo.';
 return m||'No se pudo completar. Intenta de nuevo.';
}
function mostrarAcceso(aviso=''){document.body.classList.add('nt-sin-sesion');caja.hidden=false;if(!caja.firstChild||aviso)pintarAcceso(aviso,!!aviso);root.classList.remove('nt-booting');}

let abierta=false;
async function abrirApp(session){
 if(abierta)return;abierta=true;
 document.body.classList.remove('nt-sin-sesion');caja.hidden=true;
 window.ntCuenta={email:session.user.email};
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
 if(session&&modo!=='nueva')abrirApp(session);
});
const {data:{session}}=await sb.auth.getSession();
if(session&&!location.hash.includes('type=recovery'))abrirApp(session);else if(!session)mostrarAcceso();
