// Mensajes con los alumnos (versión web, solo el profesional): una conversación por alumno.
// A la izquierda, los alumnos (los que tienen mensajes sin leer primero); a la derecha, la conversación
// con burbujas de los dos lados, la sesión de la que habla el alumno y cómo se sintió, y un cuadro para
// escribirle. El profesional ve «Visto» cuando el alumno abrió lo suyo. Se revisa cada minuto
// (cada 15 segundos con la ventana abierta).
import {icon} from './icons.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iniciales=n=>String(n||'').split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const SENSACION={facil:'Fácil',bien:'Bien',dificil:'Difícil',molestia:'Con molestia'};
const fechaSesion=s=>s?new Date(s+'T12:00:00').toLocaleDateString('es-CL',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,''):'';
const hora=f=>new Date(f).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'});
const diaClave=f=>new Date(f).toLocaleDateString('sv');
function etiquetaDia(f){const d=diaClave(f);if(d===diaClave(new Date()))return 'Hoy';if(d===diaClave(new Date(Date.now()-864e5)))return 'Ayer';
 const t=new Date(f).toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'});return t[0].toUpperCase()+t.slice(1);}
function corto(f){if(!f)return '';const d=diaClave(f);if(d===diaClave(new Date()))return hora(f);if(d===diaClave(new Date(Date.now()-864e5)))return 'Ayer';
 return new Date(f).toLocaleDateString('es-CL',{day:'numeric',month:'short'}).replace('.','');}
const pedir=async(ruta,opciones={})=>{const r=await fetch(ruta,{...opciones,headers:{'Content-Type':'application/json'}});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo completar.');return d;};

let conversaciones=[],noLeidos=0,alCambiar=()=>{},actual=null,cargada=false;
const borradores=new Map();
export const resumenMensajes=()=>({noLeidos,total:conversaciones.reduce((n,c)=>n+c.mensajes.filter(m=>m.autor==='alumno').length,0)});
export function alCambiarMensajes(fn){alCambiar=fn;}

const dialogo=document.createElement('dialog');dialogo.id='nt-mensajes';dialogo.className='nt-alumnos nt-mensajes nt-chat';dialogo.setAttribute('aria-labelledby','nt-mensajes-titulo');
dialogo.innerHTML=`<div class="nt-chat-marco">
 <aside class="nt-chat-lista" aria-label="Alumnos">
  <div class="nt-chat-lista-cab"><h2 id="nt-mensajes-titulo">Mensajes</h2><button type="button" class="nt-alumnos-cerrar nt-chat-cerrar-movil" data-cerrar aria-label="Cerrar">${icon('x')}</button></div>
  <label class="nt-chat-buscar">${icon('search',{size:16})}<span class="sr-only">Buscar alumno</span><input type="search" placeholder="Buscar alumno" data-buscar autocomplete="off"></label>
  <ul class="nt-chat-personas" role="list"></ul>
 </aside>
 <section class="nt-chat-hilo"></section>
</div>`;
document.body.append(dialogo);
const $=s=>dialogo.querySelector(s);
let filtro='';

function persona(c){
 const ult=c.mensajes.at(-1),previa=ult?(ult.autor==='profesional'?'Tú: ':'')+ult.texto:(c.activo?'Sin mensajes todavía':'');
 return `<li><button type="button" class="nt-chat-persona${c.patientId===actual?' es-actual':''}${c.noLeidos?' tiene-nuevos':''}" data-conv="${esc(c.patientId)}" aria-current="${c.patientId===actual?'true':'false'}">
  <span class="nt-mensaje-avatar" aria-hidden="true">${esc(iniciales(c.nombre))}</span>
  <span class="nt-chat-persona-txt"><span class="nt-chat-persona-fila"><strong>${esc(c.nombre)}</strong><time>${esc(corto(ult?.fecha))}</time></span>
   <span class="nt-chat-persona-fila"><span class="nt-chat-previa">${esc(previa)}</span>${c.noLeidos?`<span class="nt-chat-cuenta" aria-label="${c.noLeidos} sin leer">${c.noLeidos}</span>`:''}</span></span>
 </button></li>`;
}
function pintarLista(){
 const f=filtro.trim().toLowerCase(),lista=conversaciones.filter(c=>!f||c.nombre.toLowerCase().includes(f));
 $('.nt-chat-personas').innerHTML=lista.length?lista.map(persona).join('')
  :`<li class="nt-chat-nadie">${conversaciones.length?'Nadie con ese nombre.':'Cuando actives la cuenta de un alumno, podrás escribirle desde aquí.'}</li>`;
}
function burbuja(m){
 const mio=m.autor==='profesional';
 return `<li class="nt-burbuja ${mio?'es-mia':'es-suya'}">
  ${m.sesion?`<span class="nt-burbuja-sesion">${icon('dumbbell',{size:14})}${esc(m.sesion)}${m.fechaSesion?' · '+esc(fechaSesion(m.fechaSesion)):''}</span>`:''}
  ${m.sensacion?`<span class="nt-mensaje-sensacion es-${esc(m.sensacion)}">${esc(SENSACION[m.sensacion]||'')}</span>`:''}
  <p>${esc(m.texto)}</p>
  <span class="nt-burbuja-pie"><time datetime="${esc(m.fecha)}">${hora(m.fecha)}</time>${mio?(m.leido?`<span class="nt-visto">${icon('check-check',{size:14})}Visto</span>`:`<span>${icon('check',{size:14})}Enviado</span>`):''}</span>
 </li>`;
}
function pintarHilo(){
 const c=conversaciones.find(x=>x.patientId===actual),h=$('.nt-chat-hilo');
 dialogo.classList.toggle('con-hilo',!!c);
 if(!c){h.innerHTML=`<button type="button" class="nt-alumnos-cerrar nt-chat-cerrar" data-cerrar aria-label="Cerrar">${icon('x')}</button>
  <div class="nt-chat-vacio">${icon('messages-square',{size:28})}<p><b>${conversaciones.length?'Elige un alumno':'Aún no tienes conversaciones'}</b>${conversaciones.length?'Aquí ves todo lo que se han escrito, sesión por sesión.':'Activa la cuenta de un alumno desde Alumnos y podrán escribirse.'}</p></div>`;return;}
 let dia='',items='';
 for(const m of c.mensajes){const d=diaClave(m.fecha);if(d!==dia){dia=d;items+=`<li class="nt-chat-dia"><span>${esc(etiquetaDia(m.fecha))}</span></li>`;}items+=burbuja(m);}
 const b=borradores.get(c.patientId)||'';
 h.innerHTML=`<header class="nt-chat-cab">
   <button type="button" class="nt-chat-volver" data-volver aria-label="Volver a la lista">${icon('chevron-left')}</button>
   <span class="nt-mensaje-avatar" aria-hidden="true">${esc(iniciales(c.nombre))}</span>
   <div class="nt-chat-quien"><h3>${esc(c.nombre)}</h3><p>${c.activo?'Alumno con cuenta activa':'Sin acceso de alumno'}</p></div>
   <button type="button" class="quiet nt-chat-plan" data-ver="${esc(c.patientId)}">${icon('calendar-days',{size:16})}<span>Ver su planificación</span></button>
   <button type="button" class="nt-alumnos-cerrar nt-chat-cerrar" data-cerrar aria-label="Cerrar">${icon('x')}</button>
  </header>
  <ol class="nt-chat-mensajes" aria-live="polite">${items||`<li class="nt-chat-inicio">Escríbele a ${esc(c.nombre.split(' ')[0])} para comenzar. Lo verá en su teléfono, en la pestaña Mensajes.</li>`}</ol>
  ${c.activo?`<form class="nt-chat-escribir" data-escribir>
   <label class="sr-only" for="nt-chat-texto">Mensaje para ${esc(c.nombre)}</label>
   <textarea id="nt-chat-texto" rows="1" maxlength="2000" placeholder="Escribe a ${esc(c.nombre.split(' ')[0])}…">${esc(b)}</textarea>
   <button type="submit" class="primary">${icon('send',{size:16})}<span>Enviar</span></button>
   <p class="nt-chat-ayuda">Enter envía · Shift + Enter hace otra línea</p>
  </form>`:`<p class="nt-chat-sin">Esta persona ya no tiene acceso de alumno, así que no puede recibir mensajes nuevos.</p>`}`;
 const lista=h.querySelector('.nt-chat-mensajes');lista.scrollTop=lista.scrollHeight;
 ajustarAlto(h.querySelector('textarea'));
}
const ajustarAlto=t=>{if(!t)return;t.style.height='auto';t.style.height=Math.min(t.scrollHeight,160)+'px';};
function pintar(){pintarLista();pintarHilo();}

async function abrirConversacion(id,foco=true){
 actual=id;pintar();
 const c=conversaciones.find(x=>x.patientId===id);
 if(foco&&matchMedia('(pointer:fine)').matches)setTimeout(()=>$('#nt-chat-texto')?.focus({preventScroll:true}),40);
 if(c?.noLeidos){const n=c.noLeidos;c.noLeidos=0;noLeidos=Math.max(0,noLeidos-n);c.mensajes.forEach(m=>{if(m.autor==='alumno')m.leido=true;});pintarLista();alCambiar();
  try{await pedir('/api/mensajes/conversacion/'+encodeURIComponent(id)+'/leida',{method:'POST'});}catch{}}
}
export async function cargarMensajes(){
 try{const d=await pedir('/api/mensajes');conversaciones=d.conversaciones||[];noLeidos=d.noLeidos||0;cargada=true;}catch{return;}
 if(dialogo.open){
  const escribiendo=document.activeElement?.id==='nt-chat-texto';
  pintarLista();if(!escribiendo)pintarHilo();
  const c=conversaciones.find(x=>x.patientId===actual);if(c?.noLeidos)abrirConversacion(actual,false);
 }
 alCambiar();
}
export async function abrirMensajes(patientId=null){
 if(!dialogo.open){pintar();dialogo.showModal();}
 if(!cargada)await cargarMensajes();
 const ancho=matchMedia('(min-width: 861px)').matches;
 const destino=patientId||actual||(ancho?(conversaciones.find(c=>c.noLeidos)||conversaciones.find(c=>c.mensajes.length))?.patientId:null);
 if(destino)await abrirConversacion(destino);else pintar();
 cargarMensajes();
}

async function verPlanificacion(id){
 dialogo.close();
 [...document.querySelectorAll('.office-rail nav button')].find(b=>b.textContent.trim()==='Planificación')?.click();
 for(let i=0;i<30;i++){const p=document.querySelector(`[data-nt="pick-person"][data-id="${CSS.escape(id)}"]`);if(p){if(p.getAttribute('aria-pressed')!=='true')p.click();return;}await new Promise(r=>setTimeout(r,100));}
}
async function enviar(form){
 const c=conversaciones.find(x=>x.patientId===actual),t=form.querySelector('textarea'),b=form.querySelector('button[type=submit]'),texto=t.value.trim();
 if(!c||!texto){t.focus();return;}
 b.disabled=true;
 try{const d=await pedir('/api/mensajes/conversacion/'+encodeURIComponent(c.patientId),{method:'POST',body:JSON.stringify({texto})});
  c.mensajes.push(d.mensaje);c.mensajes.forEach(m=>{if(m.autor==='alumno')m.leido=true;});borradores.delete(c.patientId);
  conversaciones.sort((a,b)=>(b.noLeidos>0)-(a.noLeidos>0)||String(b.mensajes.at(-1)?.fecha||'').localeCompare(String(a.mensajes.at(-1)?.fecha||'')));
  pintar();$('#nt-chat-texto')?.focus();alCambiar();}
 catch(err){b.disabled=false;let p=form.querySelector('.nt-chat-error');if(!p){p=document.createElement('p');p.className='nt-chat-error';p.setAttribute('role','alert');form.append(p);}p.textContent=err.message;}
}
dialogo.addEventListener('input',e=>{
 if(e.target.matches('[data-buscar]')){filtro=e.target.value;pintarLista();return;}
 if(e.target.id==='nt-chat-texto'){borradores.set(actual,e.target.value);ajustarAlto(e.target);}
});
dialogo.addEventListener('keydown',e=>{
 if(e.target.id==='nt-chat-texto'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();enviar(e.target.form);}
});
dialogo.addEventListener('submit',e=>{const f=e.target.closest('[data-escribir]');if(!f)return;e.preventDefault();enviar(f);});
dialogo.addEventListener('click',async e=>{
 if(e.target===dialogo||e.target.closest('[data-cerrar]')){dialogo.close();return;}
 const t=e.target.closest('button');if(!t)return;
 if(t.dataset.conv){await abrirConversacion(t.dataset.conv);return;}
 if(t.matches('[data-volver]')){actual=null;pintar();return;}
 if(t.dataset.ver)await verPlanificacion(t.dataset.ver);
});
setInterval(()=>{if(document.visibilityState==='visible'&&!dialogo.open)cargarMensajes();},60000);
setInterval(()=>{if(document.visibilityState==='visible'&&dialogo.open)cargarMensajes();},15000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')cargarMensajes();});
