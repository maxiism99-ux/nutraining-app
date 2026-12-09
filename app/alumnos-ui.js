// Acceso de alumnos (versión web, solo el profesional). En un paso: eliges la ficha, escribes el correo y
// NuTraining crea su cuenta con una contraseña temporal (no depende de que llegue un correo). Cada alumno
// muestra qué ve hoy y qué falta para que vea su entrenamiento y su pauta, con un botón para ir a resolverlo.
import {icon} from './icons.js';

const ENLACE='https://nutraining.cl/app/?alumno';
// La invitación sin cuenta creada abre directo «Crear mi cuenta» en el acceso de alumnos.
const ENLACE_CREAR=ENLACE+'#crear';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nombreCorto=n=>String(n||'').trim().split(/\s+/)[0]||'';
const pedir=async(ruta,opciones={})=>{const r=await fetch(ruta,{...opciones,headers:{'Content-Type':'application/json'}});const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.error||'No se pudo completar.'),{datos:d});return d;};
const invitacion=a=>`Hola ${nombreCorto(a.nombre)}. Ya puedes ver tu plan de entrenamiento y alimentación en NuTraining.\n\n1. Entra a ${ENLACE_CREAR}\n2. Crea tu cuenta con este correo: ${a.email}\n3. Abre el correo de confirmación que te llega (revisa spam) y listo.\n\nTus sesiones aparecen día por día, con el video de cada ejercicio, junto a tu pauta de alimentación.`;
const mensajeClave=(nombre,email,clave)=>`Hola ${nombreCorto(nombre)}. Ya tienes tu cuenta en NuTraining para ver tu entrenamiento y tu alimentación.\n\nEntra a: ${ENLACE}\nCorreo: ${email}\nContraseña temporal: ${clave}\n\nAl entrar te pedirá crear una contraseña propia.`;

const dialogo=document.createElement('dialog');dialogo.id='nt-alumnos';dialogo.className='nt-alumnos';dialogo.setAttribute('aria-labelledby','nt-alumnos-titulo');
dialogo.innerHTML=`<div class="nt-alumnos-cab"><div><span class="nt-alumnos-ceja">Tus alumnos</span><h2 id="nt-alumnos-titulo">Acceso de alumnos</h2></div><button type="button" class="nt-alumnos-cerrar" data-cerrar aria-label="Cerrar">${icon('x')}</button></div>
<p class="nt-alumnos-sub">Tu alumno entra en <b>nutraining.cl/app</b> y ve sus sesiones <b>publicadas</b> y su pauta <b>vigente</b>. Los borradores no los ve.</p>
<form class="nt-alumnos-form" novalidate>
 <div class="nt-alumnos-campo"><label for="nt-alumno-ficha">Ficha del alumno</label><select id="nt-alumno-ficha" required></select></div>
 <div class="nt-alumnos-campo"><label for="nt-alumno-correo">Correo del alumno</label><input id="nt-alumno-correo" type="email" autocomplete="off" placeholder="alumno@correo.cl" required></div>
 <label class="nt-alumnos-crear"><input id="nt-alumno-crear" type="checkbox" checked><span><b>Crear su cuenta ahora</b> con una contraseña temporal. Se la envías tú y la cambia al entrar: no depende del correo de confirmación.</span></label>
 <button class="primary" type="submit">${icon('plus',{size:16})}<span>Crear acceso</span></button>
</form>
<p class="nt-alumnos-aviso" role="status" aria-live="polite"></p>
<div class="nt-alumnos-clave" hidden></div>
<div class="nt-alumnos-lista"></div>`;
document.body.append(dialogo);
const $=s=>dialogo.querySelector(s);
const aviso=(t,error=false)=>{const p=$('.nt-alumnos-aviso');p.textContent=t;p.classList.toggle('es-error',error);};
let alumnos=[],correos=new Map();
const botonCrear=()=>{$('.nt-alumnos-form button[type=submit] span').textContent=$('#nt-alumno-crear').checked?'Crear acceso':'Dar acceso';};

// La contraseña temporal se muestra una sola vez (no se guarda en ningún lado).
function mostrarClave({nombre,email,clave,cuentaNueva}){
 const caja=$('.nt-alumnos-clave');caja.hidden=false;
 caja.innerHTML=`<div><h3>${cuentaNueva?'Cuenta creada':'Nueva contraseña temporal'} para ${esc(nombre)}</h3>
 <dl><dt>Entra en</dt><dd>nutraining.cl/app</dd><dt>Correo</dt><dd>${esc(email)}</dd><dt>Contraseña temporal</dt><dd><code>${esc(clave)}</code></dd></dl>
 <p>Envíasela ahora: por seguridad no se vuelve a mostrar. Al entrar le pediremos crear una propia.</p></div>
 <div class="nt-alumnos-clave-acciones"><button type="button" class="primary" data-copiar-clave>${icon('copy',{size:16})}Copiar mensaje</button><button type="button" class="quiet" data-ocultar-clave>Listo</button></div>`;
 caja.dataset.mensaje=mensajeClave(nombre,email,clave);
 caja.querySelector('[data-copiar-clave]').focus();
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

async function pintarLista(){
 const caja=$('.nt-alumnos-lista');
 try{alumnos=(await pedir('/api/alumnos')).alumnos;}catch(e){caja.innerHTML='';aviso(e.message,true);return;}
 caja.innerHTML=alumnos.length?`<h3 class="nt-alumnos-lista-titulo">Con acceso (${alumnos.length})</h3><ul class="nt-alumnos-tarjetas">${alumnos.map(a=>`<li class="nt-alumnos-tarjeta">
  <div class="nt-alumnos-quien"><strong>${esc(a.nombre)}</strong><span>${esc(a.email)}</span>${a.activo?`<span class="nt-alumnos-estado es-activo">${icon('circle-check',{size:16})}Cuenta activa</span>`:`<span class="nt-alumnos-estado">${icon('clock',{size:16})}Falta que active su cuenta</span>`}</div>
  ${estadoAreas(a)}
  <div class="nt-alumnos-acciones">${a.activo?'':`<button type="button" class="quiet" data-copiar="${esc(a.id)}">${icon('copy',{size:16})}Copiar invitación</button>`}<button type="button" class="quiet" data-clave="${esc(a.id)}">${icon('key-round',{size:16})}<span>${a.activo?'Nueva contraseña temporal':'Crear cuenta ahora'}</span></button><button type="button" class="nt-alumnos-quitar" data-quitar="${esc(a.id)}">Quitar acceso</button></div></li>`).join('')}</ul>`
  :'<p class="nt-alumnos-vacio">Aún no das acceso a ningún alumno.</p>';
}

async function pintarFichas(){
 const sel=$('#nt-alumno-ficha');
 try{const [{patients},entreno]=await Promise.all([pedir('/api/anthro/patients'),pedir('/api/anthro/training').catch(()=>null)]);
  // Correo guardado en su perfil de entrenamiento: se completa solo al elegir la ficha.
  correos=new Map((entreno?.data?.profiles||[]).filter(p=>p.email).map(p=>[p.id,p.email]));
  const conAcceso=new Set(alumnos.map(a=>a.patientId));
  sel.innerHTML='<option value="">Elige una ficha</option>'+patients.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}${conAcceso.has(p.id)?' (ya tiene acceso)':''}</option>`).join('');}
 catch(e){sel.innerHTML='<option value="">No se pudieron cargar las fichas</option>';}
}

export async function abrirAlumnos(){aviso('');$('.nt-alumnos-clave').hidden=true;dialogo.showModal();await pintarLista();await pintarFichas();}

$('#nt-alumno-crear').addEventListener('change',botonCrear);
$('#nt-alumno-ficha').addEventListener('change',e=>{const c=correos.get(e.target.value),campo=$('#nt-alumno-correo');if(c&&!campo.value.trim())campo.value=c;});
$('.nt-alumnos-form').addEventListener('submit',async e=>{
 e.preventDefault();
 const patientId=$('#nt-alumno-ficha').value,email=$('#nt-alumno-correo').value.trim(),crearCuenta=$('#nt-alumno-crear').checked,boton=e.currentTarget.querySelector('button[type=submit]');
 if(!patientId){aviso('Elige la ficha del alumno.',true);$('#nt-alumno-ficha').focus();return;}
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){aviso('Escribe un correo válido.',true);$('#nt-alumno-correo').focus();return;}
 boton.disabled=true;aviso(crearCuenta?'Creando la cuenta…':'');
 try{const d=await pedir('/api/alumnos',{method:'POST',body:JSON.stringify({patientId,email,crearCuenta})});
  $('#nt-alumno-correo').value='';$('#nt-alumno-ficha').value='';await pintarLista();
  const a=alumnos.find(x=>x.id===d.alumno.id);
  if(d.clave){aviso('');mostrarClave({nombre:a?.nombre||'',email:d.email,clave:d.clave,cuentaNueva:d.cuentaNueva});}
  else aviso(a?.activo?'Listo: ya puede ver su plan.':'Acceso creado. Copia la invitación y envíasela a tu alumno.');
 }catch(err){if(err.datos?.alumno)await pintarLista();aviso(err.message,true);}finally{boton.disabled=false;}
});

// Ir a resolver lo que falta: abre la sección con la persona ya elegida.
async function ir(area,patientId){
 dialogo.close();
 const seccion=area==='entrenamiento'?'Planificación':'Evaluación y plan',boton=[...document.querySelectorAll('.office-rail nav button')].find(b=>b.textContent.trim()===seccion);
 boton?.click();
 const selector=area==='entrenamiento'?`[data-nt="pick-person"][data-id="${CSS.escape(patientId)}"]`:`[data-pick-patient="${CSS.escape(patientId)}"]`;
 for(let i=0;i<30;i++){const p=document.querySelector(selector);if(p){if(p.getAttribute('aria-pressed')!=='true')p.click();return;}await new Promise(r=>setTimeout(r,100));}
}

dialogo.addEventListener('click',async e=>{
 if(e.target===dialogo||e.target.closest('[data-cerrar]')){dialogo.close();return;}
 const t=e.target.closest('button');if(!t)return;
 if(t.matches('[data-ir]')){await ir(t.dataset.ir,t.dataset.paciente);return;}
 if(t.matches('[data-ocultar-clave]')){const c=$('.nt-alumnos-clave');c.hidden=true;c.innerHTML='';delete c.dataset.mensaje;return;}
 if(t.matches('[data-copiar-clave]')){try{await navigator.clipboard.writeText($('.nt-alumnos-clave').dataset.mensaje);aviso('Mensaje copiado. Pégalo en WhatsApp o en un correo.');}catch{aviso('No se pudo copiar: selecciona el texto y cópialo a mano.',true);}return;}
 const a=alumnos.find(x=>x.id===(t.dataset.copiar||t.dataset.clave||t.dataset.quitar));if(!a)return;
 if(t.dataset.copiar){try{await navigator.clipboard.writeText(invitacion(a));aviso('Invitación copiada. Pégala en WhatsApp o en un correo para '+a.nombre+'.');}catch{aviso('No se pudo copiar. Envíale este enlace: '+ENLACE_CREAR+' y que cree su cuenta con '+a.email+'.');}return;}
 if(t.dataset.clave){
  if(a.activo&&t.dataset.confirmar!=='1'){t.dataset.confirmar='1';t.querySelector('span').textContent='Confirmar: nueva contraseña';aviso('Pulsa de nuevo: la contraseña actual de '+a.nombre+' dejará de servir.');return;}
  t.disabled=true;
  try{const d=await pedir('/api/alumnos/'+a.id+'/clave',{method:'POST'});aviso('');await pintarLista();mostrarClave({nombre:a.nombre,email:d.email,clave:d.clave,cuentaNueva:d.cuentaNueva});}
  catch(err){aviso(err.message,true);t.disabled=false;}
  return;}
 if(t.dataset.quitar){
  if(t.dataset.confirmar!=='1'){t.dataset.confirmar='1';t.textContent='Confirmar: quitar';aviso('Pulsa de nuevo para quitarle el acceso a '+a.nombre+'. Dejará de ver su plan.');return;}
  t.disabled=true;try{await pedir('/api/alumnos/'+a.id,{method:'DELETE'});aviso('Acceso quitado. '+a.nombre+' ya no ve su plan.');await pintarLista();}catch(err){aviso(err.message,true);t.disabled=false;}}
});
