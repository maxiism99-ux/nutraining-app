// Vista del alumno (versión web): su semana de entrenamiento, día por día.
// Solo muestra lo que entrega la API (/api/alumno/semana): sus sesiones Publicadas o Completadas.
// Se actualiza sola: escucha su contador de cambios por Supabase Realtime y, de respaldo, vuelve a
// consultar al volver a la pestaña y cada minuto.
import {icon} from './icons.js';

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
const SELLO='<svg viewBox="0 0 1000 1000" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="5" vector-effect="non-scaling-stroke"><ellipse cx="462" cy="494" rx="430" ry="285" transform="rotate(40 462 494)"/><ellipse cx="482" cy="474" rx="360" ry="285" transform="rotate(75 482 474)"/><ellipse cx="582" cy="529" rx="395" ry="280" transform="rotate(50 582 529)"/></g><g fill="currentColor"><path d="M320 370H360L520 522V584L365 444V600H320Z"/><path d="M445 370H680L659 406H577V630H565L530 596V406H468Z"/></g></svg>';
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
const hecha=id=>{try{return localStorage.getItem(claveHecha(id))==='1';}catch{return false;}};
const marcar=(id,v)=>{try{v?localStorage.setItem(claveHecha(id),'1'):localStorage.removeItem(claveHecha(id));}catch{}};

let app,estado={cargado:false,error:'',datos:null,semana:lunes(hoy()),abiertas:new Set(),cambiadas:new Set(),vivo:false,primera:true};
let firmas=new Map(),version=-1,cargando=null,otraVez=false;

function bloque(b){
 const video=enlace(b.videoUrl),partes=[];
 if(b.kind==='exercise'){
  const datos=[['Series',b.sets],['Reps',b.reps],['Carga',b.load],['Descanso',b.rest],['Tempo',b.tempo],['Esfuerzo',b.rpe]].filter(([,v])=>String(v||'').trim());
  if(datos.length)partes.push(h('dl',{class:'al-datos'},datos.map(([k,v])=>h('div',{},h('dt',{},k),h('dd',{},v)))));
 }
 if(b.kind==='circuit'){
  const linea=[b.format&&b.format!=='Libre'?b.format:'',b.rounds?b.rounds+' rondas':'',b.work?b.work+' s de trabajo':'',b.interval?b.interval+' s por intervalo':'',b.rest?'descanso '+b.rest:''].filter(Boolean);
  if(linea.length)partes.push(h('p',{class:'al-circuito'},linea.join(' · ')));
 }
 if(b.body){if(b.kind==='list'||b.kind==='circuit')partes.push(h('ul',{class:'al-lista'},b.body.split('\n').filter(x=>x.trim()).map(x=>h('li',{},rico(x,b.mentions)))));else partes.push(h('p',{class:'al-texto'},rico(b.body,b.mentions)));}
 if(b.scaling)partes.push(h('p',{class:'al-texto al-adaptacion'},h('strong',{},'Adaptación: '),rico(b.scaling,b.mentions)));
 if(video)partes.push(h('a',{class:'al-video',href:video,target:'_blank',rel:'noopener'},ico('play',16),'Ver video',b.title?h('span',{class:'al-oculto'},' de '+b.title):null));
 return h('li',{class:'al-bloque'},b.title?h('h5',{},b.title):null,...partes);
}

function detalle(s){
 const fases=[];for(const b of s.blocks||[]){const nombre=b.phase||'Sesión';let f=fases.find(x=>x.nombre===nombre);if(!f){f={nombre,bloques:[]};fases.push(f);}f.bloques.push(b);}
 const lista=hecha(s.id);
 return h('div',{class:'al-detalle',id:'al-detalle-'+s.id},
  s.goal?h('p',{class:'al-objetivo'},s.goal):null,
  fases.length?fases.map(f=>h('section',{class:'al-fase'},h('h4',{},f.nombre),h('ol',{class:'al-bloques'},f.bloques.map(bloque)))):h('p',{class:'al-texto'},'Esta sesión no tiene ejercicios cargados.'),
  h('label',{class:'al-hecha'+(lista?' es-hecha':'')},h('input',{type:'checkbox',checked:lista,onchange:e=>{marcar(s.id,e.target.checked);pintar();}}),h('span',{},lista?'Sesión hecha':'Marcar como hecha')));
}

function resumen(s){
 const nombres=(s.blocks||[]).filter(b=>b.kind==='exercise'&&b.title).map(b=>b.title);
 if(!nombres.length)return (s.blocks||[]).length?(s.blocks.length+' bloque'+(s.blocks.length>1?'s':'')):'';
 return nombres.length<=3?nombres.join(', '):nombres.slice(0,3).join(', ')+' y '+(nombres.length-3)+' más';
}

function tarjeta(s){
 const abierta=estado.abiertas.has(s.id),lista=hecha(s.id),nueva=estado.cambiadas.has(s.id);
 return h('article',{class:'al-sesion'+(abierta?' esta-abierta':'')+(lista?' es-hecha':'')+(nueva?' es-nueva':'')},
  h('button',{class:'al-sesion-cab',type:'button','aria-expanded':abierta?'true':'false','aria-controls':'al-detalle-'+s.id,onclick:()=>{abierta?estado.abiertas.delete(s.id):estado.abiertas.add(s.id);pintar();}},
   h('span',{class:'al-sesion-texto'},
    h('span',{class:'al-meta'},[s.type,s.duration?s.duration+' min':''].filter(Boolean).join(' · ')||'Sesión'),
    h('span',{class:'al-titulo'},s.title||'Sesión de entrenamiento'),
    resumen(s)?h('span',{class:'al-resumen'},resumen(s)):null),
   h('span',{class:'al-sesion-lado'},
    nueva?h('span',{class:'al-etiqueta al-etiqueta-nueva'},'Actualizada'):null,
    lista?h('span',{class:'al-etiqueta al-etiqueta-hecha'},ico('check',16),'Hecha'):null,
    h('span',{class:'al-flecha'},ico('chevron-down')))),
  abierta?detalle(s):null);
}

function cuerpo(){
 const d=estado.datos;
 if(estado.error&&!d)return h('div',{class:'al-vacio'},h('h2',{},'No pudimos cargar tu entrenamiento'),h('p',{},estado.error),h('button',{class:'al-boton',type:'button',onclick:()=>cargar()},'Intentar de nuevo'));
 if(!estado.cargado)return h('p',{class:'al-cargando',role:'status'},'Cargando tu semana…');
 if(!d.vinculado)return h('div',{class:'al-vacio'},h('h2',{},'Tu cuenta aún no está conectada'),h('p',{},'Pídele a tu entrenador que te dé acceso en NuTraining con este correo:'),h('p',{class:'al-correo'},window.ntCuenta?.email||''),h('p',{},'Cuando lo haga, tu plan aparecerá aquí solo, sin que tengas que hacer nada.'));
 const inicio=estado.semana,dias=Array.from({length:7},(_,i)=>mover(inicio,i)),t=hoy();
 const deLaSemana=d.sesiones.filter(s=>s.date>=dias[0]&&s.date<=dias[6]);
 const hechas=deLaSemana.filter(s=>hecha(s.id)).length;
 const proxima=d.sesiones.find(s=>s.date>dias[6]);
 return h('div',{},
  h('p',{class:'al-cuenta'},deLaSemana.length?`${deLaSemana.length} sesi${deLaSemana.length===1?'ón':'ones'} esta semana · ${hechas} hecha${hechas===1?'':'s'}`:'Sin sesiones publicadas esta semana'),
  h('ol',{class:'al-dias'},dias.map(dia=>{
   const delDia=deLaSemana.filter(s=>s.date===dia);
   return h('li',{class:'al-dia'+(dia===t?' es-hoy':'')+(delDia.length?'':' sin-sesion')+(dia<t?' es-pasado':'')},
    h('div',{class:'al-dia-cab'},h('h3',{},diaSemana(dia)),h('span',{class:'al-fecha'},diaMes(dia)),dia===t?h('span',{class:'al-hoy'},'Hoy'):null),
    delDia.length?h('div',{class:'al-dia-sesiones'},delDia.map(tarjeta)):h('p',{class:'al-descanso'},'Descanso'));
  })),
  !deLaSemana.length&&proxima?h('button',{class:'al-boton al-boton-suave',type:'button',onclick:()=>{estado.semana=lunes(proxima.date);estado.abiertas.add(proxima.id);pintar();}},'Ver tu próxima sesión: '+diaSemana(proxima.date).toLowerCase()+' '+diaMes(proxima.date)):null);
}

function pintar(){
 const d=estado.datos,inicio=estado.semana,fin=mover(inicio,6),actual=lunes(hoy());
 const fi=fecha(inicio),ff=fecha(fin),mes=x=>x.toLocaleDateString('es-CL',{month:'long'});
 const rango=fi.getMonth()===ff.getMonth()?fi.getDate()+' al '+ff.getDate()+' de '+mes(ff):fi.getDate()+' de '+mes(fi)+' al '+ff.getDate()+' de '+mes(ff);
 const tema=document.documentElement.dataset.theme==='dark';
 const foco=document.activeElement?.closest?.('[aria-controls],.al-flechas button,.al-hecha input')?.getAttribute('aria-controls')||null;
 app.replaceChildren(h('div',{class:'al-marco'},
  h('header',{class:'al-barra'},
   h('div',{class:'al-marca'},sello('al-sello'),h('span',{},'NuTraining')),
   h('span',{class:'al-vivo'+(estado.vivo?' esta-vivo':''),title:estado.vivo?'Conectado: los cambios de tu entrenador aparecen al instante.':'Revisando cambios cada minuto.'},h('span',{class:'al-punto','aria-hidden':'true'}),estado.vivo?'Al día':'Conectando…'),
   h('button',{class:'al-icono',type:'button','aria-label':tema?'Cambiar a modo claro':'Cambiar a modo oscuro',onclick:cambiarTema},ico(tema?'sun':'moon')),
   h('button',{class:'al-icono',type:'button','aria-label':'Cerrar sesión',onclick:()=>window.ntSupabase.auth.signOut()},ico('log-out'))),
  h('main',{class:'al-principal',id:'al-principal'},
   sello('al-fondo'),
   h('div',{class:'al-saludo'},
    h('p',{class:'al-hola'},d?.nombre?'Hola, '+d.nombre.split(' ')[0]:'Tu entrenamiento'),
    h('h1',{},inicio===actual?'Tu semana':inicio<actual?'Semana anterior':'Próxima semana'),
    d?.entrenadores?.length?h('p',{class:'al-entrenador'},'Plan de '+d.entrenadores.join(' y ')):null),
   h('div',{class:'al-flechas',role:'group','aria-label':'Cambiar de semana'},
    h('button',{class:'al-icono',type:'button','aria-label':'Semana anterior',onclick:()=>{estado.semana=mover(estado.semana,-7);pintar();}},ico('chevron-left')),
    h('span',{class:'al-rango'},rango),
    h('button',{class:'al-icono',type:'button','aria-label':'Semana siguiente',onclick:()=>{estado.semana=mover(estado.semana,7);pintar();}},ico('chevron-right')),
    inicio!==actual?h('button',{class:'al-boton al-boton-suave al-esta',type:'button',onclick:()=>{estado.semana=actual;pintar();}},'Esta semana'):null),
   h('div',{class:'al-contenido'},cuerpo())),
  h('footer',{class:'al-pie'},h('p',{},'Solo tú ves este entrenamiento. Cuando tu entrenador hace un cambio, aparece aquí al instante.')),
  h('div',{class:'al-aviso',role:'status','aria-live':'polite'})));
 if(foco)document.querySelector(`[aria-controls="${foco}"]`)?.focus({preventScroll:true});
}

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
   if(!estado.primera){
    const cambiadas=[...nuevas].filter(([id,f])=>firmas.get(id)!==f).map(([id])=>id);
    const quitadas=[...firmas.keys()].filter(id=>!nuevas.has(id));
    for(const id of cambiadas)estado.cambiadas.add(id);
    if(cambiadas.length||quitadas.length)avisar('Tu entrenador actualizó tu plan.');
   }else{
    const t=hoy();for(const s of datos.sesiones)if(s.date===t)estado.abiertas.add(s.id);
   }
   firmas=nuevas;version=datos.version;estado={...estado,datos,cargado:true,error:'',primera:false};
  }catch(e){estado.error=e.message||'Revisa tu conexión e intenta de nuevo.';if(!estado.datos)estado.cargado=false;}
  pintar();
  if(estado.cambiadas.size){const anunciadas=[...estado.cambiadas];setTimeout(()=>{for(const id of anunciadas)estado.cambiadas.delete(id);pintar();},20000);}
 })();
 try{return await cargando;}finally{cargando=null;if(otraVez){otraVez=false;cargar();}}
}

// Escucha su propia fila de student_signals: cada cambio del entrenador la hace subir.
function escuchar(session){
 const sb=window.ntSupabase,uid=session.user.id;
 try{sb.realtime.setAuth(session.access_token);}catch{}
 sb.channel('alumno-'+uid)
  .on('postgres_changes',{event:'*',schema:'public',table:'student_signals',filter:'user_id=eq.'+uid},cambio=>{if(Number(cambio.new?.version)!==version)cargar();})
  .subscribe(estadoCanal=>{const vivo=estadoCanal==='SUBSCRIBED';if(vivo!==estado.vivo){estado.vivo=vivo;pintar();if(vivo)cargar();}});
 sb.auth.onAuthStateChange((evento,s)=>{if(s&&evento==='TOKEN_REFRESHED'){try{sb.realtime.setAuth(s.access_token);}catch{}}});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')cargar();});
 setInterval(()=>{if(document.visibilityState==='visible')cargar();},60000);
}

export async function iniciarAlumno(session){
 document.title='Mi entrenamiento · NuTraining';
 app=document.getElementById('nt-alumno');app.hidden=false;
 pintar();
 await cargar();
 escuchar(session);
}
