// Mensajes de los alumnos (versión web, solo el profesional): bandeja ordenada con los no leídos primero.
// Cada mensaje muestra la persona, la sesión de la que habla, cómo se sintió y el texto, con un botón para
// abrir su planificación. Se revisa al abrir la app y cada minuto.
import {icon} from './icons.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iniciales=n=>String(n||'').split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const SENSACION={facil:'Fácil',bien:'Bien',dificil:'Difícil',molestia:'Con molestia'};
const fechaSesion=s=>s?new Date(s+'T12:00:00').toLocaleDateString('es-CL',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,''):'';
function hace(f){const m=Math.round((Date.now()-new Date(f))/6e4);if(m<1)return 'recién';if(m<60)return 'hace '+m+' min';const h=Math.round(m/60);if(h<24)return 'hace '+h+(h===1?' hora':' horas');const d=Math.round(h/24);return d===1?'ayer':d<7?'hace '+d+' días':new Date(f).toLocaleDateString('es-CL',{day:'numeric',month:'short'}).replace('.','');}
const pedir=async(ruta,opciones={})=>{const r=await fetch(ruta,{...opciones,headers:{'Content-Type':'application/json'}});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo completar.');return d;};

let mensajes=[],noLeidos=0,alCambiar=()=>{};
export const resumenMensajes=()=>({noLeidos,total:mensajes.length});
export function alCambiarMensajes(fn){alCambiar=fn;}

const dialogo=document.createElement('dialog');dialogo.id='nt-mensajes';dialogo.className='nt-alumnos nt-mensajes';dialogo.setAttribute('aria-labelledby','nt-mensajes-titulo');
dialogo.innerHTML=`<div class="nt-alumnos-cab"><div><span class="nt-alumnos-ceja">Tus alumnos</span><h2 id="nt-mensajes-titulo">Mensajes</h2></div><button type="button" class="nt-alumnos-cerrar" data-cerrar aria-label="Cerrar">${icon('x')}</button></div>
<div class="nt-mensajes-barra"><p class="nt-alumnos-sub">Lo que te cuentan tus alumnos después de cada sesión.</p><button type="button" class="quiet" data-todos hidden>${icon('check',{size:16})}Marcar todo como leído</button></div>
<p class="nt-alumnos-aviso" role="status" aria-live="polite"></p>
<div class="nt-mensajes-lista"></div>`;
document.body.append(dialogo);
const $=s=>dialogo.querySelector(s);
const aviso=(t,error=false)=>{const p=$('.nt-alumnos-aviso');p.textContent=t;p.classList.toggle('es-error',error);};

let respondiendo=null;const borradores=new Map();
function tarjeta(m){
 return `<li class="nt-mensaje${m.leido?'':' es-nuevo'}">
  <span class="nt-mensaje-avatar" aria-hidden="true">${esc(iniciales(m.nombre))}</span>
  <div class="nt-mensaje-cuerpo">
   <div class="nt-mensaje-cab"><strong>${esc(m.nombre)}</strong><time datetime="${esc(m.fecha)}">${hace(m.fecha)}</time>${m.leido?'':'<span class="nt-mensaje-punto">Nuevo</span>'}</div>
   ${m.sesion?`<p class="nt-mensaje-sesion">${icon('dumbbell',{size:16})}<span>${esc(m.sesion)}${m.fechaSesion?' · '+esc(fechaSesion(m.fechaSesion)):''}</span></p>`:''}
   ${m.sensacion?`<span class="nt-mensaje-sensacion es-${esc(m.sensacion)}">${esc(SENSACION[m.sensacion]||'')}</span>`:''}
   <p class="nt-mensaje-texto">${esc(m.texto)}</p>
   ${m.respuesta&&respondiendo!==m.id?`<div class="nt-mensaje-respuesta"><span>${icon('reply',{size:14})}Tu respuesta${m.respondido?' · '+hace(m.respondido):''}</span><p>${esc(m.respuesta)}</p></div>`:''}
   ${respondiendo===m.id?`<form class="nt-mensaje-responder" data-responder-form="${esc(m.id)}"><label class="sr-only" for="nt-resp-${esc(m.id)}">Respuesta para ${esc(m.nombre)}</label><textarea id="nt-resp-${esc(m.id)}" rows="3" maxlength="2000" placeholder="Escribe tu respuesta para ${esc(m.nombre.split(' ')[0])}…">${esc(borradores.get(m.id)??m.respuesta??'')}</textarea><div><button type="submit" class="primary">${icon('send',{size:16})}Enviar respuesta</button><button type="button" class="quiet" data-cancelar-resp>Cancelar</button></div></form>`:''}
   <div class="nt-mensaje-acciones">${respondiendo===m.id?'':`<button type="button" class="${m.respuesta?'quiet':'primary'}" data-responder="${esc(m.id)}">${icon('reply',{size:16})}${m.respuesta?'Editar respuesta':'Responder'}</button>`}${m.sessionId?`<button type="button" class="quiet" data-ver="${esc(m.id)}">${icon('calendar-days',{size:16})}Ver su planificación</button>`:''}${m.leido?'':`<button type="button" class="quiet" data-leido="${esc(m.id)}">${icon('check',{size:16})}Marcar leído</button>`}</div>
  </div></li>`;
}
function pintar(){
 const nuevos=mensajes.filter(m=>!m.leido),vistos=mensajes.filter(m=>m.leido);
 $('[data-todos]').hidden=!nuevos.length;
 $('.nt-mensajes-lista').innerHTML=mensajes.length?`${nuevos.length?`<h3 class="nt-alumnos-lista-titulo">Sin leer (${nuevos.length})</h3><ul class="nt-mensajes-items">${nuevos.map(tarjeta).join('')}</ul>`:''}${vistos.length?`<h3 class="nt-alumnos-lista-titulo">Leídos</h3><ul class="nt-mensajes-items">${vistos.map(tarjeta).join('')}</ul>`:''}`
  :`<div class="nt-mensajes-vacio">${icon('inbox',{size:28})}<p><b>Aún no tienes mensajes.</b> Cuando un alumno te escriba desde una sesión, aparecerá aquí.</p></div>`;
}
export async function cargarMensajes(){try{const d=await pedir('/api/mensajes');mensajes=d.mensajes;noLeidos=d.noLeidos;}catch{return;}if(dialogo.open)pintar();alCambiar();}
export async function abrirMensajes(){aviso('');pintar();dialogo.showModal();await cargarMensajes();pintar();}

async function marcar(id){const m=mensajes.find(x=>x.id===id);if(!m||m.leido)return;m.leido=true;noLeidos=Math.max(0,noLeidos-1);alCambiar();try{await pedir('/api/mensajes/'+id+'/leido',{method:'POST'});}catch(e){m.leido=false;noLeidos++;aviso(e.message,true);alCambiar();}}
async function verPlanificacion(m){
 dialogo.close();
 [...document.querySelectorAll('.office-rail nav button')].find(b=>b.textContent.trim()==='Planificación')?.click();
 for(let i=0;i<30;i++){const p=document.querySelector(`[data-nt="pick-person"][data-id="${CSS.escape(m.patientId)}"]`);if(p){if(p.getAttribute('aria-pressed')!=='true')p.click();return;}await new Promise(r=>setTimeout(r,100));}
}
dialogo.addEventListener('input',e=>{const f=e.target.closest('[data-responder-form]');if(f)borradores.set(f.dataset.responderForm,e.target.value);});
dialogo.addEventListener('submit',async e=>{
 const f=e.target.closest('[data-responder-form]');if(!f)return;e.preventDefault();
 const id=f.dataset.responderForm,texto=f.querySelector('textarea').value.trim(),b=f.querySelector('button[type=submit]');
 if(!texto){aviso('Escribe tu respuesta.',true);f.querySelector('textarea').focus();return;}
 b.disabled=true;
 try{await pedir('/api/mensajes/'+id+'/responder',{method:'POST',body:JSON.stringify({texto})});const m=mensajes.find(x=>x.id===id);if(m){if(!m.leido){m.leido=true;noLeidos=Math.max(0,noLeidos-1);}m.respuesta=texto;m.respondido=new Date().toISOString();}
  borradores.delete(id);respondiendo=null;pintar();alCambiar();aviso('Respuesta enviada: '+(m?.nombre.split(' ')[0]||'tu alumno')+' la verá bajo su mensaje.');}
 catch(err){aviso(err.message,true);b.disabled=false;}
});
dialogo.addEventListener('click',async e=>{
 if(e.target===dialogo||e.target.closest('[data-cerrar]')){dialogo.close();return;}
 const t=e.target.closest('button');if(!t)return;
 if(t.matches('[data-todos]')){t.disabled=true;try{await pedir('/api/mensajes/leidos',{method:'POST'});mensajes.forEach(m=>m.leido=true);noLeidos=0;pintar();alCambiar();aviso('Todo marcado como leído.');}catch(err){aviso(err.message,true);}finally{t.disabled=false;}return;}
 if(t.dataset.responder){respondiendo=t.dataset.responder;pintar();const a=dialogo.querySelector('#nt-resp-'+CSS.escape(respondiendo));a?.focus();return;}
 if(t.matches('[data-cancelar-resp]')){respondiendo=null;pintar();return;}
 if(t.dataset.leido){await marcar(t.dataset.leido);pintar();return;}
 if(t.dataset.ver){const m=mensajes.find(x=>x.id===t.dataset.ver);if(!m)return;await marcar(m.id);await verPlanificacion(m);}
});
setInterval(()=>{if(document.visibilityState==='visible')cargarMensajes();},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')cargarMensajes();});
