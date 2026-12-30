// Vista del alumno (versión web): su semana de entrenamiento, día por día, y su pauta de alimentación.
// Solo muestra lo que entrega la API (/api/alumno/semana): sus sesiones Publicadas o Completadas.
// Se actualiza sola: escucha su contador de cambios por Supabase Realtime y, de respaldo, vuelve a
// consultar al volver a la pestaña y cada minuto.
import {icon} from './icons.js';
import {avatar,abrirPerfil} from './perfil-ui.js';
import {iconoAlimento,imagenAlimento} from './food-visual.js';
import {abrirFicha} from './alimento-ficha.js';
import {preguntasBienestar,hidratacion} from './metricas-deportivas.js';
import {crearAppAlumno} from './alumno-app.js';
import {puedeInstalar,instalar,alCambiar as alCambiarInstalar,ocultadoHace,ocultar as ocultarInstalar,esIOS} from './instalar.js';

const DIA=864e5;
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fecha=s=>new Date(s+'T12:00:00');
const hoy=()=>iso(new Date());
const mover=(s,n)=>iso(new Date(fecha(s).getTime()+n*DIA));
const lunes=s=>mover(s,-((fecha(s).getDay()+6)%7));
const mayus=t=>t.charAt(0).toUpperCase()+t.slice(1);
const diaSemana=s=>mayus(fecha(s).toLocaleDateString('es-CL',{weekday:'long'}));
const diaMes=s=>fecha(s).toLocaleDateString('es-CL',{day:'numeric',month:'short'}).replace('.','');
const enlace=u=>{try{const x=new URL(String(u||''));return x.protocol==='https:'?x.href:'';}catch{return '';}};

function h(tag,attrs={},...hijos){
 const el=document.createElement(tag);
 for(const [k,v] of Object.entries(attrs||{})){if(v==null||v===false)continue;if(k==='class')el.className=v;else if(k.startsWith('on'))el.addEventListener(k.slice(2),v);else el.setAttribute(k,v===true?'':v);}
 for(const c of hijos.flat()){if(c==null||c===false)continue;el.append(c instanceof Node?c:document.createTextNode(String(c)));}
 return el;
}
const ico=(n,size=20)=>{const t=document.createElement('template');t.innerHTML=icon(n,{size});return t.content.firstChild;};
const SELLO='<svg viewBox="0 0 1000 1000" aria-hidden="true" focusable="false"><g class="orbs" fill="none" stroke="currentColor" stroke-width="5" vector-effect="non-scaling-stroke"><g class="orb o1"><ellipse pathLength="1" cx="462" cy="494" rx="430" ry="285" transform="rotate(40 462 494)"/></g><g class="orb o2"><ellipse pathLength="1" cx="482" cy="474" rx="360" ry="285" transform="rotate(75 482 474)"/></g><g class="orb o3"><ellipse pathLength="1" cx="582" cy="529" rx="395" ry="280" transform="rotate(50 582 529)"/></g></g><g fill="currentColor"><path d="M320 370H360L520 522V584L365 444V600H320Z"/><path d="M445 370H680L659 406H577V630H565L530 596V406H468Z"/></g></svg>';
const sello=clase=>{const s=h('span',{class:clase,'aria-hidden':'true'});s.innerHTML=SELLO;return s;};

// Ejercicios mencionados en un texto, convertidos en enlaces a su video.
function rico(texto,menciones=[]){
 const frag=document.createDocumentFragment(),valor=String(texto||'');
 const refs=(menciones||[]).filter(m=>m?.name&&enlace(m.videoUrl)).sort((a,b)=>b.name.length-a.name.length);
 if(!refs.length){frag.append(valor);return frag;}
 const re=new RegExp(refs.map(m=>m.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gi');let ultimo=0;
 for(const m of valor.matchAll(re)){if(m.index>ultimo)frag.append(valor.slice(ultimo,m.index));const ref=refs.find(r=>r.name.toLowerCase()===m[0].toLowerCase());frag.append(h('a',{href:enlace(ref.videoUrl),target:'_blank',rel:'noopener'},m[0]));ultimo=m.index+m[0].length;}
 if(ultimo<valor.length)frag.append(valor.slice(ultimo));return frag;
}

/* Sesiones hechas: se marcan solo en este dispositivo */
const claveHecha=id=>'nt-hecha-'+id;
// Una sesión con el esfuerzo registrado también cuenta como hecha, en cualquier teléfono.
const hecha=id=>{let v=null;try{v=localStorage.getItem(claveHecha(id));}catch{}return v===null?!!estado.datos?.reportes?.[id]?.rpe:v==='1';};
const marcar=(id,v)=>{try{localStorage.setItem(claveHecha(id),v?'1':'0');}catch{}};

const vistaInicial=()=>/alimentaci/.test(location.hash)?'nutricion':/controles/.test(location.hash)?'controles':/mensajes/.test(location.hash)?'mensajes':/entreno/.test(location.hash)?'entreno':'inicio';
let chatBajado=false;
let app,estado={moldeVisto:'',tiempoReceta:'',cargado:false,error:'',datos:null,semana:lunes(hoy()),abiertas:new Set(),cambiadas:new Set(),vivo:false,primera:true,vista:vistaInicial(),animar:true,nutricionNueva:false,borradores:new Map(),fbAbiertos:new Set(),chat:'',ref:null,cita:null,acciones:null,borrar:null,selector:false};
let firmas=new Map(),firmaNutricion='',version=-1,cargando=null,otraVez=false;
const num=(v,d=1)=>Number(v).toLocaleString('es-CL',{maximumFractionDigits:d});
const fechaLarga=s=>s?fecha(s).toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'}):'';
const mio=crearAppAlumno({h,ico,num,estado:()=>estado,pintar:()=>pintar(),irA:v=>irA(v),avisar:t=>avisar(t),hecha,hoy,mover,lunes,fecha,fechaLarga,diaSemana});
function irA(vista){if(estado.vista===vista)return;estado.vista=vista;estado.animar=true;if(vista==='nutricion')estado.nutricionNueva=false;try{history.replaceState(null,'',vista==='nutricion'?'#alimentacion':vista==='controles'?'#controles':vista==='mensajes'?'#mensajes':vista==='entreno'?'#entreno':location.pathname+location.search);}catch{}pintar();window.scrollTo({top:0});if(vista==='mensajes'){verMensajes();bajarChat();}}

// Un ejercicio con todo a la vista: series, repeticiones, carga, descanso, tempo y esfuerzo; las indicaciones
// del profesional debajo y, al final, lo que se han dicho sobre este ejercicio (con el botón para escribir).
const corto=v=>{const t=String(v||"").trim();return t&&t.length<=14?t:"";};
const DATOS=[['sets','Series'],['reps','Reps'],['load','Carga'],['rest','Descanso'],['tempo','Tempo'],['rpe','Esfuerzo']];
function ejercicio(b,s){
 const video=enlace(b.videoUrl),datos=DATOS.map(([k,n])=>[n,String(b[k]||'').trim()]).filter(([,v])=>v);
 const esfuerzo=v=>/^\d+(?:[.,]\d+)?$/.test(v)?v+'/10':v;
 return h('li',{class:'al-bloque al-ejercicio','data-parte':b.title||null},
  h('div',{class:'al-ejercicio-cab'},b.title?h('h5',{},b.title):h('h5',{},'Ejercicio'),
   h('div',{class:'al-ejercicio-acc'},video?h('a',{class:'al-video',href:video,target:'_blank',rel:'noopener','aria-label':'Ver video'+(b.title?' de '+b.title:'')},ico('play',16),h('span',{class:'al-video-txt'},'Video')):null,
    botonPreguntar(s,b.title))),
  datos.length?h('dl',{class:'al-datos'},datos.map(([n,v])=>h('div',{class:v.length>14?'es-largo':null},h('dt',{},n),h('dd',{},n==='Esfuerzo'?esfuerzo(v):v)))):null,
  /^(https:\/\/|data:image\/(jpeg|png|webp);base64,)/.test(String(b.imageUrl||''))?h('img',{class:'al-ej-imagen',src:b.imageUrl,alt:'Referencia de '+(b.title||'el ejercicio'),loading:'lazy',decoding:'async',referrerpolicy:'no-referrer'}):null,
  b.body?h('p',{class:'al-texto al-indicacion'},rico(b.body,b.mentions)):null,
  b.scaling?h('p',{class:'al-texto al-adaptacion'},h('strong',{},'Si te cuesta: '),rico(b.scaling,b.mentions)):null,
  comentariosParte(s,b.title));
}
// Lo que tú y tu profesional dijeron sobre esta parte de la sesión, y un campo para escribir ahí mismo.
function comentariosParte(s,parte){
 if(!parte||!estado.datos?.vinculado)return null;
 const msjs=(estado.datos.mensajes||[]).filter(m=>m.sessionId===s.id&&m.parte===parte).slice().reverse(),clave=s.id+'|'+parte,abierto=estado.comentando===clave;
 if(!msjs.length&&!abierto)return null;
 const id='al-cp-'+s.id+'-'+[...parte].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7).toString(36);
 return h('div',{class:'al-parte-notas'},
  msjs.length?h('ol',{class:'al-parte-lista'},msjs.flatMap(m=>[
   h('li',{class:'al-nota-parte es-'+(m.autor==='profesional'?'profe':'tuya')},h('span',{class:'al-nota-quien'},m.autor==='profesional'?'Tu profesional':'Tú'),m.registro?.length&&!m.texto?tablaRegistro(m.registro):h('p',{},m.texto),h('small',{},cuando(m.fecha))),
   m.respuesta&&!msjs.some(x=>x.respondeA===m.id)?h('li',{class:'al-nota-parte es-profe'},h('span',{class:'al-nota-quien'},'Tu profesional'),h('p',{},m.respuesta),m.respondido?h('small',{},cuando(m.respondido)):null):null])):null,
  abierto?h('form',{class:'al-parte-form',onsubmit:e=>{e.preventDefault();enviarParte(s,parte,e.currentTarget);}},
   h('label',{class:'al-oculto',for:id},'Mensaje sobre '+parte),
   h('textarea',{id,class:'al-msj',rows:'2',maxlength:'2000',placeholder:'Cuéntale cómo te fue con '+parte,oninput:e=>{estado.textoParte=e.target.value;}}),
   h('div',{class:'al-parte-acc'},h('button',{type:'button',class:'al-boton al-boton-suave',onclick:()=>{estado.comentando=null;estado.textoParte='';pintar();}},'Cancelar'),h('button',{type:'submit',class:'al-boton'},ico('send',16),'Enviar'))):null);
}
async function enviarParte(s,parte,form){
 const t=form.querySelector('textarea'),texto=t.value.trim();if(!texto){t.focus();return;}
 const boton=form.querySelector('[type=submit]');boton.disabled=true;
 try{const r=await fetch('/api/alumno/mensajes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s.id,texto,sensacion:'',parte,registro:[]})}),d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||'No se pudo enviar. Intenta de nuevo.');
  estado.datos.mensajes=[d.mensaje,...(estado.datos.mensajes||[])];estado.comentando=null;estado.textoParte='';pintar();avisar('Enviado. Tu profesional lo verá junto a este ejercicio.');}
 catch(e){boton.disabled=false;avisar(e.message||'No se pudo enviar.');}
}
// Un toque para escribirle a tu profesional sobre este ejercicio, ahí mismo.
function botonPreguntar(s,parte){
 if(!parte||!estado.datos?.vinculado)return null;
 const clave=s.id+'|'+parte,n=(estado.datos.mensajes||[]).filter(m=>m.sessionId===s.id&&m.parte===parte).length;
 return h('button',{type:'button',class:'al-preguntar','aria-label':'Escribir sobre '+parte,'aria-expanded':estado.comentando===clave?'true':'false',title:'Escribirle sobre este ejercicio',onclick:()=>comentarParte(s,parte)},ico('message-circle',16),n?h('span',{class:'al-preguntar-n'},String(n)):null);
}
function bloque(b,s){
 if(b.kind==='exercise')return ejercicio(b,s);
 const video=enlace(b.videoUrl),partes=[];
 if(b.kind==='circuit'){
  const linea=[b.format&&b.format!=='Libre'?b.format:'',b.rounds?b.rounds+' rondas':'',b.work?b.work+' s de trabajo':'',b.interval?b.interval+' s por intervalo':'',b.rest?'descanso '+b.rest:''].filter(Boolean);
  if(linea.length)partes.push(h('p',{class:'al-circuito'},linea.join(' · ')));
 }
 if(b.body){if(b.kind==='list'||b.kind==='circuit')partes.push(h('ul',{class:'al-lista'},b.body.split('\n').filter(x=>x.trim()).map(x=>h('li',{},rico(x,b.mentions)))));else partes.push(h('p',{class:'al-texto'},rico(b.body,b.mentions)));}
 if(b.scaling)partes.push(h('p',{class:'al-texto al-adaptacion'},h('strong',{},'Adaptación: '),rico(b.scaling,b.mentions)));
 if(video)partes.push(h('a',{class:'al-video',href:video,target:'_blank',rel:'noopener'},ico('play',16),'Ver video',b.title?h('span',{class:'al-oculto'},' de '+b.title):null));
 return h('li',{class:'al-bloque','data-parte':b.title||null},b.title?h('div',{class:'al-bloque-cab'},h('h5',{},b.title),botonPreguntar(s,b.title)):null,...partes,comentariosParte(s,b.title));
}

function detalle(s){
 const fases=[];for(const b of s.blocks||[]){const nombre=b.phase||'Sesión';let f=fases.find(x=>x.nombre===nombre);if(!f){f={nombre,bloques:[]};fases.push(f);}f.bloques.push(b);}
 const lista=hecha(s.id);
 return h('div',{class:'al-detalle'+(estado.recien===s.id?' al-abre':''),id:'al-detalle-'+s.id},
  s.goal?h('p',{class:'al-objetivo'},s.goal):null,
  fases.length?fases.map(f=>h('section',{class:'al-fase'},h('h4',{},f.nombre),h('ol',{class:'al-bloques'},f.bloques.map(b=>bloque(b,s)))))
  :h('p',{class:'al-texto'},'Esta sesión no tiene ejercicios cargados.'),
  feedback(s,lista));
}

/* Un solo lugar para hablar de la sesión: marcarla, contar cómo fue y escribir sobre una parte. */
function comentarParte(s,parte){
 const clave=s.id+'|'+parte;estado.comentando=estado.comentando===clave?null:clave;estado.textoParte='';pintar();
 if(estado.comentando)requestAnimationFrame(()=>{const f=[...document.querySelectorAll('.al-ejercicio,.al-bloque')].find(x=>x.dataset.parte===parte&&x.closest('#al-detalle-'+s.id))?.querySelector('.al-parte-form textarea');f?.focus({preventScroll:true});f?.closest('.al-parte-form')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});});
}
const partesSesion=s=>{const ej=(s.blocks||[]).filter(b=>b.kind==='exercise');return [...new Set((ej.length?ej:s.blocks||[]).map(b=>String(b.title||'').trim()).filter(Boolean))];};
/* Mensaje al entrenador sobre esta sesión: cómo le fue y un comentario. */
const SENSACIONES=[['facil','Fácil'],['bien','Bien'],['dificil','Difícil'],['molestia','Con molestia']];
const nombreSensacion=v=>SENSACIONES.find(x=>x[0]===v)?.[1]||'';
const cuando=f=>new Date(f).toLocaleString('es-CL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).replace('.','');
function feedback(s,lista=hecha(s.id)){
 const b=estado.borradores.get(s.id)||{texto:'',sensacion:''},previos=(estado.datos?.mensajes||[]).filter(m=>m.sessionId===s.id&&m.autor!=='profesional'&&!m.parte).slice().reverse();
 const area=h('textarea',{id:'al-msj-'+s.id,class:'al-msj',rows:'3',maxlength:'2000',placeholder:'¿Cómo te sentiste con la sesión? ¿Algo que ajustar para la próxima?',oninput:e=>{b.texto=e.target.value;estado.borradores.set(s.id,b);}});
 area.value=b.texto;
 const abierto=estado.fbAbiertos.has(s.id)||!!b.texto;
 const resumen=lista?(previos.length?'Le contaste a tu profesional cómo te fue':'Cuéntale a tu profesional cómo te fue'):(previos.length?previos.length+(previos.length===1?' mensaje enviado':' mensajes enviados'):'Márcala como hecha o escríbele sobre cualquier parte');
 const partes=partesSesion(s);
 const d=h('details',{id:'al-fb-panel-'+s.id,class:'al-feedback'+(lista?' es-hecha':''),open:abierto,ontoggle:e=>{e.currentTarget.open?estado.fbAbiertos.add(s.id):estado.fbAbiertos.delete(s.id);}},
  h('summary',{class:'al-feedback-cab'},
   h('span',{class:'al-feedback-icono','aria-hidden':'true'},ico(lista?'circle-check':'flag',18)),
   h('span',{class:'al-feedback-txt'},h('strong',{id:'al-fb-'+s.id},lista?'Sesión hecha':'¿Cómo te fue?'),h('small',{},resumen)),
   h('span',{class:'al-flecha'},ico('chevron-down'))),
  h('div',{class:'al-feedback-cuerpo'},
  h('button',{type:'button',class:'al-hecha-boton'+(lista?' es-hecha':''),'aria-pressed':lista?'true':'false',onclick:()=>{marcar(s.id,!lista);estado.fbAbiertos.add(s.id);pintar();if(!lista)setTimeout(()=>document.getElementById('al-msj-'+s.id)?.focus({preventScroll:true}),60);}},ico(lista?'check':'circle',18),lista?'Marcada como hecha':'Marcar como hecha'),
  h('p',{class:'al-cierre-sub'},lista?'Anota tu esfuerzo y, si quieres, escríbele a tu profesional.':'Anota tu esfuerzo, elige cómo te sentiste y escríbele a tu profesional.'),
  registroEsfuerzo(s),
  previos.length?h('ol',{class:'al-mensajes'},previos.map(m=>h('li',{class:'al-mensaje'},
   m.sensacion?h('span',{class:'al-sensacion es-'+m.sensacion},nombreSensacion(m.sensacion)):null,
   m.registro?.length?tablaRegistro(m.registro):h('p',{},m.texto),
   h('small',{},cuando(m.fecha)+' · ',m.leido?h('span',{class:'al-visto'},ico('check',14),'Visto'):'Enviado'),
   m.respuesta?h('div',{class:'al-respuesta'},h('span',{class:'al-meta'},'Tu profesional'+(m.respondido?' · '+cuando(m.respondido):'')),h('p',{},m.respuesta)):null))):null,
  h('div',{class:'al-sensaciones',role:'group','aria-label':'¿Cómo te fue?'},SENSACIONES.map(([v,t])=>h('button',{type:'button',class:'al-chip-sens es-'+v,'aria-pressed':b.sensacion===v?'true':'false',onclick:()=>{b.sensacion=b.sensacion===v?'':v;estado.borradores.set(s.id,b);estado.fbAbiertos.add(s.id);pintar();}},t))),
  estado.datos?.vinculado?registroSesion(s,b):null,
  h('label',{class:'al-oculto',for:'al-msj-'+s.id},'Mensaje para tu profesional'),
  area,
  h('div',{class:'al-feedback-pie'},
   previos.length?h('button',{type:'button',class:'al-boton al-boton-suave',onclick:()=>irA('mensajes')},ico('message-circle',16),'Ver la conversación'):null,
   h('button',{type:'button',class:'al-boton al-enviar','data-enviar':s.id,onclick:e=>enviarMensaje(s,e.currentTarget)},ico('send',16),'Enviar a mi profesional'))));
 return d;
}
/* Esfuerzo de la sesión: RPE de 1 a 10, minutos reales y, si quiere, kcal del reloj y peso antes y después. */
const ESFUERZO=['','Muy suave','Suave','Suave','Moderado','Moderado','Exigente','Muy exigente','Muy exigente','Casi al máximo','Al máximo'];
function registroEsfuerzo(s){
 if(!estado.datos?.vinculado||s.date>hoy())return null;
 const g=estado.datos.reportes?.[s.id];estado.reporteBorrador=estado.reporteBorrador||new Map();
 const b=estado.reporteBorrador.get(s.id)||{rpe:g?.rpe??null,minutos:g?.minutos??(s.duration||''),reloj:g?.reloj??'',pesoAntes:g?.pesoAntes??'',pesoDespues:g?.pesoDespues??'',liquido:g?.liquido??'',orina:g?.orina??''};
 const poner=(k,v)=>{b[k]=v;estado.reporteBorrador.set(s.id,b);},id='al-rpe-'+s.id;
 const salida=h('output',{for:id,class:'al-rpe-valor'},b.rpe?h('strong',{},String(b.rpe)):'–',h('span',{},b.rpe?ESFUERZO[Math.round(b.rpe)]:'Mueve el control'));
 const mostrar=v=>{salida.replaceChildren(h('strong',{},String(v)),h('span',{},ESFUERZO[v]));};
 const desl=h('input',{id,type:'range',min:'1',max:'10',step:'1',class:'al-rpe'+(b.rpe?'':' sin-valor'),'aria-valuetext':b.rpe?b.rpe+', '+ESFUERZO[Math.round(b.rpe)]:'Sin registrar',oninput:e=>{const v=Number(e.target.value);poner('rpe',v);e.target.classList.remove('sin-valor');e.target.setAttribute('aria-valuetext',v+', '+ESFUERZO[v]);mostrar(v);},onclick:e=>{if(!b.rpe){const v=Number(e.target.value);poner('rpe',v);e.target.classList.remove('sin-valor');mostrar(v);}}});
 desl.value=String(b.rpe||5);
 const campo=(k,etq,u,modo='decimal')=>h('label',{class:'al-reg-campo'},h('span',{},etq),h('span',{class:'al-con-unidad'},h('input',{type:'text',inputmode:modo,maxlength:'6',autocomplete:'off',value:String(b[k]??'').replace('.',','),oninput:e=>poner(k,e.target.value)}),h('small',{},u)));
 const hid=g?hidratacion({antes:g.pesoAntes,despues:g.pesoDespues,liquido:g.liquido,orina:g.orina,minutos:g.minutos||s.duration}):null;
 return h('section',{class:'al-esfuerzo','aria-label':'Tu esfuerzo'},
  h('div',{class:'al-esfuerzo-cab'},h('label',{for:id},'¿Cuánto te costó?'),salida),desl,
  h('p',{class:'al-rpe-extremos','aria-hidden':'true'},h('span',{},'1 · Muy suave'),h('span',{},'10 · Al máximo')),
  h('div',{class:'al-esfuerzo-campos'},campo('minutos','Duración','min','numeric'),campo('reloj','Tu reloj (opcional)','kcal','numeric')),
  h('details',{class:'al-registro',open:estado.pesoAbierto===s.id||null,ontoggle:e=>{if(e.currentTarget.open)estado.pesoAbierto=s.id;else if(estado.pesoAbierto===s.id)estado.pesoAbierto=null;}},h('summary',{},ico('droplet',16),h('span',{},'Peso antes y después'),h('small',{},'opcional'),h('span',{class:'al-flecha'},ico('chevron-down'))),
   h('p',{class:'al-nota'},'Pésate con poca ropa y seca, justo antes y justo después. Sirve para saber cuánto líquido pierdes.'),
   h('div',{class:'al-esfuerzo-campos'},campo('pesoAntes','Antes','kg'),campo('pesoDespues','Después','kg'),campo('liquido','Lo que bebiste','ml','numeric'),campo('orina','Orina (si mediste)','ml','numeric'))),
  hid?h('p',{class:'al-hidrata'+(hid.aviso?' es-aviso':'')},ico(hid.aviso?'circle-alert':'droplet',16),h('span',{},hid.reponer?(hid.aviso?'Perdiste más de 2 % de tu peso. ':'')+'Bebe entre '+num(hid.reponer[0],0)+' y '+num(hid.reponer[1],0)+' ml en las próximas horas.':'Terminaste sin perder peso.')):null,
  h('button',{type:'button',class:'al-boton',onclick:e=>guardarEsfuerzo(s,b,e.currentTarget)},ico('check',16),g?'Guardar cambios':'Guardar mi esfuerzo'));
}
async function guardarEsfuerzo(s,b,boton){
 if(!b.rpe){avisar('Mueve el control para indicar cuánto te costó.');document.getElementById('al-rpe-'+s.id)?.focus();return;}
 const n=v=>{const t=String(v??'').trim().replace(',','.');return t===''?null:Number.isFinite(Number(t))?Number(t):t;};boton.disabled=true;
 try{const r=await fetch('/api/alumno/reporte',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s.id,rpe:b.rpe,...Object.fromEntries(['minutos','reloj','pesoAntes','pesoDespues','liquido','orina'].map(k=>[k,n(b[k])]))})}),d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||'No se pudo guardar. Intenta de nuevo.');
  estado.datos.reportes={...(estado.datos.reportes||{}),[s.id]:d.reporte};estado.reporteBorrador.delete(s.id);marcar(s.id,true);estado.fbAbiertos.add(s.id);pintar();avisar('Guardado. Tu profesional ya lo puede ver.');}
 catch(e){boton.disabled=false;avisar(e.message||'No se pudo guardar.');}
}
/* Bienestar de hoy: cinco preguntas de 1 a 5. Se guarda al responder la última. */
function bienestarHoy(){
 const t=hoy(),g=(estado.datos.bienestar||[]).find(b=>b.fecha===t),b=estado.bienestarBorrador||(g?{...g}:{}),n=preguntasBienestar.filter(([k])=>b[k]).length;
 if(g&&!estado.bienestarAbierto)return h('div',{class:'al-bien-listo'},ico('circle-check',18),h('span',{},'Ya registraste cómo te sientes hoy'),h('button',{type:'button',class:'al-boton al-boton-suave',onclick:()=>{estado.bienestarAbierto=true;pintar();}},'Cambiar'));
 return h('details',{class:'al-bien',open:estado.bienestarAbierto||null,ontoggle:e=>{estado.bienestarAbierto=e.currentTarget.open;}},
  h('summary',{},ico('heart-pulse',20),h('span',{},h('strong',{},'¿Cómo te sientes hoy?'),h('small',{},n?n+' de 5 respondidas':'Cinco preguntas, menos de un minuto')),h('span',{class:'al-flecha'},ico('chevron-down'))),
  h('div',{class:'al-bien-cuerpo'},preguntasBienestar.map(([k,nombre,bajo,alto])=>h('fieldset',{},h('legend',{},nombre),h('div',{class:'al-escala'},[1,2,3,4,5].map(v=>h('button',{type:'button','data-bien':k+v,'aria-pressed':b[k]===v?'true':'false','aria-label':nombre+': '+v+' de 5'+(v===1?', '+bajo.toLowerCase():v===5?', '+alto.toLowerCase():''),onclick:()=>responder(k,v)},String(v)))),h('p',{'aria-hidden':'true'},h('span',{},bajo),h('span',{},alto))))));
}
async function responder(k,v){
 const t=hoy(),g=(estado.datos.bienestar||[]).find(b=>b.fecha===t),b=estado.bienestarBorrador={...(estado.bienestarBorrador||g||{}),[k]:v};estado.bienestarAbierto=true;pintar();document.querySelector(`[data-bien="${k+v}"]`)?.focus({preventScroll:true});
 if(!preguntasBienestar.every(([x])=>b[x]))return;
 try{const r=await fetch('/api/alumno/bienestar',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({...b,fecha:t})}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo guardar. Intenta de nuevo.');
  estado.datos.bienestar=[...(estado.datos.bienestar||[]).filter(x=>x.fecha!==t),d.bienestar];estado.bienestarBorrador=null;if(!g)estado.bienestarAbierto=false;pintar();avisar('Guardado. Tu profesional ya lo puede ver.');}
 catch(e){avisar(e.message||'No se pudo guardar.');}
}
// «Lo que hiciste»: series, repeticiones y carga reales de cada ejercicio. Viaja con el mensaje y tu profesional lo ve en su progreso.
function registroSesion(s,b){
 const ej=(s.blocks||[]).filter(x=>x.kind==='exercise'&&String(x.title||'').trim());if(!ej.length)return null;
 b.registro=b.registro||{};const n=Object.values(b.registro).filter(r=>r.carga||r.series||r.reps).length;
 const campo=(x,k,etq,ph,modo)=>{const t=String(x.title).trim(),r=b.registro[t]||{};return h('label',{class:'al-reg-campo'},h('span',{},etq),h('input',{type:'text',inputmode:modo,maxlength:k==='series'?'10':'40',autocomplete:'off',placeholder:ph||'—',value:r[k]||'',oninput:e=>{const v=e.target.value;b.registro[t]={...(b.registro[t]||{}),[k]:v};estado.borradores.set(s.id,b);}}));};
 return h('details',{class:'al-registro',open:estado.regAbiertos?.has(s.id)||n>0,ontoggle:e=>{estado.regAbiertos=estado.regAbiertos||new Set();e.currentTarget.open?estado.regAbiertos.add(s.id):estado.regAbiertos.delete(s.id);}},
  h('summary',{},ico('list-checks',16),h('span',{},'Anotar lo que hiciste'),n?h('small',{},n+(n===1?' ejercicio':' ejercicios')):h('small',{},'opcional'),h('span',{class:'al-flecha'},ico('chevron-down'))),
  h('p',{class:'al-nota'},'Escribe las series, repeticiones y carga que hiciste de verdad. Deja vacío lo que no quieras anotar.'),
  h('ol',{class:'al-reg-lista'},ej.map(x=>h('li',{class:'al-reg-fila'},
   h('span',{class:'al-reg-nombre'},String(x.title).trim(),x.sets||x.reps||x.load?h('small',{},'Plan: '+[x.sets&&x.reps?x.sets+' × '+x.reps:x.sets||x.reps,x.load].filter(Boolean).join(' · ')):null),
   h('div',{class:'al-reg-campos'},campo(x,'series','Series',corto(x.sets),'numeric'),campo(x,'reps','Reps',corto(x.reps),'text'),campo(x,'carga','Carga',corto(x.load),'text'))))));
}
function tablaRegistro(r){return h('ul',{class:'al-reg-enviado'},r.map(x=>h('li',{},h('span',{},x.parte),h('strong',{},[x.series&&x.reps?x.series+' × '+x.reps:x.series?x.series+' series':x.reps?x.reps+' reps':'',x.carga].filter(Boolean).join(' · ')))));}
const registroParaEnviar=b=>Object.entries(b.registro||{}).map(([parte,r])=>({parte,carga:String(r.carga||'').trim(),series:String(r.series||'').trim(),reps:String(r.reps||'').trim()})).filter(r=>r.carga||r.series||r.reps);
async function enviarMensaje(s,boton){
 const b=estado.borradores.get(s.id)||{texto:'',sensacion:''},texto=(document.getElementById('al-msj-'+s.id)?.value||b.texto).trim();
 const registro=registroParaEnviar(b);
 if(!texto&&!registro.length){avisar('Escribe un mensaje o anota lo que hiciste antes de enviarlo.');document.getElementById('al-msj-'+s.id)?.focus();return;}
 boton.disabled=true;
 try{const r=await fetch('/api/alumno/mensajes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s.id,texto,sensacion:b.sensacion,parte:'',registro})}),d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||'No se pudo enviar. Intenta de nuevo.');
  estado.datos.mensajes=[d.mensaje,...(estado.datos.mensajes||[])];estado.borradores.delete(s.id);pintar();avisar('Mensaje enviado. Tu profesional lo verá en sus mensajes.');}
 catch(e){boton.disabled=false;avisar(e.message||'No se pudo enviar.');}
}

function resumen(s){
 const nombres=(s.blocks||[]).filter(b=>b.kind==='exercise'&&b.title).map(b=>b.title);
 if(!nombres.length)return (s.blocks||[]).length?(s.blocks.length+' bloque'+(s.blocks.length>1?'s':'')):'';
 return nombres.length<=3?nombres.join(', '):nombres.slice(0,3).join(', ')+' y '+(nombres.length-3)+' más';
}

// Una sesión, siempre abierta: título, de qué se trata y todo el detalle debajo.
function tarjeta(s){
 const lista=hecha(s.id),nueva=estado.cambiadas.has(s.id);
 return h('article',{class:'al-sesion esta-abierta'+(lista?' es-hecha':'')+(nueva?' es-nueva':''),'aria-labelledby':'al-tit-'+s.id},
  h('header',{class:'al-sesion-cab'},
   h('span',{class:'al-sesion-texto'},
    h('span',{class:'al-meta'},[s.time||'',s.type,s.duration?s.duration+' min':''].filter(Boolean).join(' · ')||'Sesión'),
    h('h3',{class:'al-titulo',id:'al-tit-'+s.id},s.title||'Sesión de entrenamiento')),
   h('span',{class:'al-sesion-lado'},
    nueva?h('span',{class:'al-etiqueta al-etiqueta-nueva'},'Actualizada'):null,
    lista?h('span',{class:'al-etiqueta al-etiqueta-hecha'},ico('check',16),'Hecha'):null)),
  detalle(s));
}
// El día que se mira: hoy si está en la semana; si no, el primero con sesión.
function diaElegido(dias,ses){
 if(estado.dia&&dias.includes(estado.dia))return estado.dia;
 const t=hoy();if(dias.includes(t))return t;
 return ses.find(x=>dias.includes(x.date))?.date||dias[0];
}
function elegirDia(dia){estado.dia=dia;estado.comentando=null;estado.animarDia=true;pintar();}
// Sin profesional todavía: se une con su código, espera la respuesta o corrige el código.
const union={codigo:'',nombre:'',error:'',enviando:false,listo:false};
async function pedirUnion(metodo,datos){
 union.enviando=true;union.error='';pintar();
 try{const r=await fetch('/api/alumno/solicitud',{method:metodo,headers:{'Content-Type':'application/json'},body:datos?JSON.stringify(datos):undefined}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo enviar. Intenta de nuevo.');estado.datos.solicitud=d.solicitud;if(d.solicitud)try{localStorage.removeItem('nt-codigo');}catch{}}
 catch(e){union.error=e.message;}union.enviando=false;pintar();
}
function conectar(s){
 if(!union.listo){union.listo=true;const m=window.ntCuenta?.datos||{};try{union.codigo=localStorage.getItem('nt-codigo')||'';}catch{}union.codigo=union.codigo||String(m.codigo||'');union.nombre=window.ntCuenta?.perfil?.nombre||String(m.nombre||'');}
 const espera=s?.estado==='pendiente',correo=window.ntCuenta?.email||'';
 const pasos=h('ol',{class:'al-pasos'},h('li',{class:'es-listo'},'1. Tu cuenta'),h('li',espera?{class:'es-listo'}:{'aria-current':'step'},'2. Tu profesional'),h('li',espera?{'aria-current':'step'}:{},'3. Tu plan'));
 if(espera)return h('div',{class:'al-vacio al-unir'},pasos,h('h2',{},`Esperando a ${s.profesional}`),h('p',{},'Ya recibió tu solicitud. Cuando la acepte, tu plan aparece aquí solo.'),
  h('p',{class:'al-union-error',role:'alert'},union.error),h('button',{class:'al-boton al-boton-suave',type:'button',disabled:union.enviando,onclick:()=>pedirUnion('DELETE')},'Cancelar y usar otro código'));
 const cod=h('input',{id:'al-codigo',class:'al-codigo',value:union.codigo,maxlength:'9',autocomplete:'off',autocapitalize:'characters',spellcheck:'false',placeholder:'ABC234',required:true,oninput:e=>{union.codigo=e.target.value;}}),nom=h('input',{id:'al-union-nombre',value:union.nombre,maxlength:'80',autocomplete:'name',required:true,oninput:e=>{union.nombre=e.target.value;}});
 return h('div',{class:'al-vacio al-unir'},pasos,h('h2',{},'Únete a tu profesional'),
  h('p',{},s?.estado==='rechazada'?`${s.profesional} no aceptó tu solicitud. Conversa con tu profesional o usa otro código.`:'Escribe el código que te dio. Son 6 letras y números.'),
  h('form',{class:'al-union',novalidate:true,onsubmit:e=>{e.preventDefault();const c=cod.value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==6||nom.value.trim().length<2){union.error=c.length!==6?'El código tiene 6 letras y números.':'Escribe tu nombre y apellido.';pintar();return;}pedirUnion('POST',{codigo:c,nombre:nom.value});}},
   h('label',{for:'al-codigo'},'Código'),cod,h('label',{for:'al-union-nombre'},'Tu nombre y apellido'),nom,h('p',{class:'al-union-error',role:'alert'},union.error),h('button',{class:'al-boton',type:'submit',disabled:union.enviando},union.enviando?'Enviando…':'Enviar solicitud')),
  h('p',{class:'al-union-otra'},'¿No tienes código? Pídele que te invite con este correo: ',h('b',{},correo),'. ',h('a',{href:'../profesionales/'},'Aún no tengo profesional')));
}
function cuerpo(){
 const d=estado.datos;
 if(estado.error&&!d)return h('div',{class:'al-vacio'},h('h2',{},'No pudimos cargar tu entrenamiento'),h('p',{},estado.error),h('button',{class:'al-boton',type:'button',onclick:()=>cargar()},'Intentar de nuevo'));
 if(!estado.cargado)return h('p',{class:'al-cargando',role:'status'},'Cargando tu semana…');
 if(!d.vinculado)return conectar(d.solicitud);
 const dias=Array.from({length:7},(_,i)=>mover(estado.semana,i)),t=hoy();
 const deLaSemana=d.sesiones.filter(s=>s.date>=dias[0]&&s.date<=dias[6]),dia=diaElegido(dias,deLaSemana),delDia=deLaSemana.filter(s=>s.date===dia);
 const hechas=deLaSemana.filter(s=>hecha(s.id)).length,prox=d.sesiones.find(s=>s.date>dia);
 const animar=estado.animarDia;estado.animarDia=false;
 return h('div',{},
  // Tira de la semana: un toque y se ve ese día. El punto dice si hay sesión; el ticket, si está hecha.
  h('div',{class:'al-tira',role:'group','aria-label':'Días de la semana'},dias.map(x=>{
   const ses=deLaSemana.filter(s=>s.date===x),listas=ses.length&&ses.every(s=>hecha(s.id));
   return h('button',{type:'button',class:'al-tira-dia'+(x===t?' es-hoy':'')+(ses.length?' con-sesion':'')+(listas?' es-hecha':''),'aria-pressed':x===dia?'true':'false',
    'aria-label':diaSemana(x)+' '+diaMes(x)+(x===t?', hoy':'')+(ses.length?', '+ses.length+(ses.length===1?' sesión':' sesiones')+(listas?', hecha':''):', descanso'),onclick:()=>elegirDia(x)},
    h('span',{class:'al-tira-sem','aria-hidden':'true'},diaSemana(x).slice(0,3)),h('span',{class:'al-tira-num','aria-hidden':'true'},String(fecha(x).getDate())),
    h('span',{class:'al-tira-marca','aria-hidden':'true'},listas?ico('check',12):null));})),
  deLaSemana.length?h('p',{class:'al-cuenta'},h('span',{class:'al-progreso',role:'progressbar','aria-label':'Sesiones hechas esta semana','aria-valuemin':'0','aria-valuemax':String(deLaSemana.length),'aria-valuenow':String(hechas)},h('span',{style:'width:'+Math.round(hechas/deLaSemana.length*100)+'%'})),
   `${hechas} de ${deLaSemana.length} hecha${deLaSemana.length===1?'':'s'} esta semana`):null,
  h('section',{class:'al-dia-elegido'+(animar?' al-cambia':''),'aria-label':diaSemana(dia)+' '+diaMes(dia)},
   h('h2',{class:'al-dia-tit'},dia===t?'Hoy':diaSemana(dia),h('span',{},' · '+(dia===t?diaSemana(dia).toLowerCase()+' ':'')+diaMes(dia))),
   delDia.length?delDia.map(tarjeta)
   :h('div',{class:'al-descanso-card'},sello('al-hoy-orbitas'),h('h3',{},'Día de descanso'),
     prox?h('button',{type:'button',class:'al-boton al-boton-suave',onclick:()=>{if(prox.date>dias[6])estado.semana=lunes(prox.date);elegirDia(prox.date);}},h('span',{},'Siguiente: ',h('b',{},prox.title||'Sesión'),' · '+diaSemana(prox.date).toLowerCase()+' '+diaMes(prox.date))):h('p',{},'Aún no hay más sesiones publicadas.'))));
}

const DIAS_CORTOS=['lun','mar','mié','jue','vie','sáb','dom'];
const TIEMPOS=[['','Todas'],['desayuno','Desayuno y once'],['colacion','Colación'],['almuerzo','Almuerzo'],['cena','Cena']];
// Recetas de la consulta, en porciones de intercambio y por tiempo de comida.
function recetario(recetas,attrs){
 const t=estado.tiempoReceta,ver=recetas.filter(r=>!t||r.tiempos.includes(t));
 return h('section',{class:'al-nut-bloque al-entra al-recetario',...attrs},h('h2',{},'Recetas'),h('p',{class:'al-nota'},'Cada receta indica las porciones que usa de tu pauta.'),
  h('div',{class:'al-filtro',role:'group','aria-label':'Tiempo de comida'},TIEMPOS.filter(([id])=>!id||recetas.some(r=>r.tiempos.includes(id))).map(([id,n])=>h('button',{type:'button','aria-pressed':String(id===t),onclick:()=>{estado.tiempoReceta=id;estado.animar=false;pintar();[...app.querySelectorAll('.al-filtro button')].find(b=>b.getAttribute('aria-pressed')==='true')?.focus({preventScroll:true});}},n))),
  h('div',{class:'al-equivalencias'},ver.map(r=>h('details',{class:'al-grupo'},h('summary',{},h('span',{},r.nombre),r.minutos?h('small',{},r.minutos+' min'):null,h('span',{class:'al-flecha'},ico('chevron-down'))),
   h('div',{class:'al-receta'},h('ul',{class:'al-chips'},r.porciones.map(x=>h('li',{},num(x.porciones,2)+' P '+x.nombre.toLowerCase()))),r.ingredientes?h('h3',{},'Ingredientes'):null,r.ingredientes?h('p',{class:'al-texto'},r.ingredientes):null,r.preparacion?h('h3',{},'Preparación'):null,r.preparacion?h('p',{class:'al-texto'},r.preparacion):null)))));
}

/* Alimentación: la pauta Activa y la última evaluación corporal */
function inicioDia(){const d=estado.datos;return !estado.cargado||!d?.vinculado||(estado.error&&!d)?cuerpo():mio.inicio(bienestarHoy());}
function nutricion(){
 const d=estado.datos,n=d?.nutricion;
 if(estado.error&&!d)return cuerpo();
 if(!estado.cargado)return h('p',{class:'al-cargando',role:'status'},'Cargando tu pauta…');
 if(!d.vinculado)return cuerpo();
 if(!n)return h('div',{class:'al-vacio al-entra'},h('h2',{},'Tu pauta aún no está lista'),h('p',{},'Cuando tu profesional active tu plan de alimentación, aparecerá aquí con tus porciones, tus comidas y sus equivalencias.'));
 const pauta=n.pauta,e=n.evaluacion,partes=[];let i=0;const paso=()=>({style:'--i:'+(i++)});
 if(pauta){
  // Con moldes por tipo de día se abre el de hoy; los demás quedan a un toque.
  const ms=pauta.moldes||[],indice=(fecha(hoy()).getDay()+6)%7,deHoy=ms.find(m=>m.dias.includes(indice)),molde=ms.find(m=>m.id===estado.moldeVisto)||deHoy||ms[0]||null;
  const p=molde?{...pauta,energia:molde.energia,macros:molde.macros,comidas:molde.comidas,grupos:pauta.grupos.map(g=>g.libre?g:{...g,porciones:molde.porciones[g.id]||0}).filter(g=>g.libre||g.porciones>0)}:pauta;
  if(ms.length>1)partes.push(h('div',{class:'al-moldes al-entra',...paso(),role:'group','aria-label':'Pauta según el tipo de día'},ms.map(m=>h('button',{type:'button','aria-pressed':String(m===molde),onclick:()=>{estado.moldeVisto=m.id;estado.animar=false;pintar();[...app.querySelectorAll('.al-moldes button')].find(b=>b.getAttribute('aria-pressed')==='true')?.focus();}},h('strong',{},m.nombre),h('small',{},m===deHoy?'Hoy':m.dias.map(d=>DIAS_CORTOS[d]).join(', '))))));
  partes.push(h('section',{class:'al-nut-resumen al-entra',...paso()},
   h('div',{class:'al-nut-energia'},h('span',{class:'al-meta'},molde?(molde===deHoy?'Tu pauta de hoy · ':'')+molde.nombre:'Tu plan diario'),h('strong',{},num(p.energia,0)),h('span',{},'kcal al día')),
   p.macros.length?h('ul',{class:'al-macros'},p.macros.map(m=>h('li',{},h('span',{},m.nombre),h('strong',{},m.gramos+' g'),m.porcentaje!=null?h('small',{},num(m.porcentaje,0)+' %'):null))):null,
   h('p',{class:'al-nut-fecha'},[p.titulo,p.fecha?'desde el '+fechaLarga(p.fecha):''].filter(Boolean).join(' · '))));
  const llevas=mio.porcionesDia(p,molde);if(llevas)partes.push(h('section',{class:'al-nut-bloque al-entra',...paso()},h('h2',{},'Lo que llevas hoy'),h('p',{class:'al-nota'},'Desliza cada grupo según lo que has comido.'),llevas));
  partes.push(h('section',{class:'al-nut-bloque al-entra',...paso()},h('h2',{},'Porciones del día'),h('p',{class:'al-nota'},'P = porción. Toca un grupo para ver qué alimentos equivalen a 1 P: son alternativas para elegir, no para comer todas juntas. Toca un alimento para ver qué te aporta y por qué está en tu pauta.'),
   h('div',{class:'al-equivalencias'},p.grupos.map(g=>h('details',{class:'al-grupo'+(g.alimentos.length?'':' sin-lista'),id:'al-grupo-'+g.id},
    h('summary',{},h('strong',{class:'al-grupo-p'},g.libre?'A gusto':num(g.porciones,2)+' P'),h('span',{},g.nombre),g.alimentos.length?h('span',{class:'al-flecha'},ico('chevron-down')):null),
    g.porque?h('p',{class:'al-porque'},h('strong',{},'¿Por qué está en tu pauta? '),g.porque):null,
    h('ul',{class:'al-alimentos'},g.alimentos.map(a=>h('li',{},h('button',{type:'button',class:'al-alimento',onclick:()=>a.info&&abrirFicha({nombre:a.nombre,grupo:g.nombre,alumno:true,porcion:(g.libre?'Porción de referencia: ':'1 porción: ')+[a.medida,a.gramos?num(a.gramos,0)+' g':''].filter(Boolean).join(' · '),kcalGrupo:g.kcal,nota:a.info.nota,info:{...a.info,grupo:g.porque}})},imagenAlimento({imageUrl:a.imagen})?h('img',{class:'al-alimento-foto',src:a.imagen,alt:'',loading:'lazy'}):h('span',{class:'al-alimento-icono','aria-hidden':'true'},ico(iconoAlimento({name:a.nombre,group:g.id}),16)),h('span',{},a.nombre),h('small',{},g.libre?'A gusto':[a.medida,a.gramos?num(a.gramos,0)+' g':''].filter(Boolean).join(' · ')),a.info?ico('chevron-right',16):null)))))))));
  partes.push(h('section',{class:'al-nut-bloque al-entra',...paso()},h('h2',{},'Tus comidas'),
   h('ol',{class:'al-comidas'},p.comidas.map(m=>h('li',{class:'al-comida'},
    h('div',{class:'al-comida-cab'},h('h3',{},m.nombre),m.horario.trim()?h('span',{class:'al-fecha'},m.horario):null),
    m.intercambios.length?h('ul',{class:'al-chips'},m.intercambios.map(x=>h('li',{},num(x.porciones,2)+' P '+x.nombre.toLowerCase()))):h('p',{class:'al-nota'},'Sin porciones asignadas'),
    m.ejemplo?h('p',{class:'al-texto'},m.ejemplo):null)))));
  if(p.suplementos?.length)partes.push(h('section',{class:'al-nut-bloque al-entra',...paso()},h('h2',{},'Suplementos'),h('ul',{class:'al-suplementos'},p.suplementos.map(s=>h('li',{},h('strong',{},[s.nombre,s.marca].filter(Boolean).join(' · ')),s.dosis||s.horario?h('span',{},[s.dosis,s.horario].filter(Boolean).join(' · ')):null,s.nota?h('small',{},s.nota):null)))));
  if(p.indicaciones)partes.push(h('section',{class:'al-nut-bloque al-entra',...paso()},h('h2',{},'Indicaciones de tu profesional'),h('p',{class:'al-texto al-indicaciones'},p.indicaciones)));
  if(n.recetas?.length)partes.push(recetario(n.recetas,paso()));
  const guia=mio.guia(paso());if(guia)partes.push(guia);
 }
 if((n.controles||[]).length||e)partes.push(h('button',{type:'button',class:'al-ir-controles al-entra',...paso(),onclick:()=>irA('controles')},ico('ruler',20),h('span',{},h('strong',{},'Tus controles'),h('small',{},[n.controles?.[0]?.fecha?'Último: '+fechaLarga(n.controles[0].fecha):'',(n.proximoControl||e?.proximoControl)?'próximo: '+fechaLarga(n.proximoControl||e.proximoControl):''].filter(Boolean).join(' · '))),ico('chevron-right',20)));
 return h('div',{class:'al-nutricion'},partes);
}

/* Controles: cuándo es el próximo, cómo vas desde el primer control comparable y el historial.
   Las cifras vienen calculadas al guardar cada control; solo se comparan controles con el mismo método. */
const diasHasta=f=>Math.round((fecha(f)-fecha(hoy()))/864e5);
function cuandoControl(f){if(!f)return null;const d=diasHasta(f);return d===0?'Hoy':d===1?'Mañana':d>1?'En '+d+' días':'Pasó la fecha: confírmala con tu profesional';}
const INDICADORES=[['peso','Peso','kg',null],['grasa','Grasa corporal','%','metodoGrasa'],['musculo','Músculo','kg','metodoMusculo'],['cintura','Cintura','cm',null],['pliegues','Suma de 8 pliegues','mm','protocolo']];
function cambio(v,ref,u){if(ref==null||v==null)return null;const c=Math.round((v-ref)*10)/10;if(c===0)return 'sin cambio';return (c>0?'+':'−')+num(Math.abs(c),1)+' '+(u==='%'?'puntos':u);}
function controles(){
 const d=estado.datos;
 if(!estado.cargado)return h('p',{class:'al-cargando',role:'status'},'Cargando tus controles…');
 if(!d?.vinculado)return cuerpo();
 const n=d.nutricion||{},lista=n.controles||[],e=n.evaluacion,proximo=n.proximoControl||e?.proximoControl||'';
 const partes=[];let i=0;const paso=()=>({style:'--i:'+(i++)});
 const ult=lista[0],corta=f=>fecha(f).toLocaleDateString('es-CL',{day:'numeric',month:'short'}).replace('.','');
 // 1. Próximo control: la fecha y un tramo que va del último control a esa fecha, con hoy marcado.
 const faltan=proximo?diasHasta(proximo):null;
 let tramo=null;
 if(proximo&&ult&&ult.fecha<proximo){const total=Math.max(1,(fecha(proximo)-fecha(ult.fecha))/864e5),pasado=Math.min(total,Math.max(0,(fecha(hoy())-fecha(ult.fecha))/864e5)),pct=Math.round(pasado/total*100);
  tramo=h('div',{class:'al-ctl-tramo',style:'--al-avance:'+pct+'%',role:'img','aria-label':'Han pasado '+Math.round(pasado)+' de '+Math.round(total)+' días entre tu último control y el próximo.'},
   h('span',{class:'al-ctl-riel','aria-hidden':'true'},h('span',{class:'al-ctl-relleno'}),h('span',{class:'al-ctl-hoy'})),
   h('span',{class:'al-ctl-extremos','aria-hidden':'true'},h('span',{},'Último · '+corta(ult.fecha)),h('span',{},corta(proximo))));}
 partes.push(h('section',{class:'al-ctl-proximo al-entra',...paso()},
  h('p',{class:'al-ctl-rotulo'},'Próximo control'),
  proximo?h('p',{class:'al-ctl-fecha'},fecha(proximo).toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'})):h('p',{class:'al-ctl-fecha es-sin'},'Por definir'),
  h('p',{class:'al-ctl-falta'+(faltan<0?' es-pasado':'')},proximo?cuandoControl(proximo):'Lo acordarán juntos en tu próxima consulta.'),
  tramo,
  h('button',{type:'button',class:'al-ctl-escribir',onclick:()=>{estado.ref=null;irA('mensajes');enfocarChat();}},ico('message-circle',18),h('span',{},proximo?'Escribir sobre la fecha':'Pedir una fecha'))));
 if(!lista.length){
  partes.push(h('section',{class:'al-ctl-parte al-entra',...paso()},h('h2',{},'Aún no tienes controles'),h('p',{class:'al-ctl-texto'},'Cuando tu profesional registre tus medidas, aquí verás cada control y cómo vas cambiando.')));
  partes.push(...registros(proximo));return h('div',{class:'al-controles'},partes);
 }
 // 2. Cómo vas: cada medida con su valor actual y el cambio desde el primer control comparable (mismo método).
 const base=(k,m)=>{let ref=null;for(const c of lista.slice(1)){if(c[k]==null)continue;if(m&&c[m]!==ult[m])break;ref=c;}return ref;};
 const desde=new Set();
 const filas=INDICADORES.filter(([k])=>ult[k]!=null).map(([k,nombre,u,m])=>{const ref=base(k,m),c=ref?Math.round((ult[k]-ref[k])*10)/10:null;if(ref)desde.add(ref.fecha);
  return h('li',{class:'al-ctl-medida'},
   h('span',{class:'al-ctl-nombre'},nombre,m&&ult[m]&&k!=='pliegues'?h('small',{},ult[m].split(' ·')[0]):null),
   h('span',{class:'al-ctl-valor'},num(ult[k],1),h('small',{},u==='%'?' %':' '+u)),
   h('span',{class:'al-ctl-delta'},c==null?'—':c===0?'igual':[ico(c<0?'trending-down':'trending-up',16),num(Math.abs(c),1)+(u==='%'?' pts':' '+u)]));});
 if(filas.length)partes.push(h('section',{class:'al-ctl-parte al-entra',...paso()},
  h('div',{class:'al-ctl-cab'},h('h2',{},'Cómo vas'),desde.size===1?h('span',{},'desde el '+corta([...desde][0])):null),
  h('ul',{class:'al-ctl-medidas-lista'},filas),
  h('p',{class:'al-ctl-texto'},(ult.preliminar?'Este control es preliminar. ':'')+'Son estimaciones: varían un poco entre mediciones. Lo que importa es la tendencia, junto a cómo te sientes y rindes.')));
 {const c=mio.comparacion();if(c)partes.push(c);}
 // 3. Historial: una fila por control, con las mismas tres medidas en columnas.
 partes.push(h('section',{class:'al-ctl-parte al-entra',...paso()},
  h('div',{class:'al-ctl-cab'},h('h2',{},'Historial'),h('span',{},lista.length===1?'1 control':lista.length+' controles')),
  h('table',{class:'al-ctl-hist'},
   h('thead',{},h('tr',{},h('th',{scope:'col'},'Fecha'),h('th',{scope:'col'},'Peso'),h('th',{scope:'col'},'Grasa'),h('th',{scope:'col'},'Cintura'))),
   h('tbody',{},lista.map((c,ix)=>h('tr',{class:ix===0?'es-ultimo':''},
    h('th',{scope:'row'},fecha(c.fecha).toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'2-digit'}).replace('.','')),
    h('td',{},c.peso!=null?num(c.peso,1):'—'),h('td',{},c.grasa!=null?num(c.grasa,1)+' %':'—'),h('td',{},c.cintura!=null?num(c.cintura,1):'—')))))));
 if(e?.medidas?.length)partes.push(h('details',{class:'al-ctl-detalle al-entra',...paso()},h('summary',{},h('span',{},'Todas las medidas del '+corta(e.fecha)),h('span',{class:'al-flecha'},ico('chevron-down'))),
  h('dl',{},e.medidas.map(m=>h('div',{},h('dt',{},m.nombre),h('dd',{},m.valor))))));
 partes.push(...registros(proximo));return h('div',{class:'al-controles'},partes);
}
const registros=cita=>[mio.miDia(),mio.fotos(),mio.ciclo(),...mio.informesYCitas(cita)].filter(Boolean);
const VISTAS=['inicio','entreno','nutricion','controles','mensajes'];
const sinVer=()=>(estado.datos?.mensajes||[]).filter(m=>m.autor==='profesional'&&!m.leido).length;
function pestanas(){
 const n=sinVer();
 const t=(id,texto,icono,extra,corto)=>h('button',{class:'al-pestana',type:'button',role:'tab',id:'al-tab-'+id,'aria-selected':estado.vista===id?'true':'false','aria-controls':'al-panel',tabindex:estado.vista===id?'0':'-1',onclick:()=>irA(id),onkeydown:e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const i=VISTAS.indexOf(id),otra=VISTAS[(i+(e.key==='ArrowRight'?1:VISTAS.length-1))%VISTAS.length];irA(otra);document.getElementById('al-tab-'+otra)?.focus();}}},ico(icono,18),h('span',{class:'al-pestana-txt'},corto?[h('span',{class:'al-txt-largo'},texto),h('span',{class:'al-txt-corto','aria-hidden':'true'},corto)]:texto),extra);
 return h('div',{class:'al-pestanas cinco',role:'tablist','aria-label':'Tu plan',style:'--al-tab:'+VISTAS.indexOf(estado.vista)},h('span',{class:'al-pestanas-fondo','aria-hidden':'true'}),
  t('inicio','Inicio','house'),
  t('entreno','Entrenamiento','dumbbell',null,'Entreno'),
  t('nutricion','Alimentación','utensils',estado.nutricionNueva?h('span',{class:'al-punto-nuevo'},h('span',{class:'al-oculto'},' (actualizada)')):null,'Pauta'),
  t('controles','Progreso','chart-line'),
  t('mensajes','Mensajes','message-circle',n?h('span',{class:'al-msj-nuevos'},String(n),h('span',{class:'al-oculto'},n===1?' mensaje nuevo':' mensajes nuevos')):null));
}

/* Conversación con el profesional: todo lo que se han escrito, del más antiguo al más nuevo. */
const horaCorta=f=>new Date(f).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'});
const claveDia=f=>new Date(f).toLocaleDateString('sv');
function etiquetaDia(f){const d=claveDia(f);if(d===claveDia(new Date()))return 'Hoy';if(d===claveDia(new Date(Date.now()-864e5)))return 'Ayer';const t=new Date(f).toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'});return t[0].toUpperCase()+t.slice(1);}
const fechaRef=f=>f?fecha(f).toLocaleDateString('es-CL',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,''):'';
const enfocarChat=()=>setTimeout(()=>{document.getElementById('al-msj-chat')?.focus({preventScroll:true});},60);
function preguntar(s,parte){
 estado.ref={sessionId:s.id,sesion:s.title||'Sesión',fecha:s.date,parte:parte||''};estado.selector=false;
 irA('mensajes');enfocarChat();
}
// Tocar la referencia de un mensaje abre esa sesión (y ese ejercicio).
function verSesion(m){
 const s=estado.datos?.sesiones.find(x=>x.id===m.sessionId);
 if(!s){avisar('Esa sesión ya no está disponible.');return;}
 estado.semana=lunes(s.date);estado.dia=s.date;if(estado.vista==="entreno")pintar();else irA("entreno");
 setTimeout(()=>{const d=document.getElementById('al-detalle-'+s.id);if(!d)return;
  const bloque=m.parte?[...d.querySelectorAll('[data-parte]')].find(x=>x.dataset.parte===m.parte):null;
  if(bloque){bloque.closest('details')?.setAttribute('open','');bloque.classList.add('al-senalado');}
  (bloque||d.closest('.al-sesion'))?.scrollIntoView({block:bloque?'center':'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});},80);
}
const extracto=t=>t.length>70?t.slice(0,70)+'…':t;
function irAMensaje(id){const el=document.getElementById('al-m-'+id);if(!el)return;el.scrollIntoView({block:'center',behavior:'smooth'});el.classList.add('al-senalado');setTimeout(()=>el.classList.remove('al-senalado'),1600);}
function acciones(m,mia){
 if(estado.borrar===m.id)return h('div',{class:'al-msj-acciones es-confirmar',role:'alertdialog','aria-label':'Confirmar eliminación'},
  h('span',{},'¿Eliminar este mensaje? Se borra también para tu profesional.'),
  h('div',{},h('button',{type:'button',onclick:()=>{estado.borrar=null;estado.acciones=null;pintar();}},'Cancelar'),
   h('button',{type:'button',class:'es-peligro','data-confirmar-borrar':m.id,onclick:e=>eliminar(m,e.currentTarget)},ico('trash-2',14),'Sí, eliminar')));
 return h('div',{class:'al-msj-acciones'},
  h('button',{type:'button',onclick:()=>{estado.cita=m.id;estado.acciones=null;pintar();enfocarChat();}},ico('reply',14),'Responder'),
  mia?h('button',{type:'button',class:'es-peligro',onclick:()=>{estado.borrar=m.id;pintar();}},ico('trash-2',14),'Eliminar'):null);
}
async function eliminar(m,boton){
 boton.disabled=true;
 try{const r=await fetch('/api/alumno/mensajes/'+m.id,{method:'DELETE'}),d=await r.json().catch(()=>({}));
  if(!r.ok&&r.status!==404)throw new Error(d.error||'No se pudo eliminar. Intenta de nuevo.');
  estado.datos.mensajes=(estado.datos.mensajes||[]).filter(x=>x.id!==m.id);estado.borrar=estado.acciones=null;if(estado.cita===m.id)estado.cita=null;pintar();avisar('Mensaje eliminado.');}
 catch(e){boton.disabled=false;avisar(e.message||'No se pudo eliminar.');}
}
// Elegir de qué hablas: las sesiones cercanas; al tocar una se adjunta y puedes precisar el ejercicio.
function selector(){
 const t=hoy(),cerca=estado.datos.sesiones.filter(s=>s.date>=mover(t,-14)&&s.date<=mover(t,7)).slice().sort((a,b)=>Math.abs(fecha(a.date)-fecha(t))-Math.abs(fecha(b.date)-fecha(t))).slice(0,8).sort((a,b)=>b.date.localeCompare(a.date));
 return h('div',{class:'al-selector',role:'group','aria-label':'Elegir sesión'},
  h('div',{class:'al-selector-cab'},h('strong',{},'¿Sobre qué sesión?'),h('button',{type:'button',class:'al-quitar','aria-label':'Cerrar',onclick:()=>{estado.selector=false;pintar();}},ico('x',16))),
  cerca.length?h('ul',{},cerca.map(s=>{const elegida=estado.ref?.sessionId===s.id,partes=[...new Set((s.blocks||[]).map(b=>String(b.title||'').trim()).filter(Boolean))];
   return h('li',{class:elegida?'es-elegida':''},
    h('button',{type:'button',class:'al-selector-sesion','aria-pressed':elegida?'true':'false',onclick:()=>{estado.ref={sessionId:s.id,sesion:s.title||'Sesión',fecha:s.date,parte:''};if(!partes.length)estado.selector=false;pintar();if(!partes.length)enfocarChat();}},
     h('span',{},s.title||'Sesión'),h('small',{},s.date===t?'Hoy':fechaRef(s.date))),
    elegida&&partes.length?h('div',{class:'al-selector-partes'},[['','Toda la sesión'],...partes.map(x=>[x,x])].map(([v,n])=>h('button',{type:'button',class:'al-chip-parte',onclick:()=>{estado.ref.parte=v;estado.selector=false;pintar();enfocarChat();}},n))):null);}))
  :h('p',{class:'al-texto'},'Aún no hay sesiones publicadas para elegir.'));
}
function adjuntos(porId){
 const cita=estado.cita?porId.get(estado.cita):null,r=estado.ref;
 if(!cita&&!r)return null;
 return h('div',{class:'al-adjuntos'},
  cita?h('span',{class:'al-adjunto'},ico('reply',14),h('span',{},'Respondes: '+extracto(cita.texto)),h('button',{type:'button',class:'al-quitar','aria-label':'Quitar respuesta',onclick:()=>{estado.cita=null;pintar();}},ico('x',14))):null,
  r?h('span',{class:'al-adjunto'},ico('dumbbell',14),h('span',{},r.sesion+(r.parte?' · '+r.parte:'')),h('button',{type:'button',class:'al-quitar','aria-label':'Quitar sesión',onclick:()=>{estado.ref=null;pintar();}},ico('x',14))):null);
}
function conversacion(){
 const d=estado.datos;
 if(!d?.vinculado)return h('p',{class:'al-texto'},'Cuando tu profesional te asigne, podrán escribirse aquí.');
 const lista=(d.mensajes||[]).slice().reverse(),porId=new Map(lista.map(m=>[m.id,m])),items=[];let dia='';
 for(const m of lista){
  const k=claveDia(m.fecha);if(k!==dia){dia=k;items.push(h('li',{class:'al-chat-dia'},h('span',{},etiquetaDia(m.fecha))));}
  const suyo=m.autor==='profesional',cita=m.respondeA?porId.get(m.respondeA):null,abierto=estado.acciones===m.id;
  items.push(h('li',{class:'al-burbuja '+(suyo?'es-profe':'es-mia')+(abierto?' con-acciones':'')+(m.enviando?' es-enviando':''),id:'al-m-'+m.id},
   cita?h('button',{type:'button',class:'al-cita',onclick:()=>irAMensaje(cita.id)},h('b',{},cita.autor==='profesional'?'Tu profesional':'Tú'),h('span',{},extracto(cita.texto))):null,
   m.sesion?h('button',{type:'button',class:'al-burbuja-sesion',title:'Ver la sesión',onclick:()=>verSesion(m)},ico('dumbbell',14),h('span',{},m.sesion+(m.parte?' · '+m.parte:'')),ico('chevron-right',14)):null,
   m.sensacion?h('span',{class:'al-sensacion es-'+m.sensacion},nombreSensacion(m.sensacion)):null,
   h('p',{},m.texto),
   h('small',{},horaCorta(m.fecha),suyo?null:m.enviando?h('span',{},'Enviando…'):(m.leido?h('span',{class:'al-visto'},ico('check-check',14),'Visto'):h('span',{},ico('check',14),'Enviado')),
    m.enviando?null:h('button',{type:'button',class:'al-msj-mas','aria-label':'Responder o eliminar','aria-expanded':abierto?'true':'false',onclick:()=>{estado.acciones=abierto?null:m.id;estado.borrar=null;pintar();}},ico('ellipsis',16))),
   abierto?acciones(m,!suyo):null));
 }
 const area=h('textarea',{id:'al-msj-chat',class:'al-msj al-chat-texto',rows:'1',maxlength:'2000',placeholder:'Escribe a tu profesional…',
  oninput:e=>{estado.chat=e.target.value;e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,140)+'px';},
  onkeydown:e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();enviarChat();}}});
 area.value=estado.chat;
 return h('section',{class:'al-chat','aria-label':'Conversación con tu profesional'},
  h('div',{class:'al-chat-cab'},d.profesionales?.[0]?.foto?deHtml(avatar(d.profesionales[0],'',40,'al-chat-sello')):sello('al-chat-sello'),h('div',{},h('strong',{},d.profesionales?.[0]?.nombre||d.entrenadores?.join(' y ')||'Tu profesional'),d.profesionales?.[0]?.especialidad?h('span',{class:'al-chat-esp'},d.profesionales[0].especialidad):null,h('small',{},'Te responde aquí mismo. Cuéntale dudas, molestias o cómo vas.'))),
  items.length?h('ol',{class:'al-chat-lista','aria-live':'polite'},items):h('p',{class:'al-chat-vacio'},'Aún no se han escrito. Puedes preguntarle lo que quieras sobre tu plan.'),
  h('div',{class:'al-chat-pie'},
   estado.selector?selector():null,
   adjuntos(porId),
   h('form',{class:'al-chat-escribir',onsubmit:e=>{e.preventDefault();enviarChat();}},
    h('button',{type:'button',class:'al-adjuntar','aria-label':'Hablar de una sesión','aria-expanded':estado.selector?'true':'false',onclick:()=>{estado.selector=!estado.selector;pintar();}},ico('dumbbell',18),h('span',{},'Sesión')),
    h('label',{class:'al-oculto',for:'al-msj-chat'},'Mensaje para tu profesional'),area,
    h('button',{type:'submit',class:'al-boton al-enviar','aria-label':'Enviar'},ico('send',18)))));
}
// El mensaje aparece al instante; si falla, vuelve al cuadro para reintentar.
async function enviarChat(){
 const texto=(document.getElementById('al-msj-chat')?.value||estado.chat).trim();
 if(!texto){document.getElementById('al-msj-chat')?.focus();return;}
 const ref=estado.ref,cita=estado.cita,temp={id:'tmp-'+Date.now(),autor:'alumno',texto,fecha:new Date().toISOString(),sessionId:ref?.sessionId||'',sesion:ref?.sesion||'',parte:ref?.parte||'',respondeA:cita||'',enviando:true};
 estado.datos.mensajes=[temp,...(estado.datos.mensajes||[])];estado.chat='';estado.ref=estado.cita=null;estado.selector=false;pintar();document.getElementById('al-msj-chat')?.focus({preventScroll:true});bajarChat();
 const quitar=()=>(estado.datos.mensajes||[]).filter(x=>x.id!==temp.id);
 try{const r=await fetch('/api/alumno/mensajes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texto,sessionId:ref?.sessionId||'',parte:ref?.parte||'',respondeA:cita||''})}),d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||'No se pudo enviar. Intenta de nuevo.');
  const resto=quitar().filter(x=>x.id!==d.mensaje.id);estado.datos.mensajes=[d.mensaje,...resto];pintar();bajarChat();}
 catch(e){estado.datos.mensajes=quitar();estado.chat=estado.chat||texto;estado.ref=estado.ref||ref;estado.cita=estado.cita||cita;pintar();avisar(e.message||'No se pudo enviar.');}
}
const bajarChat=()=>requestAnimationFrame(()=>{const l=app.querySelector('.al-chat-lista');if(l)l.lastElementChild?.scrollIntoView({block:'end'});});
async function verMensajes(){
 const pend=(estado.datos?.mensajes||[]).filter(m=>m.autor==='profesional'&&!m.leido);
 if(!pend.length)return;
 pend.forEach(m=>{m.leido=true;});pintar();bajarChat();
 try{await fetch('/api/alumno/mensajes/vistos',{method:'POST'});}catch{}
}

// Número en el ícono de la app instalada y en la pestaña: mensajes de tu profesional sin leer.
let tituloBase='';
function insignia(){const n=sinVer();if(!tituloBase)tituloBase=document.title.replace(/^\(\d+\) /,'');document.title=(n?`(${n}) `:'')+tituloBase;try{if('setAppBadge' in navigator)(n?navigator.setAppBadge(n):navigator.clearAppBadge()).catch(()=>{});}catch{}}
function pintar(){queueMicrotask(insignia);
 const d=estado.datos,inicio=estado.semana,fin=mover(inicio,6),actual=lunes(hoy());
 const fi=fecha(inicio),ff=fecha(fin),mes=x=>x.toLocaleDateString('es-CL',{month:'long'});
 const rango=fi.getMonth()===ff.getMonth()?fi.getDate()+' al '+ff.getDate()+' de '+mes(ff):fi.getDate()+' de '+mes(fi)+' al '+ff.getDate()+' de '+mes(ff);
 const tema=document.documentElement.dataset.theme==='dark',animar=estado.animar&&estado.cargado;if(animar)estado.animar=false;
 const foco=document.activeElement?.closest?.('[aria-controls],.al-flechas button,.al-hecha input')?.getAttribute('aria-controls')||null;
 const enFoco=app.contains(document.activeElement)?document.activeElement.id:'';
 if(app.querySelector('.al-rpe:active')){clearTimeout(pintar.t);pintar.t=setTimeout(pintar,400);return;}
 const logo=mio.marca(app),escrito=document.activeElement?.classList?.contains('al-msj')?{id:document.activeElement.id,a:document.activeElement.selectionStart,b:document.activeElement.selectionEnd}:null;
 app.replaceChildren(h('div',{class:'al-marco'+(animar?' al-animar':'')},
  h('header',{class:'al-barra'},
   logo?h('div',{class:'al-marca'},logo):h('div',{class:'al-marca'},sello('al-sello'),h('span',{},'NuTraining')),
   h('span',{class:'al-vivo'+(estado.vivo?' esta-vivo':''),title:estado.vivo?'Conectado: los cambios de tu profesional aparecen al instante.':'Revisando cambios cada minuto.'},h('span',{class:'al-punto','aria-hidden':'true'}),estado.vivo?'Al día':'Conectando…'),
   h('button',{class:'al-icono',type:'button','aria-label':tema?'Cambiar a modo claro':'Cambiar a modo oscuro',onclick:cambiarTema},ico(tema?'sun':'moon')),
   menuCuenta()),
  h('main',{class:'al-principal',id:'al-principal'},
   sello('al-fondo'),
   h('div',{class:'al-saludo'},
    h('p',{class:'al-hola'},d?.nombre?'Hola, '+d.nombre.split(' ')[0]:'Tu entrenamiento'),
    h('h1',{},estado.vista==='inicio'?'Tu día':estado.vista==='nutricion'?'Tu alimentación':estado.vista==='controles'?'Tu progreso':estado.vista==='mensajes'?'Mensajes':inicio===actual?'Tu semana':inicio<actual?'Semana anterior':'Próxima semana'),
    d?.entrenadores?.length?h('p',{class:'al-entrenador'},d.profesionales?.[0]?.foto?deHtml(avatar(d.profesionales[0],'',28,'al-entrenador-foto')):null,'Tu plan con '+(d.profesionales?.[0]?.nombre||d.entrenadores.join(' y '))):null),
   avisoInstalar(),
   estado.error&&estado.datos?h('p',{class:'al-sin-red',role:'status'},'Sin conexión: ves lo último que se cargó. Se pondrá al día sola cuando vuelva internet.'):null,
   pestanas(),
   estado.vista==='inicio'?h('div',{class:'al-contenido',id:'al-panel',role:'tabpanel','aria-labelledby':'al-tab-inicio'},inicioDia()):null,
   estado.vista==='nutricion'?h('div',{class:'al-contenido',id:'al-panel',role:'tabpanel','aria-labelledby':'al-tab-nutricion'},nutricion()):null,
   estado.vista==='controles'?h('div',{class:'al-contenido',id:'al-panel',role:'tabpanel','aria-labelledby':'al-tab-controles'},controles()):null,
   estado.vista==='mensajes'?h('div',{class:'al-contenido',id:'al-panel',role:'tabpanel','aria-labelledby':'al-tab-mensajes'},conversacion()):null,
   estado.vista!=='entreno'?null:h('div',{class:'al-flechas',role:'group','aria-label':'Cambiar de semana'},
    h('button',{class:'al-icono',type:'button','aria-label':'Semana anterior',onclick:()=>{estado.semana=mover(estado.semana,-7);estado.dia=null;estado.animarDia=true;pintar();}},ico('chevron-left')),
    h('span',{class:'al-rango'},rango),
    h('button',{class:'al-icono',type:'button','aria-label':'Semana siguiente',onclick:()=>{estado.semana=mover(estado.semana,7);estado.dia=null;estado.animarDia=true;pintar();}},ico('chevron-right')),
    inicio!==actual?h('button',{class:'al-boton al-boton-suave al-esta',type:'button',onclick:()=>{estado.semana=actual;estado.dia=null;estado.animarDia=true;pintar();}},'Esta semana'):null),
   estado.vista!=='entreno'?null:h('div',{class:'al-contenido',id:'al-panel',role:'tabpanel','aria-labelledby':'al-tab-entreno'},cuerpo())),
  h('footer',{class:'al-pie'},h('p',{},'Solo tú ves tu plan. Cuando tu profesional hace un cambio, aparece aquí al instante.')),
  h('div',{class:'al-aviso',role:'status','aria-live':'polite'})));
 if(foco)document.querySelector(`[aria-controls="${foco}"]`)?.focus({preventScroll:true});
 if(!foco&&!escrito&&enFoco)document.getElementById(enFoco)?.focus({preventScroll:true});
 if(escrito){const t=document.getElementById(escrito.id);if(t){t.focus({preventScroll:true});try{t.setSelectionRange(escrito.a,escrito.b);}catch{}}}
 estado.recien=null;
}

// Menú de la cuenta: instalar la app y cerrar sesión (lejos de los botones que se usan siempre).
const deHtml=html=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild;};
function menuCuenta(){
 const p=window.ntCuenta?.perfil;
 const d=h('details',{class:'al-menu'},h('summary',{class:'al-icono'+(p?.foto?' al-icono-foto':''),'aria-label':'Tu cuenta y más opciones'},p?.foto?deHtml(avatar(p,window.ntCuenta?.email,32)):ico('ellipsis')),
  h('div',{class:'al-menu-lista'},
   window.ntCuenta?.email?h('p',{class:'al-menu-correo'},p?.nombre?h('b',{},p.nombre):null,window.ntCuenta.email):null,
   h('button',{type:'button',onclick:async()=>{d.open=false;try{await abrirPerfil();}catch(e){avisar(e.message);}}},ico('user-round',18),'Mi perfil y foto'),
   puedeInstalar()?h('button',{type:'button',onclick:()=>{d.open=false;instalar();}},ico('download',18),'Instalar la app'):null,
   window.ntCuenta?.tambienProfesional?h('button',{type:'button',onclick:()=>window.ntCambiarPerfil('profesional')},ico('users',18),'Ir a mi consulta'):null,
   h('button',{type:'button',class:'al-menu-salir',onclick:()=>window.ntSupabase.auth.signOut()},ico('log-out',18),'Cerrar sesión')));
 return d;
}
function avisoInstalar(){
 if(!puedeInstalar()||ocultadoHace()<7*864e5)return null;
 return h('section',{class:'al-instalar al-entra'},h('span',{class:'al-instalar-icono','aria-hidden':'true'},ico('download',20)),
  h('div',{},h('strong',{},'Tenla siempre a mano'),h('p',{},esIOS()?'Agrega NuTraining a tu pantalla de inicio y ábrela como una app.':'Instala NuTraining en tu celular: un toque y queda en tu pantalla de inicio.')),
  h('div',{class:'al-instalar-acciones'},h('button',{type:'button',class:'al-boton',onclick:()=>instalar()},esIOS()?'Cómo hacerlo':'Instalar'),h('button',{type:'button',class:'al-boton al-boton-suave',onclick:()=>{ocultarInstalar();pintar();}},'Ahora no')));
}
document.addEventListener('click',e=>{const m=document.querySelector('.al-menu[open]');if(m&&!m.contains(e.target))m.open=false;});
alCambiarInstalar(()=>{if(app&&!app.hidden)pintar();});

document.addEventListener('nt-perfil-cambio',()=>{if(app&&!app.hidden)pintar();});
function avisar(texto){const a=app.querySelector('.al-aviso');if(!a)return;a.textContent=texto;a.classList.add('se-ve');clearTimeout(avisar.t);avisar.t=setTimeout(()=>{a.classList.remove('se-ve');setTimeout(()=>{a.textContent='';},300);},6000);}

function cambiarTema(){
 const r=document.documentElement,oscuro=r.dataset.theme!=='dark';r.dataset.theme=oscuro?'dark':'light';
 try{localStorage.setItem('nutraining-theme',r.dataset.theme);}catch{}
 const claro=document.getElementById('nt-light-theme');if(claro)claro.media=oscuro?'not all':'all';
 pintar();
}

async function cargar(){
 if(cargando){otraVez=true;return cargando;}
 cargando=(async()=>{
  try{
   const r=await fetch('/api/alumno/semana'),datos=await r.json();
   if(!r.ok)throw new Error(datos.error||'Revisa tu conexión e intenta de nuevo.');
   const nuevas=new Map(datos.sesiones.map(s=>[s.id,JSON.stringify(s)]));
   const fn=JSON.stringify(datos.nutricion||null);
   if(!estado.primera){
    const antes=new Set((estado.datos?.mensajes||[]).map(m=>m.id)),nuevosProfe=(datos.mensajes||[]).filter(m=>m.autor==='profesional'&&!antes.has(m.id));
    if(nuevosProfe.length){if(estado.vista==='mensajes')setTimeout(verMensajes,0);else avisar('Tu profesional te escribió. Míralo en Mensajes.');}
    const vistos=new Set((estado.datos?.app?.avisos||[]).map(a=>a.id));if((datos.app?.avisos||[]).some(a=>!vistos.has(a.id)))avisar('Tu profesional publicó un aviso. Míralo en Inicio.');
    if(fn!==firmaNutricion){if(estado.vista!=='nutricion')estado.nutricionNueva=true;avisar('Tu profesional actualizó tu pauta de alimentación.');}
    const cambiadas=[...nuevas].filter(([id,f])=>firmas.get(id)!==f).map(([id])=>id);
    const quitadas=[...firmas.keys()].filter(id=>!nuevas.has(id));
    for(const id of cambiadas)estado.cambiadas.add(id);
    if(cambiadas.length||quitadas.length)avisar('Tu profesional actualizó tu entrenamiento.');
   }
   firmas=nuevas;firmaNutricion=fn;version=datos.version;estado={...estado,datos,cargado:true,error:'',primera:false};
  }catch(e){estado.error=(e instanceof TypeError||/fetch|network|load failed/i.test(e?.message||''))?'No hay conexión a internet. Revisa tu señal e intenta de nuevo.':(e.message||'Revisa tu conexión e intenta de nuevo.');if(!estado.datos)estado.cargado=false;}
  pintar();if(estado.vista==='mensajes'&&estado.datos){verMensajes();if(!chatBajado){chatBajado=true;bajarChat();}}
  if(estado.cambiadas.size){const anunciadas=[...estado.cambiadas];setTimeout(()=>{for(const id of anunciadas)estado.cambiadas.delete(id);pintar();},20000);}
 })();
 try{return await cargando;}finally{cargando=null;if(otraVez){otraVez=false;cargar();}}
}

// Escucha su propia fila de student_signals: cada cambio del entrenador la hace subir.
function escuchar(session){
 const sb=window.ntSupabase,uid=session.user.id;
 try{sb.realtime.setAuth(session.access_token);}catch{}
 const canal=sb.channel('alumno-'+uid);
 canal
  .on('postgres_changes',{event:'*',schema:'public',table:'student_signals',filter:'user_id=eq.'+uid},cambio=>{if(Number(cambio.new?.version)!==version)cargar();})
  .subscribe(estadoCanal=>{const vivo=estadoCanal==='SUBSCRIBED';if(vivo!==estado.vivo){estado.vivo=vivo;pintar();if(vivo)cargar();}});
 sb.auth.onAuthStateChange((evento,s)=>{if(s&&evento==='TOKEN_REFRESHED'){try{sb.realtime.setAuth(s.access_token);}catch{}}});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')cargar();});
 // Al volver la conexión (metro, ascensor, modo avión) se pone al día de inmediato.
 window.addEventListener('online',async()=>{await cargar();if(canal.state==='joined'&&!estado.vivo){estado.vivo=true;pintar();}});
 window.addEventListener('offline',()=>{estado.vivo=false;estado.error='No hay conexión a internet.';pintar();});
 setInterval(()=>{if(document.visibilityState==='visible')cargar();},60000);
}

export async function iniciarAlumno(session){
 document.title='Mi plan · NuTraining';
 app=document.getElementById('nt-alumno');app.hidden=false;
 pintar();
 await cargar();
 escuchar(session);
}
