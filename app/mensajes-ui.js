// Mensajes con los alumnos (versión web, solo el profesional): una conversación por alumno.
// A la izquierda, los alumnos (los que tienen mensajes sin leer primero); a la derecha, la conversación
// con burbujas de los dos lados, la sesión de la que habla el alumno y cómo se sintió, y un cuadro para
// escribirle. El profesional ve «Visto» cuando el alumno abrió lo suyo. Se revisa cada minuto
// (cada 6 segundos con la ventana abierta).
// Cada mensaje se puede responder o (si es tuyo) eliminar, y puedes adjuntar una sesión o un ejercicio.
// Cada persona de la consulta es un contacto: queda lista para escribirle apenas entra a su app por primera vez.
// Arriba de la lista está Soporte NuTraining: la conversación con la administración (la cuenta que administra no la tiene).
import {icon} from './icons.js';
import {porTramos,conPausa} from './listas.js';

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

// Hace cuánto usó su app. «En línea» significa que la tuvo abierta en los últimos minutos.
function haceCuanto(f){const m=Math.round((Date.now()-new Date(f))/6e4);if(m<60)return `hace ${Math.max(m,3)} min`;if(diaClave(f)===diaClave(new Date()))return 'hoy a las '+hora(f);if(diaClave(f)===diaClave(new Date(Date.now()-864e5)))return 'ayer a las '+hora(f);return 'el '+new Date(f).toLocaleDateString('es-CL',{day:'numeric',month:'short'}).replace('.','');}
const estadoDe=c=>c.soporte?'Dudas de la app y de tu cuenta':c.conectado?'En línea':c.visto?'Visto '+haceCuanto(c.visto):c.activo?'Alumno con cuenta activa':c.invitado?'Invitación enviada, aún no entra':c.mensajes.length?'Sin acceso a la app':'Aún no tiene acceso a la app';
const FILTROS=[['todos','Todos',c=>!c.archivado],['nuevos','No leídos',c=>c.noLeidos>0],['linea','En línea',c=>c.conectado&&!c.archivado],['nutricion','Nutrición',c=>c.nutricion&&!c.archivado],['entreno','Entrenamiento',c=>c.entreno&&!c.archivado],['ambos','Ambos',c=>c.nutricion&&c.entreno&&!c.archivado],['invitar','Sin cuenta',c=>!c.activo&&!c.archivado],['archivados','Archivados',c=>c.archivado]];
const VACIO={nuevos:'No tienes mensajes sin leer.',linea:'Nadie está en línea ahora.',nutricion:'Nadie en nutrición.',entreno:'Nadie en entrenamiento.',ambos:'Nadie lleva nutrición y entrenamiento a la vez.',invitar:'Todas tus personas ya entraron a su app.',archivados:'No tienes conversaciones archivadas.'};
let conversaciones=[],noLeidos=0,alCambiar=()=>{},actual=null,cargada=false;
const borradores=new Map(),adjuntos=new Map(),sesionesDe=new Map(); // por alumno: texto, {ref,cita} y sus sesiones
let acciones=null,borrar=null,selector=false;
const adj=()=>{let a=adjuntos.get(actual);if(!a)adjuntos.set(actual,a={ref:null,cita:null});return a;};
const extracto=t=>t.length>70?t.slice(0,70)+'…':t;
const SOPORTE='soporte',rutaDe=id=>id===SOPORTE?'/api/soporte':'/api/mensajes/conversacion/'+encodeURIComponent(id),alumnosDe=()=>conversaciones.filter(c=>!c.soporte);
const sello=c=>`<span class="nt-chat-foto${c.conectado?' es-conectado':''}">${selloDe(c)}</span>`;
const selloDe=c=>c.soporte?`<span class="nt-chat-sello" aria-hidden="true">${icon('life-buoy',{size:20})}</span>`:c.foto?`<img class="nt-mensaje-avatar nt-avatar" src="${esc(c.foto)}" alt="">`:`<span class="nt-mensaje-avatar" aria-hidden="true">${esc(iniciales(c.nombre))}</span>`;
export const resumenMensajes=()=>({noLeidos,total:alumnosDe().reduce((n,c)=>n+(c.deAlumno||0),0)});
export function alCambiarMensajes(fn){alCambiar=fn;}

const dialogo=document.createElement('dialog');dialogo.id='nt-mensajes';dialogo.className='nt-alumnos nt-mensajes nt-chat';dialogo.setAttribute('aria-labelledby','nt-mensajes-titulo');
dialogo.innerHTML=`<div class="nt-chat-marco">
 <aside class="nt-chat-lista" aria-label="Contactos">
  <div class="nt-chat-lista-cab"><h2 id="nt-mensajes-titulo">Mensajes</h2><button type="button" class="nt-alumnos-cerrar nt-chat-cerrar-movil" data-cerrar aria-label="Cerrar">${icon('x')}</button></div>
  <label class="nt-chat-buscar">${icon('search',{size:16})}<span class="sr-only">Buscar por nombre</span><input type="search" placeholder="Buscar por nombre" data-buscar autocomplete="off"></label>
  <div class="nt-chat-filtros" role="group" aria-label="Filtrar contactos">${FILTROS.map(([id,n])=>`<button type="button" data-chat-filtro="${id}" aria-pressed="${id==='todos'}">${n}<span></span></button>`).join('')}</div>
  <ul class="nt-chat-personas" role="list"></ul>
 </aside>
 <section class="nt-chat-hilo"></section>
</div>`;
document.body.append(dialogo);
const $=s=>dialogo.querySelector(s);
let filtro='',cual='todos';
const sinTildes=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),reciente=f=>f&&Date.now()-new Date(f)<7*864e5;

function persona(c){
 const ult=c.mensajes.at(-1),previa=ult?(ult.autor==='profesional'?'Tú: ':'')+ult.texto:c.soporte?'¿Dudas con la app? Escríbenos':c.activo?(reciente(c.desde)?'Ya entró a su app. Salúdale':'Sin mensajes todavía'):c.invitado?'Invitación enviada':'Sin acceso a la app';
 return `<li><button type="button" class="nt-chat-persona${c.patientId===actual?' es-actual':''}${c.activo?'':' sin-cuenta'}${c.noLeidos?' tiene-nuevos':''}" data-conv="${esc(c.patientId)}" aria-current="${c.patientId===actual?'true':'false'}">
  ${sello(c)}
  <span class="nt-chat-persona-txt"><span class="nt-chat-persona-fila"><strong>${esc(c.nombre)}${c.conectado?'<span class="sr-only"> (en línea)</span>':''}</strong><time>${esc(corto(ult?.fecha))}</time></span>
   <span class="nt-chat-persona-fila"><span class="nt-chat-previa">${esc(previa)}</span>${c.noLeidos?`<span class="nt-chat-cuenta" aria-label="${c.noLeidos} sin leer">${c.noLeidos}</span>`:''}</span></span>
 </button></li>${c.soporte?'<li class="nt-chat-separa" aria-hidden="true"></li>':''}`;
}
function pintarLista(){
 const f=sinTildes(filtro.trim()),regla=FILTROS.find(x=>x[0]===cual)[2],busca=c=>!f||sinTildes(c.nombre).includes(f),lista=conversaciones.filter(c=>busca(c)&&(c.soporte?cual==='todos'||cual==='nuevos'&&c.noLeidos:regla(c)));
 const html=JSON.stringify(lista.map(c=>[c.patientId,c.nombre,c.foto?.length,c.conectado,c.activo,c.invitado,c.noLeidos,c.patientId===actual,c.mensajes.at(-1)?.id,c.mensajes.at(-1)?.autor,corto(c.mensajes.at(-1)?.fecha)])),nadie=(lista.some(c=>!c.soporte)?'':`<li class="nt-chat-nadie">${f?'Nadie con ese nombre.':VACIO[cual]||'Cuando agregues alumnos, aparecerán aquí para escribirles.'}</li>`),ul=$('.nt-chat-personas');
 // Se revisa seguido: si nada cambió, no se toca, y el foco y la posición quedan donde estaban.
 if(ul.dataset.html!==html){const foco=ul.contains(document.activeElement)?document.activeElement.dataset.conv:null;ul.dataset.html=html;porTramos(ul,lista,persona,{clave:'chat '+cual+f});if(nadie)ul.insertAdjacentHTML('beforeend',nadie);if(foco)ul.querySelector(`[data-conv="${CSS.escape(foco)}"]`)?.focus({preventScroll:true});}
 for(const b of dialogo.querySelectorAll('[data-chat-filtro]')){const id=b.dataset.chatFiltro,n=['nuevos','linea','archivados'].includes(id)?conversaciones.filter(c=>!c.soporte&&FILTROS.find(x=>x[0]===id)[2](c)).length:0;b.setAttribute('aria-pressed',String(id===cual));b.querySelector('span').textContent=n||'';}
}
const buscarLista=conPausa(()=>pintarLista());
function pintarEstado(){
 const c=conversaciones.find(x=>x.patientId===actual),p=$('.nt-chat-quien p');if(!c||!p)return;
 p.textContent=estadoDe(c);p.classList.toggle('es-conectado',!!c.conectado);$('.nt-chat-cab .nt-chat-foto')?.classList.toggle('es-conectado',!!c.conectado);
}
function burbuja(m,porId,nombre){
 const mio=m.autor==='profesional',fijo=m.enviando||actual===SOPORTE,cita=m.respondeA?porId.get(m.respondeA):null,abierto=acciones===m.id;
 return `<li class="nt-burbuja ${mio?'es-mia':'es-suya'}${m.enviando?' es-enviando':''}" data-msj="${esc(m.id)}">
  ${cita?`<button type="button" class="nt-cita" data-ir-msj="${esc(cita.id)}"><b>${cita.autor==='profesional'?'Tú':esc(nombre)}</b><span>${esc(extracto(cita.texto))}</span></button>`:''}
  ${m.tipo&&m.tipo!=='mensaje'?`<span class="nt-burbuja-sesion">${icon(m.tipo==='anuncio'?'megaphone':'info',{size:14})}${m.tipo==='anuncio'?'Novedades':'Tu cuenta'}</span>`:''}
  ${m.sesion?`<span class="nt-burbuja-sesion">${icon('dumbbell',{size:14})}${esc(m.sesion)}${m.parte?' · '+esc(m.parte):''}${m.fechaSesion?' · '+esc(fechaSesion(m.fechaSesion)):''}</span>`:''}
  ${m.sensacion?`<span class="nt-mensaje-sensacion es-${esc(m.sensacion)}">${esc(SENSACION[m.sensacion]||'')}</span>`:''}
  ${m.registro?.length&&/^Registré lo que hice/.test(m.texto)?'':`<p>${esc(m.texto)}</p>`}${m.registro?.length?`<ul class="nt-registro" aria-label="Lo que hizo">${m.registro.map(r=>`<li><span>${esc(r.parte)}</span><b>${esc([r.series&&r.reps?r.series+' × '+r.reps:r.series?r.series+' series':r.reps?r.reps+' reps':'',r.carga].filter(Boolean).join(' · '))}</b></li>`).join('')}</ul>`:''}
  <span class="nt-burbuja-pie"><time datetime="${esc(m.fecha)}">${hora(m.fecha)}</time>${mio?(m.enviando?'<span>Enviando…</span>':m.leido?`<span class="nt-visto">${icon('check-check',{size:14})}Visto</span>`:`<span>${icon('check',{size:14})}Enviado</span>`):''}
   ${fijo?'':`<button type="button" class="nt-msj-mas" data-mas="${esc(m.id)}" aria-expanded="${abierto}" aria-label="Responder o eliminar">${icon('ellipsis',{size:16})}</button>`}</span>
  ${abierto?(borrar===m.id?`<div class="nt-msj-acciones es-confirmar" role="alertdialog" aria-label="Confirmar eliminación"><span>¿Eliminar este mensaje? Se borra también del teléfono de tu alumno.</span><div><button type="button" data-no-borrar>Cancelar</button><button type="button" class="es-peligro" data-si-borrar="${esc(m.id)}">${icon('trash-2',{size:14})}Sí, eliminar</button></div></div>`
   :`<div class="nt-msj-acciones"><button type="button" data-responder="${esc(m.id)}">${icon('reply',{size:14})}Responder</button>${mio?`<button type="button" data-borrar="${esc(m.id)}">${icon('trash-2',{size:14})}Eliminar</button>`:''}</div>`):''}
 </li>`;
}
// Solo la lista de mensajes: así llegan mensajes nuevos sin interrumpir lo que estás escribiendo.
function pintarMensajes(abajo=false){
 const c=conversaciones.find(x=>x.patientId===actual),lista=$('.nt-chat-mensajes');if(!c||!lista)return;
 const pegado=abajo||lista.scrollHeight-lista.scrollTop-lista.clientHeight<60,antes=lista.scrollTop,porId=new Map(c.mensajes.map(m=>[m.id,m])),nombre=c.nombre.split(' ')[0];
 let dia='',items='';
 for(const m of c.mensajes){const d=diaClave(m.fecha);if(d!==dia){dia=d;items+=`<li class="nt-chat-dia"><span>${esc(etiquetaDia(m.fecha))}</span></li>`;}items+=burbuja(m,porId,nombre);}
 if(!c.soporte&&!c.completa&&c.mensajes.length)items='<li class="nt-chat-inicio">Cargando la conversación…</li>';
 lista.innerHTML=items||(c.soporte?'<li class="nt-chat-inicio">Escríbenos si algo no funciona o tienes una duda. No incluyas datos de tus alumnos.</li>':'')||(!c.activo?`<li class="nt-chat-inicio">Aún no hay mensajes con ${esc(nombre)}.</li>`:'')||`<li class="nt-chat-inicio">Escríbele a ${esc(nombre)} para comenzar. Lo verá en su teléfono, en la pestaña Mensajes.</li>`;
 lista.scrollTop=pegado?lista.scrollHeight:antes;
}
// Sobre el cuadro de texto: la sesión o el mensaje al que te refieres, y la lista para elegir sesión.
function pintarAdjuntos(){
 const caja=$('.nt-chat-adjuntos'),c=conversaciones.find(x=>x.patientId===actual);if(!caja||!c)return;
 const a=adj(),cita=a.cita?c.mensajes.find(m=>m.id===a.cita):null,ses=sesionesDe.get(actual);
 let h='';
 if(selector){
  h+=`<div class="nt-selector" role="group" aria-label="Elegir sesión"><div class="nt-selector-cab"><strong>¿Sobre qué sesión?</strong><button type="button" class="nt-quitar" data-cerrar-selector aria-label="Cerrar">${icon('x',{size:16})}</button></div>`;
  if(!ses)h+='<p>Cargando sesiones…</p>';
  else if(!ses.length)h+='<p>Aún no tiene sesiones publicadas en las últimas semanas.</p>';
  else h+=`<ul>${ses.map(x=>{const el=a.ref?.sessionId===x.id;return `<li class="${el?'es-elegida':''}"><button type="button" class="nt-selector-sesion" data-sesion="${esc(x.id)}" aria-pressed="${el}"><span>${esc(x.titulo)}</span><small>${esc(fechaSesion(x.fecha))}</small></button>
   ${el&&x.partes.length?`<div class="nt-selector-partes">${['',...x.partes].map((n,i)=>`<button type="button" data-parte="${i}">${esc(n||'Toda la sesión')}</button>`).join('')}</div>`:''}</li>`;}).join('')}</ul>`;
  h+='</div>';
 }
 const chip=(ic,t,q,l)=>`<span class="nt-adjunto">${icon(ic,{size:14})}<span>${esc(t)}</span><button type="button" class="nt-quitar" ${q} aria-label="${l}">${icon('x',{size:14})}</button></span>`;
 if(cita||a.ref)h+=`<div class="nt-adjuntos-chips">${cita?chip('reply','Respondes: '+extracto(cita.texto),'data-quitar-cita','Quitar respuesta'):''}${a.ref?chip('dumbbell',a.ref.sesion+(a.ref.parte?' · '+a.ref.parte:''),'data-quitar-ref','Quitar sesión'):''}</div>`;
 caja.innerHTML=h;
 $('.nt-chat-sesion')?.setAttribute('aria-expanded',String(selector));
}
async function abrirSelector(){
 selector=!selector;pintarAdjuntos();
 if(!selector)return;
 const id=actual;
 try{const d=await pedir('/api/mensajes/conversacion/'+encodeURIComponent(id)+'/sesiones');sesionesDe.set(id,d.sesiones);}catch(err){if(!sesionesDe.has(id))sesionesDe.set(id,[]);}
 if(actual===id&&selector)pintarAdjuntos();
}
function pintarHilo(){
 const c=conversaciones.find(x=>x.patientId===actual),h=$('.nt-chat-hilo');
 dialogo.classList.toggle('con-hilo',!!c);
 if(!c){h.innerHTML=`<button type="button" class="nt-alumnos-cerrar nt-chat-cerrar" data-cerrar aria-label="Cerrar">${icon('x')}</button>
  <div class="nt-chat-vacio">${icon('messages-square',{size:28})}<p><b>${alumnosDe().length?'Elige una conversación':'Aún no tienes contactos'}</b>${alumnosDe().length?'Aquí ves todo lo que se han escrito, sesión por sesión.':'Agrega a tu primera persona en Alumnos y aparecerá aquí.'}</p></div>`;return;}
 const b=borradores.get(c.patientId)||'';
 h.innerHTML=`<header class="nt-chat-cab">
   <button type="button" class="nt-chat-volver" data-volver aria-label="Volver a la lista">${icon('chevron-left')}</button>
   ${sello(c)}
   <div class="nt-chat-quien"><h3>${esc(c.nombre)}</h3><p class="${c.conectado?'es-conectado':''}">${esc(estadoDe(c))}</p></div>
   ${c.soporte?'':`<button type="button" class="quiet nt-chat-plan" data-ver="${esc(c.patientId)}">${icon('calendar-days',{size:16})}<span>Ver su planificación</span></button>${c.activo||c.invitado?`<button type="button" class="quiet nt-chat-plan" data-archivar="${!c.archivado}">${icon(c.archivado?'undo-2':'archive',{size:16})}<span>${c.archivado?'Sacar del archivo':'Archivar'}</span></button>`:''}`}
   <button type="button" class="nt-alumnos-cerrar nt-chat-cerrar" data-cerrar aria-label="Cerrar">${icon('x')}</button>
  </header>
  <ol class="nt-chat-mensajes" aria-live="polite"></ol>
  ${c.activo?`<div class="nt-chat-adjuntos"></div><form class="nt-chat-escribir" data-escribir>
   ${c.soporte?'<span></span>':`<button type="button" class="nt-chat-sesion" data-selector aria-expanded="false" aria-label="Hablar de una sesión">${icon('dumbbell',{size:18})}<span>Sesión</span></button>`}
   <label class="sr-only" for="nt-chat-texto">Mensaje para ${esc(c.nombre)}</label>
   <textarea id="nt-chat-texto" rows="1" maxlength="2000" placeholder="${c.soporte?'Escribe a NuTraining':'Escribe a '+esc(c.nombre.split(' ')[0])}…">${esc(b)}</textarea>
   <button type="submit" class="primary">${icon('send',{size:16})}<span>Enviar</span></button>
   <p class="nt-chat-ayuda">Enter envía · Shift + Enter hace otra línea</p>
  </form>`:`<div class="nt-chat-sin"><p>${c.invitado?`${esc(c.nombre.split(' ')[0])} aún no entra a su app. Cuando lo haga, podrás escribirle aquí.`:c.mensajes.length?'Esta persona ya no tiene acceso a la app, así que no puede recibir mensajes nuevos.':`Dale acceso a la app a ${esc(c.nombre.split(' ')[0])} y podrán escribirse.`}</p><button type="button" class="nt-button accent" data-acceso="${esc(c.patientId)}">${icon('user-plus',{size:16})}${c.invitado?'Ver su invitación':'Dar acceso'}</button></div>`}`;
 pintarMensajes(true);pintarAdjuntos();
 ajustarAlto(h.querySelector('textarea'));
}
const ajustarAlto=t=>{if(!t)return;t.style.height='auto';t.style.height=Math.min(t.scrollHeight,160)+'px';};
function pintar(){pintarLista();pintarHilo();}

async function abrirConversacion(id,foco=true){
 if(id!==actual){acciones=borrar=null;selector=false;}
 actual=id;pintar();
 let c=conversaciones.find(x=>x.patientId===id);
 if(c&&!c.soporte&&!c.completa)traerHilo(id).then(()=>{if(actual===id)pintarMensajes(true);});
 if(foco&&matchMedia('(pointer:fine)').matches)setTimeout(()=>$('#nt-chat-texto')?.focus({preventScroll:true}),40);
 if(c?.noLeidos){const n=c.noLeidos;c.noLeidos=0;noLeidos=Math.max(0,noLeidos-n);c.mensajes.forEach(m=>{if(m.autor==='alumno')m.leido=true;});pintarLista();alCambiar();
  try{await pedir(rutaDe(id)+(id===SOPORTE?'/leido':'/leida'),{method:'POST'});}catch{}}
}
// Los mensajes de una persona se piden al abrir su conversación; la lista solo trae el último de cada una.
const hilos=new Map();
function ponerHilo(c){const h=hilos.get(c.patientId);if(h&&(h.at(-1)?.id||'')===(c.mensajes.at(-1)?.id||'')){c.mensajes=h;c.completa=true;}else if(!c.mensajes.length)c.completa=true;}
async function traerHilo(id){try{const {mensajes}=await pedir(rutaDe(id));hilos.set(id,mensajes);const c=conversaciones.find(x=>x.patientId===id);if(c){const temp=c.mensajes.filter(m=>m.enviando);c.mensajes=temp.length?[...mensajes,...temp]:mensajes;c.completa=true;}}catch{}}
const fotos=new Map();
// Pacientes muestra la misma foto, conexión y mensajes sin leer: se avisa solo si algo cambió.
let firma='';function avisarPersonas(){const m=new Map(conversaciones.filter(c=>!c.soporte).map(c=>[c.patientId,{foto:c.foto||'',activo:c.activo,conectado:c.conectado,noLeidos:c.noLeidos}])),f=JSON.stringify([...m]);if(f===firma)return;firma=f;window.ntPersonas=m;document.dispatchEvent(new CustomEvent('nt-personas'));}
export async function cargarMensajes(conFotos=!fotos.size){
 const pendientes=conversaciones.flatMap(c=>c.mensajes.filter(m=>m.enviando).map(m=>[c.patientId,m]));
 try{const [d,s]=await Promise.all([pedir('/api/mensajes?resumen=1'+(conFotos?'':'&fotos=0')),window.ntCuenta?.admin?null:pedir('/api/soporte').catch(()=>null),dialogo.open&&actual&&actual!==SOPORTE?traerHilo(actual):null]);conversaciones=d.conversaciones||[];for(const c of conversaciones){if(c.patientId===actual&&hilos.has(actual)){c.mensajes=hilos.get(actual);c.completa=true;}else ponerHilo(c);}for(const c of conversaciones)if(conFotos)fotos.set(c.patientId,c.foto||'');else c.foto=fotos.get(c.patientId)||'';avisarPersonas();noLeidos=d.noLeidos||0;cargada=true;
  if(s?.disponible){const mensajes=s.mensajes.map(m=>({...m,autor:m.autor==='profesional'?m.autor:'alumno'})),n=mensajes.filter(m=>m.autor==='alumno'&&!m.leido).length;conversaciones.unshift({patientId:SOPORTE,soporte:true,completa:true,nombre:'Soporte NuTraining',activo:true,noLeidos:n,mensajes});noLeidos+=n;}}catch{return;}
 for(const [id,m] of pendientes)conversaciones.find(c=>c.patientId===id)?.mensajes.push(m);
 if(dialogo.open){
  const c=conversaciones.find(x=>x.patientId===actual);
  pintarLista();if($('.nt-chat-mensajes')&&!!$('[data-escribir]')===!!c?.activo){pintarMensajes();pintarEstado();}else pintarHilo();
  if(c?.noLeidos)abrirConversacion(actual,false);
 }
 alCambiar();
}
export async function abrirMensajes(patientId=null){
 if(!dialogo.open){pintar();dialogo.showModal();}
 if(!cargada)await cargarMensajes();
 const ancho=matchMedia('(min-width: 861px)').matches;
 const destino=patientId||actual||(ancho?(conversaciones.find(c=>c.noLeidos)||alumnosDe().find(c=>c.mensajes.length))?.patientId:null);
 if(patientId&&conversaciones.find(c=>c.patientId===patientId)?.archivado)cual='archivados';else if(patientId)cual='todos';
 if(destino)await abrirConversacion(destino);else pintar();
 cargarMensajes(true);
}

async function verPlanificacion(id){
 dialogo.close();
 [...document.querySelectorAll('.office-rail nav button')].find(b=>b.textContent.trim()==='Planificación')?.click();
 for(let i=0;i<30;i++){const p=document.querySelector(`[data-nt="pick-person"][data-id="${CSS.escape(id)}"]`);if(p){if(p.getAttribute('aria-pressed')!=='true')p.click();return;}await new Promise(r=>setTimeout(r,100));}
}
const ordenar=()=>conversaciones.sort((a,b)=>!!b.soporte-!!a.soporte||(b.noLeidos>0)-(a.noLeidos>0)||(b.activo||!!b.mensajes.length)-(a.activo||!!a.mensajes.length)||String(b.mensajes.at(-1)?.fecha||b.desde||'').localeCompare(String(a.mensajes.at(-1)?.fecha||a.desde||''))||a.nombre.localeCompare(b.nombre,'es'));
// El mensaje aparece al instante; si falla, vuelve al cuadro para reintentar.
async function enviar(form){
 const c=conversaciones.find(x=>x.patientId===actual),t=form.querySelector('textarea'),texto=t.value.trim();
 if(!c||!texto){t.focus();return;}
 const id=c.patientId,a={...adj()},temp={id:'tmp-'+Date.now(),autor:'profesional',texto,fecha:new Date().toISOString(),sesion:a.ref?.sesion||'',parte:a.ref?.parte||'',fechaSesion:a.ref?.fecha||'',respondeA:a.cita||'',enviando:true};
 t.value='';ajustarAlto(t);borradores.delete(id);adjuntos.delete(id);selector=false;acciones=null;form.querySelector('.nt-chat-error')?.remove();
 c.mensajes.push(temp);pintarAdjuntos();pintarMensajes(true);t.focus();
 const actualizar=fn=>{const x=conversaciones.find(y=>y.patientId===id);if(x){x.mensajes=x.mensajes.filter(m=>m.id!==temp.id);fn?.(x);}};
 try{const d=await pedir(rutaDe(id),{method:'POST',body:JSON.stringify({texto,sessionId:a.ref?.sessionId||'',parte:a.ref?.parte||'',respondeA:a.cita||''})});
  actualizar(x=>{if(!x.mensajes.some(m=>m.id===d.mensaje.id))x.mensajes.push(d.mensaje);x.mensajes.forEach(m=>{if(m.autor==='alumno')m.leido=true;});});
  ordenar();pintarLista();if(actual===id)pintarMensajes(true);alCambiar();}
 catch(err){actualizar();borradores.set(id,borradores.get(id)||texto);adjuntos.set(id,a);
  if(actual!==id)return;
  pintarHilo();const f=$('[data-escribir]');if(f){const p=document.createElement('p');p.className='nt-chat-error';p.setAttribute('role','alert');p.textContent=err.message;f.append(p);}}
}
async function eliminar(boton){
 const idMsj=boton.dataset.siBorrar,c=conversaciones.find(x=>x.patientId===actual);if(!c)return;
 boton.disabled=true;
 try{await pedir('/api/mensajes/'+idMsj,{method:'DELETE'});}
 catch(err){boton.disabled=false;boton.closest('.nt-msj-acciones').querySelector('span').textContent=err.message;return;}
 c.mensajes=c.mensajes.filter(m=>m.id!==idMsj);if(adj().cita===idMsj)adj().cita=null;acciones=borrar=null;
 pintarMensajes();pintarAdjuntos();pintarLista();alCambiar();
}
dialogo.addEventListener('input',e=>{
 if(e.target.matches('[data-buscar]')){filtro=e.target.value;buscarLista();return;}
 if(e.target.id==='nt-chat-texto'){borradores.set(actual,e.target.value);ajustarAlto(e.target);}
});
dialogo.addEventListener('keydown',e=>{
 if(e.target.id==='nt-chat-texto'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();enviar(e.target.form);}
});
dialogo.addEventListener('submit',e=>{const f=e.target.closest('[data-escribir]');if(!f)return;e.preventDefault();enviar(f);});
dialogo.addEventListener('click',async e=>{
 if(e.target===dialogo||e.target.closest('[data-cerrar]')){dialogo.close();return;}
 const t=e.target.closest('button');if(!t)return;
 if(t.dataset.chatFiltro){cual=t.dataset.chatFiltro;pintarLista();$('.nt-chat-personas').scrollTop=0;{const f=t.parentElement;f.scrollLeft=t.offsetLeft-f.offsetLeft-(f.clientWidth-t.offsetWidth)/2;}return;}
 if(t.dataset.acceso){const id=t.dataset.acceso,c=conversaciones.find(x=>x.patientId===id),m=await import('./alumnos-ui.js');dialogo.close();if(c?.invitado)await m.abrirAlumnos({patientId:id});else await m.darAccesoA(id);return;}
 if(t.dataset.archivar){const id=actual,archivar=t.dataset.archivar==='true',c=conversaciones.find(x=>x.patientId===id);t.disabled=true;
  try{await pedir(rutaDe(id)+'/archivar',{method:'POST',body:JSON.stringify({archivar})});c.archivado=archivar;if(archivar){actual=null;selector=false;}else cual='todos';pintar();(archivar?$('.nt-chat-persona'):$('[data-archivar]'))?.focus();}
  catch(err){t.disabled=false;$('.nt-chat-quien p').textContent=err.message;}return;}
 if(t.dataset.conv){await abrirConversacion(t.dataset.conv);return;}
 if(t.matches('[data-volver]')){actual=null;selector=false;acciones=null;pintar();return;}
 if(t.matches('[data-selector]')){await abrirSelector();return;}
 if(t.matches('[data-cerrar-selector]')){selector=false;pintarAdjuntos();return;}
 if(t.dataset.sesion){const x=sesionesDe.get(actual)?.find(y=>y.id===t.dataset.sesion);if(!x)return;adj().ref={sessionId:x.id,sesion:x.titulo,fecha:x.fecha,parte:''};if(!x.partes.length)selector=false;pintarAdjuntos();if(!x.partes.length)$('#nt-chat-texto')?.focus();return;}
 if(t.dataset.parte!==undefined){const r=adj().ref,x=sesionesDe.get(actual)?.find(y=>y.id===r?.sessionId);if(!x)return;r.parte=['',...x.partes][Number(t.dataset.parte)]||'';selector=false;pintarAdjuntos();$('#nt-chat-texto')?.focus();return;}
 if(t.matches('[data-quitar-ref]')){adj().ref=null;pintarAdjuntos();return;}
 if(t.matches('[data-quitar-cita]')){adj().cita=null;pintarAdjuntos();return;}
 if(t.dataset.mas){acciones=acciones===t.dataset.mas?null:t.dataset.mas;borrar=null;pintarMensajes();const li=$(`[data-msj="${CSS.escape(t.dataset.mas)}"]`);li?.scrollIntoView({block:'nearest'});li?.querySelector('[data-mas]')?.focus({preventScroll:true});return;}
 if(t.dataset.responder){adj().cita=t.dataset.responder;acciones=null;pintarMensajes();pintarAdjuntos();$('#nt-chat-texto')?.focus();return;}
 if(t.dataset.borrar){borrar=t.dataset.borrar;pintarMensajes();$('[data-no-borrar]')?.focus();return;}
 if(t.matches('[data-no-borrar]')){acciones=borrar=null;pintarMensajes();return;}
 if(t.dataset.siBorrar){await eliminar(t);return;}
 if(t.dataset.irMsj){const li=$(`[data-msj="${CSS.escape(t.dataset.irMsj)}"]`);if(li){li.scrollIntoView({block:'center',behavior:'smooth'});li.classList.add('es-senalado');setTimeout(()=>li.classList.remove('es-senalado'),1600);}return;}
 if(t.dataset.ver)await verPlanificacion(t.dataset.ver);
});
setInterval(()=>{if(document.visibilityState==='visible'&&!dialogo.open)cargarMensajes();},60000);
setInterval(()=>{if(document.visibilityState==='visible'&&dialogo.open)cargarMensajes();},6000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')cargarMensajes();});
