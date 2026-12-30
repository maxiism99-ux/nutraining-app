// Versión web: barra superior con la cuenta, respaldo, importación y cerrar sesión.
import './pacientes-ui.js';
import './modo-agenda.js';
import {programPatient,saveProgram} from './program-ui.js';
import {saveFile} from './file-download.js';
import {icon} from './icons.js';
import {avatar} from './perfil-ui.js';
async function flush(){if(window.nuTrainingProgramFlush)await window.nuTrainingProgramFlush();if(programPatient()||document.querySelector('[data-key="name"]')?.value.trim())await saveProgram({quiet:true});}
window.nuTrainingFlush=flush;
const notice=t=>{const n=document.querySelector('#notice');if(n)n.textContent=t;};
// Barra de cuenta: cuatro botones del mismo alto, en este orden: Mensajes, Alumnos, cuenta y tema.
// Lo que no se usa siempre (respaldo, importar, nombre de la consulta, salir) queda dentro del menú de la cuenta.
const correo=window.ntCuenta?.email||'',esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bar=document.createElement('div');bar.className='desktop-bar nt-barra-cuenta';
bar.innerHTML=`<button id="nt-mensajes-abrir" class="nt-alumnos-boton" type="button">${icon('message-circle',{size:16})}<span class="nt-barra-texto">Mensajes</span><span class="nt-alumnos-pendientes" hidden></span></button>
<button id="nt-alumnos-abrir" class="nt-alumnos-boton" type="button">${icon('users',{size:16})}<span class="nt-barra-texto">Accesos</span><span class="nt-alumnos-pendientes" hidden></span></button>
<details class="nt-cuenta-menu"><summary aria-label="Tu cuenta: ${esc(correo)}" title="${esc(correo)}"><span class="nt-cuenta-foto">${avatar(window.ntCuenta?.perfil,correo,40,'nt-cuenta-inicial')}</span></summary>
<div class="nt-cuenta-lista"><p>Sesión iniciada como<b>${esc(window.ntCuenta?.perfil?.nombre||correo)}</b>${window.ntCuenta?.perfil?.nombre?`<small>${esc(correo)}</small>`:''}</p>
<button id="nt-mi-perfil" type="button">${icon('user-round',{size:16})}Mi perfil y foto</button>
${window.ntCuenta?.admin?`<button id="nt-abrir-admin" type="button">${icon('shield',{size:16})}Administración</button>`:''}
<form class="nt-consulta-nombre" novalidate><label for="nt-consulta-nombre">Nombre de tu consulta <small>(lo ven tus clientes)</small></label><div><input id="nt-consulta-nombre" maxlength="80" autocomplete="organization" placeholder="Ej.: Nutrición y Movimiento"><button type="submit">Guardar</button></div><span class="nt-consulta-aviso" role="status"></span></form>
<button id="nt-instalar-app" type="button" hidden>${icon('download',{size:16})}Instalar la app</button>
<button id="desktop-backup" type="button">${icon('download',{size:16})}Crear respaldo</button>
<button id="desktop-import" type="button">${icon('upload',{size:16})}Importar respaldo</button>
${window.ntCuenta?.tambienAlumno?`<button type="button" onclick="window.ntCambiarPerfil('alumno')">${icon('graduation-cap',{size:16})}Ver mi plan de cliente</button>`:''}
<button id="nt-salir" type="button" class="nt-cuenta-salir">${icon('log-out',{size:16})}Cerrar sesión</button></div></details>`;
document.querySelector('main').prepend(bar);
// El botón de modo claro/oscuro se une a la barra de cuenta (una sola zona de controles arriba a la derecha).
const tema=document.getElementById('nt-theme-switch');if(tema)bar.append(tema);
const menu=bar.querySelector('.nt-cuenta-menu');
// Mi perfil: foto y nombre visible (los ven sus alumnos). La foto reemplaza la inicial del botón de cuenta.
bar.querySelector('#nt-mi-perfil').addEventListener('click',async()=>{try{await (await import('./perfil-ui.js')).abrirPerfil();}catch(e){notice(e.message);}});
document.addEventListener('nt-perfil-cambio',e=>{const p=e.detail||{};bar.querySelector('.nt-cuenta-foto').innerHTML=avatar(p,correo,40,'nt-cuenta-inicial');const l=bar.querySelector('.nt-cuenta-lista>p');l.innerHTML=`Sesión iniciada como<b>${esc(p.nombre||correo)}</b>${p.nombre?`<small>${esc(correo)}</small>`:''}`;});
// Administración: solo para cuentas administradoras (lo decide el servidor en cada pedido).
if(window.ntCuenta?.admin){const adminMod=import('./admin-ui.js');bar.querySelector('#nt-abrir-admin').addEventListener('click',async()=>(await adminMod).abrirAdmin());}
import('./ir-a-ui.js').catch(()=>{});
import('./primeros-pasos-ui.js').catch(e=>console.warn('Primeros pasos:',e));
import('./deporte-ui.js').catch(e=>console.warn('Métricas:',e));
import('./pauta-ia-ui.js').catch(e=>console.warn('Pauta con IA:',e));
import('./vista-rapida-ui.js').catch(e=>console.warn('Vista rápida:',e));
// Instalar la app (Android: aviso del navegador; iPhone: pasos para «Agregar a inicio»).
import('./instalar.js').then(({puedeInstalar,instalar,alCambiar})=>{const b=bar.querySelector('#nt-instalar-app');const ver=()=>{b.hidden=!puedeInstalar();};ver();alCambiar(ver);b.addEventListener('click',()=>instalar());});
document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus();}});
menu.addEventListener('click',e=>{if(e.target.closest('.nt-cuenta-lista button'))menu.open=false;});
const insignia=(sel,n,texto)=>{const c=bar.querySelector(sel+' .nt-alumnos-pendientes');c.hidden=!n;c.textContent=n>99?'99+':n;const b=bar.querySelector(sel);b.title=n?texto:'';};

let resumen=null,alumnosDatos=[];
let piden=0;
async function cargarAlumnos(){try{const [r,s]=await Promise.all([fetch('/api/alumnos'),fetch('/api/asociar').then(x=>x.ok?x.json():null).catch(()=>null)]);if(!r.ok)return;piden=s?.solicitudes.length||0;const {alumnos}=await r.json();alumnosDatos=alumnos;
 resumen={total:alumnos.length,activos:alumnos.filter(a=>a.activo).length};
 const n=resumen.total-resumen.activos;insignia('#nt-alumnos-abrir',piden||n,piden?piden+(piden===1?' solicitud de cliente':' solicitudes de clientes'):n+(n===1?' invitado que aún no entra':' invitados que aún no entran'));
 pintarInicio(true);}catch{}}
let mensajesMod=null;
async function cargarMensajesMod(){mensajesMod=await import('./mensajes-ui.js');mensajesMod.alCambiarMensajes(()=>{const {noLeidos}=mensajesMod.resumenMensajes();insignia('#nt-mensajes-abrir',noLeidos,noLeidos+(noLeidos===1?' mensaje sin leer':' mensajes sin leer'));pintarInicio(true);});await mensajesMod.cargarMensajes();}
function pendientes(){return alumnosDatos.flatMap(a=>[a.falta?.borradores?{a,tipo:'entreno',n:a.falta.borradores}:null,a.falta?.pautaBorrador?{a,tipo:'pauta'}:null]).filter(Boolean);}
// Inicio (panel de acceso rápido): suma a «Urgentes» lo que viene de alumnos, mensajes y cobros. Lo que está en cero no aparece.
let vencidos=0;
async function cargarCobros(){try{const r=await fetch('/api/pagos');if(!r.ok)return;const {pagos}=await r.json();const hoy=new Date().toLocaleDateString('sv');vencidos=(pagos||[]).filter(x=>!x.pagado&&x.vence<hoy).length;pintarInicio(true);}catch{}}
function pintarInicio(forzar=false){
 const slot=document.querySelector('[data-rapido-urgentes]');if(!slot||!resumen)return;
 if(slot.dataset.lleno&&!forzar)return;slot.dataset.lleno='1';
 const pend=resumen.total-resumen.activos,msj=mensajesMod?.resumenMensajes()||{noLeidos:0},porPublicar=pendientes();
 const chip=(n,texto,attr,tono='')=>n?`<button type="button" class="nt-rapido-urgente${tono?' es-'+tono:''}" ${attr}><b>${n}</b><span>${texto}</span>${icon('chevron-right',{size:14})}</button>`:'';
 const uno=porPublicar.length===1?porPublicar[0]:null,publicarAttr=uno?(uno.tipo==='entreno'?`data-planificar="${esc(uno.a.patientId)}"`:`data-nutricion="${esc(uno.a.patientId)}"`):'data-ir="hub:alumnos"';
 slot.innerHTML=chip(msj.noLeidos,msj.noLeidos===1?'mensaje sin leer':'mensajes sin leer','data-ir="btn:nt-mensajes-abrir"','alerta')
  +chip(porPublicar.length,uno?`por publicar · ${esc(uno.a.nombre.split(' ')[0])}`:'por publicar',publicarAttr,'alerta')
  +chip(vencidos,vencidos===1?'cobro vencido':'cobros vencidos','data-ir="hub:consulta"','alerta')
  +chip(piden,piden===1?'solicitud de cliente':'solicitudes de clientes','data-ir="btn:nt-alumnos-abrir"','alerta')
  +chip(pend,pend===1?'invitado sin entrar':'invitados sin entrar','data-ir="btn:nt-alumnos-abrir"');
 const r=slot.closest('.nt-rapido-urgentes'),hay=!!r.querySelector('.nt-rapido-urgente');r.querySelector('.nt-rapido-al-dia').hidden=hay;r.classList.toggle('es-vacio',!hay);
}
async function publicarEntreno(boton){
 boton.disabled=true;const id=boton.dataset.publicarEntreno;
 try{if(!window.ntPublicarBorradores)throw new Error('Abre Planificación para publicar.');const r=await window.ntPublicarBorradores(id);
  notice(r.publicadas?`Publicaste ${r.publicadas} ${r.publicadas===1?'sesión':'sesiones'}.${r.faltan?` ${r.faltan} ${r.faltan===1?'quedó':'quedaron'} en borrador porque les faltan datos.`:''}`:`Ninguna estaba lista: ${r.faltan} ${r.faltan===1?'sesión tiene':'sesiones tienen'} datos pendientes.`);
  await cargarAlumnos();}catch(e){notice(e.message);boton.disabled=false;}
}
// La pauta se publica desde su propio editor (así nunca choca con cambios sin guardar): se abre y se publica.
async function publicarPauta(boton){
 const id=boton.dataset.publicarPautaInicio;boton.disabled=true;
 [...document.querySelectorAll('.office-rail nav button')].find(b=>b.textContent.trim()==='Evaluación y plan')?.click();
 const esperar=async(fn,ms=6000)=>{for(let t=0;t<ms;t+=120){const v=fn();if(v)return v;await new Promise(r=>setTimeout(r,120));}return null;};
 const chip=await esperar(()=>document.querySelector(`[data-pick-patient="${CSS.escape(id)}"]`));
 if(chip&&chip.getAttribute('aria-pressed')!=='true')chip.click();
 const listo=await esperar(()=>programPatient()?.id===id&&document.querySelector('#plan-status')?.value==='draft'&&document.querySelector('[data-publicar-pauta]'));
 if(listo)listo.click();else notice('Abre su pauta y toca «Publicar para el cliente».');
}
document.addEventListener('click',async e=>{
 if(e.target.closest('[data-abrir-alumnos]'))await abrirDialogo();
 if(e.target.closest('[data-abrir-mensajes]'))await abrirMensajesDialogo();
 const pe=e.target.closest('[data-publicar-entreno]');if(pe)await publicarEntreno(pe);
 const pp=e.target.closest('[data-publicar-pauta-inicio]');if(pp)await publicarPauta(pp);
});
new MutationObserver(()=>pintarInicio()).observe(document.querySelector('main'),{childList:true,subtree:true});
cargarAlumnos();cargarCobros();
// Nombre de la consulta: se muestra a los alumnos («Plan de …»).
const formNombre=bar.querySelector('.nt-consulta-nombre'),campoNombre=formNombre.querySelector('input'),avisoNombre=formNombre.querySelector('.nt-consulta-aviso');
fetch('/api/cuenta').then(r=>r.ok?r.json():null).then(c=>{if(c?.organizacion?.name)campoNombre.value=c.organizacion.name;if(c?.organizacion?.role&&c.organizacion.role!=='owner')formNombre.hidden=true;}).catch(()=>{});
formNombre.addEventListener('click',e=>e.stopPropagation());
formNombre.addEventListener('submit',async e=>{e.preventDefault();const boton=formNombre.querySelector('button');boton.disabled=true;
 try{const r=await fetch('/api/cuenta',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({nombre:campoNombre.value})}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo guardar.');campoNombre.value=d.nombre;avisoNombre.textContent='Guardado. Tus clientes ya lo ven.';avisoNombre.classList.remove('es-error');}
 catch(err){avisoNombre.textContent=err.message;avisoNombre.classList.add('es-error');}finally{boton.disabled=false;}});
const exportar=document.querySelector('#backup-export');if(exportar)exportar.textContent='Crear respaldo completo';
const deRespaldo=()=>import('./respaldo-web.js'),avance=t=>(n,total)=>{if(n%5===0||n===total)notice(`${t} ${n} de ${total} archivos…`);};
async function respaldo(){await flush();notice('Preparando el respaldo…');const data=await (await deRespaldo()).crearRespaldo(avance('Agregando'));await saveFile(new Blob([JSON.stringify(data)],{type:'application/json'}),'NuTraining_'+new Date().toISOString().slice(0,10)+'.nutraining');notice('Respaldo listo. Guárdalo en un lugar seguro: tiene datos de salud. No incluye las fotos ni el ciclo de tus clientes.');}
for(const id of ['desktop-backup','backup-export']){const b=document.querySelector('#'+id);if(b)b.addEventListener('click',async e=>{e.stopImmediatePropagation();e.preventDefault();try{await respaldo();}catch(err){notice(err.message||'No se pudo crear el respaldo.');}},true);}
const archivo=document.createElement('input');archivo.type='file';archivo.accept='.nutraining,.json,application/json';archivo.hidden=true;document.body.append(archivo);
document.querySelector('#desktop-import').addEventListener('click',()=>{archivo.value='';archivo.click();});
archivo.addEventListener('change',async()=>{const f=archivo.files[0];if(!f)return;try{
 notice('Leyendo '+f.name+'…');try{await flush();}catch{}
 const texto=await f.text();let leido;try{leido=JSON.parse(texto);}catch{throw new Error('Este archivo no es un respaldo válido de NuTraining.');}
 notice('Importando el respaldo…');
 const data=await (await deRespaldo()).importarRespaldo(leido,avance('Importando'));
 if(data.alreadyImported){notice('Este respaldo ya estaba importado; no se duplicó nada.');return;}
 notice(`Importado: ${data.imported} persona(s). Actualizando…`);setTimeout(()=>location.reload(),800);
}catch(e){notice(e.message);}});
document.querySelector('#nt-salir').addEventListener('click',async()=>{try{await flush();}catch{}await window.ntSupabase.auth.signOut();});
// «Alumnos» es una sección propia del menú (centro de accesos); el botón de arriba y la tarjeta de Inicio llevan a ella.
const alumnosMod=import('./alumnos-ui.js');
// «Mi consulta» (planes, cobros y lo que falta por paciente) va justo después de Alumnos en el menú.
alumnosMod.then(()=>import('./consulta-ui.js')).then(()=>import('./agenda-ui.js')).catch(e=>console.warn('Agenda:',e)).then(()=>import('./config-ui.js')).catch(e=>console.warn('Configuración:',e));
import('./app-alumno-ui.js').catch(()=>{});
import('./informes-ui.js').catch(()=>{});
import('./evaluacion-ui.js').catch(e=>console.warn('Evaluación:',e));
import('./inicio-ui.js').catch(e=>console.warn('Inicio:',e));
import('./ficha-ui.js').catch(e=>console.warn('Ficha:',e));
async function abrirDialogo(){(await alumnosMod).abrirAlumnos();}
document.addEventListener('nt-alumnos-cambio',()=>cargarAlumnos());
document.querySelector('#nt-alumnos-abrir').addEventListener('click',abrirDialogo);
async function abrirMensajesDialogo(id=null){if(!mensajesMod)await cargarMensajesMod();await mensajesMod.abrirMensajes(typeof id==='string'?id:null);}
window.ntAbrirMensajes=abrirMensajesDialogo;
document.addEventListener('click',e=>{const b=e.target.closest('[data-escribir-a]');if(b){e.preventDefault();abrirMensajesDialogo(b.dataset.escribirA);}});
document.querySelector('#nt-mensajes-abrir').addEventListener('click',()=>abrirMensajesDialogo());
cargarMensajesMod().catch(()=>{});
// Celular: la sección abierta queda siempre a la vista en la franja de secciones.
const franja=document.querySelector('.office-rail nav');
if(franja){const centrar=()=>{if(innerWidth>760)return;const a=franja.querySelector('button.active,button[aria-current]');if(a)franja.scrollTo({left:a.offsetLeft-franja.clientWidth/2+a.offsetWidth/2,behavior:'smooth'});};
 new MutationObserver(centrar).observe(franja,{subtree:true,attributes:true,attributeFilter:['class','aria-current']});setTimeout(centrar,300);}
// Pauta de alimentación: un botón claro para que el alumno la vea (la deja Vigente y la guarda).
const estadoPauta=document.querySelector('#plan-status');
if(estadoPauta){
 const caja=document.createElement('div');caja.className='nt-pauta-publicar';estadoPauta.closest('.plan-metadata')?.append(caja);
 let visto='';
 const pintar=()=>{const v=estadoPauta.value;if(v===visto)return;visto=v;
  caja.innerHTML=v==='active'?`<span class="nt-pauta-vigente">${icon('circle-check',{size:16})}Vigente: tu cliente la ve</span>`
   :`<button type="button" class="primary" data-publicar-pauta>${icon('send',{size:16})}Publicar para el cliente</button><small>${v==='archived'?'Está archivada: el cliente no la ve.':'Está en borrador: el cliente aún no la ve.'}</small>`;};
 estadoPauta.addEventListener('change',pintar);setInterval(pintar,700);pintar();
 caja.addEventListener('click',e=>{if(!e.target.closest('[data-publicar-pauta]'))return;estadoPauta.value='active';estadoPauta.dispatchEvent(new Event('change',{bubbles:true}));pintar();document.querySelector('#program-save')?.click();});
}
// Nutrición: Imprimir, PDF cliente y Excel se juntan en un solo botón «Exportar» (no se usan siempre).
const accionesNut=document.querySelector('body>header .actions');
if(accionesNut&&!accionesNut.querySelector('.nt-exportar')){
 const botones=[...accionesNut.querySelectorAll('button')];
 const menuExp=document.createElement('details');menuExp.className='nt-exportar';
 menuExp.innerHTML=`<summary class="nt-alumnos-boton">${icon('download',{size:16})}<span>Exportar</span>${icon('chevron-down',{size:16})}</summary><div class="nt-exportar-lista"></div>`;
 const lista=menuExp.querySelector('.nt-exportar-lista');
 for(const b of botones){b.classList.remove('primary','quiet');lista.append(b);}
 const pista=document.createElement('p');pista.id='export-hint';pista.className='export-hint';pista.setAttribute('role','status');lista.prepend(pista);for(const b of botones)b.setAttribute('aria-describedby','export-hint');
 accionesNut.append(menuExp);
 lista.addEventListener('click',e=>{if(e.target.closest('button'))menuExp.open=false;});
 document.addEventListener('click',e=>{if(menuExp.open&&!menuExp.contains(e.target))menuExp.open=false;});
}
// Planificación: los filtros (programa, estado, tipo) quedan detrás de un botón; la persona sigue a la vista.
let filtrosAbiertos=false;
function botonFiltros(){
 const caja=document.querySelector('.nt-calendar-filters'),fila=document.querySelector('.nt-calendar-context ~ .nt-quickpick, main .view.active .nt-quickpick[aria-label="Elegir cliente"]')||caja;if(!caja||fila.querySelector('.nt-filtros-boton'))return;
 const activos=[...caja.querySelectorAll('select[data-nt-filter]:not([data-nt-filter="client"])')].filter(s=>s.value).length;
 const b=document.createElement('button');b.type='button';b.className='nt-alumnos-boton nt-filtros-boton';b.setAttribute('aria-expanded',String(filtrosAbiertos));
 b.innerHTML=`${icon('sliders-horizontal',{size:16})}<span>Filtros${activos?` · ${activos}`:''}</span>`;
 b.addEventListener('click',()=>{filtrosAbiertos=!filtrosAbiertos;caja.classList.toggle('filtros-abiertos',filtrosAbiertos);b.setAttribute('aria-expanded',String(filtrosAbiertos));});
 caja.classList.toggle('filtros-abiertos',filtrosAbiertos);
 fila.append(b);
}
new MutationObserver(botonFiltros).observe(document.querySelector('main'),{childList:true,subtree:true});

// ── Barra lateral que se oculta (queda solo con íconos) y sello de fondo ───────────────────────────
// Se recuerda en este equipo. Atajo: tecla «[». En celular la barra ya es una franja compacta.
{
 const raiz=document.documentElement,rail=document.querySelector('.office-rail');
 let mini=false;try{mini=localStorage.getItem('nt-barra-mini')==='1';}catch{}
 // El texto de cada botón va en su propio span, para ocultarlo con transición y mostrarlo como globo.
 const envolver=()=>{for(const b of rail.querySelectorAll('nav>button')){
  if(!b.querySelector('.nt-nav-txt')){const t=[...b.childNodes].filter(n=>n.nodeType===3&&n.nodeValue.trim());if(t.length){const s=document.createElement('span');s.className='nt-nav-txt';s.textContent=t.map(n=>n.nodeValue).join('').trim();t.forEach(n=>n.remove());b.append(s);}}
  const txt=b.querySelector('.nt-nav-txt')?.textContent||'';if(txt&&b.dataset.ntTip!==txt){b.dataset.ntTip=txt;if(!b.getAttribute('aria-label'))b.setAttribute('aria-label',txt);}}};
 envolver();new MutationObserver(envolver).observe(rail,{childList:true,subtree:true});
 const boton=document.createElement('button');boton.type='button';boton.className='nt-rail-toggle';
 const pintar=()=>{raiz.classList.toggle('nt-rail-mini',mini);boton.innerHTML=icon(mini?'chevron-right':'chevron-left',{size:16});
  boton.setAttribute('aria-label',mini?'Mostrar la barra lateral':'Ocultar la barra lateral');boton.title=(mini?'Mostrar':'Ocultar')+' la barra lateral ( [ )';boton.setAttribute('aria-expanded',String(!mini));};
 const cambiar=()=>{mini=!mini;try{localStorage.setItem('nt-barra-mini',mini?'1':'0');}catch{}raiz.classList.add('nt-rail-anima');pintar();setTimeout(()=>raiz.classList.remove('nt-rail-anima'),450);};
 boton.addEventListener('click',cambiar);rail.append(boton);pintar();
 document.addEventListener('keydown',e=>{if(e.key!=='['||e.metaKey||e.ctrlKey||e.altKey)return;const t=e.target;if(t.closest?.('input,textarea,select,[contenteditable],dialog'))return;e.preventDefault();cambiar();});
}

// Piso de 12 px para el texto de la interfaz: lo que quedó más chico en hojas antiguas sube a 12 px.
// No toca el documento del paciente (vista previa del PDF) ni los íconos.
{
 const fuera='svg,.client-document,.nt-pdf-preview,[data-pdf],iframe,.nt-sello-fondo';
 let pendiente=0;
 const ajustar=()=>{pendiente=0;for(const m of document.querySelectorAll('main,dialog[open]'))for(const e of m.querySelectorAll('*')){if(e.dataset.ntPiso||e.closest(fuera)||!e.childNodes.length)continue;
   if(![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))continue;
   const t=parseFloat(getComputedStyle(e).fontSize);if(t>0&&t<12){e.style.setProperty('font-size','12px','important');e.dataset.ntPiso='1';}}};
 const pedir=()=>{if(!pendiente)pendiente=setTimeout(()=>requestAnimationFrame(ajustar),250);};
 new MutationObserver(pedir).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden','class']});pedir();
}
// El logo también vuelve a Inicio desde Alumnos, Mi consulta o Administración (esas secciones se cierran con el menú).
document.querySelector('.office-wordmark')?.addEventListener('click',e=>{if(!document.documentElement.dataset.ntHub)return;e.stopPropagation();document.querySelector('.office-rail nav [data-nt-page="home"]')?.click();});
