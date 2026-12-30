// Administración (solo cuentas en platform_admins): profesionales, alumnos, suscripciones, mensajes, verificaciones y sistema.
// Se ven cuentas, correos, conteos y fechas; nunca mediciones, pautas, sesiones ni conversaciones entre profesional y alumno.
import {icon} from './icons.js';
import {porTramos,conPausa} from './listas.js';
import {avatar} from './perfil-ui.js';
import {PLANES_NT,planNT,pesosNT} from './planes-nt.js';
import {profesion,especialidad,TIPOS_DOCUMENTO} from './directorio-datos.js';
import {verDocumento} from './directorio-ui.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pedir=async(ruta,opciones={})=>{const r=await fetch(ruta,{...opciones,headers:{'Content-Type':'application/json'}});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo completar.');return d;};
const enviar=(ruta,cuerpo={},method='POST')=>pedir('/api/admin/'+ruta,{method,body:JSON.stringify(cuerpo)});
const hace=iso=>{if(!iso)return 'nunca';const m=Math.round((Date.now()-Date.parse(iso))/6e4);if(m<2)return 'recién';if(m<60)return `hace ${m} min`;const h=Math.round(m/60);if(h<24)return `hace ${h} h`;const d=Math.round(h/24);if(d<31)return `hace ${d} ${d===1?'día':'días'}`;return corta(iso);};
const corta=iso=>iso?new Date(iso).toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'numeric'}):'';
const fechaHora=iso=>iso?new Date(iso).toLocaleString('es-CL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
const DIA=864e5,cuantos=(n,uno,varios)=>`${n} ${n===1?uno:varios}`,norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const TIPOS={mensaje:'Aviso de mensaje',plan:'Plan actualizado',prueba:'Prueba',suscripcion:'Plan elegido',directorio:'Perfil público',cuenta:'Aviso de cuenta',bienvenida:'Bienvenida',acceso:'Enlace de acceso',soporte:'Soporte',anuncio:'Anuncio',directo:'Correo directo',cambio:'Cambio de profesional'};
const FUENTES={web:'Profesional',alumno:'Alumno',servidor:'Servidor'};
const ACCIONES={crear:'Creó la cuenta de',acceso:'Cambió el acceso de',suspender:'Suspendió a',reactivar:'Reactivó a',enlace:'Envió un enlace de acceso a',correo:'Escribió un correo a',novedades:'Cambió las novedades por correo de',eliminar:'Eliminó la cuenta de',restaurar:'Recuperó la cuenta de',borrar:'Borró para siempre a','alumno-agregar':'Agregó un alumno a','alumno-invitar':'Volvió a invitar a','alumno-mover':'Cambió de profesional a','alumno-quitar':'Quitó el acceso a','alumno-restaurar':'Devolvió el acceso a','cuenta-borrar':'Borró la cuenta de alumno',anuncio:'Envió un anuncio a'};
const ESTADOS={activa:['Plan pagado','es-ok'],prueba:['En prueba','es-azul'],cortesia:['Sin vencimiento','es-ok'],vencida:['Vencida','es-mal'],suspendida:['Suspendida','es-mal'],eliminada:['Eliminada','']};
const CARGANDO='<div class="gs-esqueleto" role="status"><span class="sr-only">Cargando…</span><i></i><i></i><i></i><i></i></div>';
const chapa=e=>e.demo||e.admin?`<span class="gs-chapa">${e.demo?'Ejemplo':'Administra'}</span>`:`<span class="gs-chapa ${ESTADOS[e.estado][1]}">${ESTADOS[e.estado][0]}</span>`;

const SECCIONES=[['resumen','Resumen','layout-grid'],['profesionales','Profesionales','users'],['alumnos','Alumnos','graduation-cap'],['mensajes','Mensajes','messages-square'],['sistema','Sistema','sliders-horizontal']];
// Profesionales reúne sus cuentas, lo que pagan y los perfiles que piden aparecer en el directorio.
const DENTRO=[['profesionales','Cuentas'],['suscripciones','Planes y pagos'],['verificaciones','Perfiles']],madre=v=>DENTRO.some(([x])=>x===v)?'profesionales':v;
// Una acción principal por sección, siempre en el mismo lugar.
const PRINCIPAL={resumen:['data-gs-nuevo','user-plus','Agregar profesional'],profesionales:['data-gs-nuevo','user-plus','Agregar profesional'],alumnos:['data-gs-alumno-acc="nuevo"','user-plus','Agregar alumno'],mensajes:['data-gs-anuncio','megaphone','Escribir a varios']};
const mas=(etiqueta,acciones)=>`<details class="pc-mas"><summary aria-label="${esc(etiqueta)}" title="Más acciones">${icon('ellipsis',{size:20})}</summary><div class="pc-menu">${acciones}</div></details>`;
const hub=document.createElement('section');hub.id='nt-admin';hub.className='nt-hub nt-admin';hub.hidden=true;hub.setAttribute('aria-labelledby','nt-admin-titulo');
hub.innerHTML=`<div class="nt-hub-cab"><div><h1 id="nt-admin-titulo">Administración</h1></div>
 <div class="gs-cab-acc"><button type="button" class="gs-boton es-icono" data-gs-recargar aria-label="Actualizar" data-tip="Actualizar">${icon('refresh-cw',{size:18})}</button><span class="gs-principal"></span></div></div>
<div class="gs-secciones" role="tablist" aria-label="Secciones de Administración">${SECCIONES.map(([id,t,i],n)=>`<button type="button" role="tab" id="gs-tab-${id}" aria-selected="${!n}" ${n?'tabindex="-1"':''} aria-controls="gs-vista" data-gs-vista="${id}">${icon(i,{size:18})}<span>${t}</span><b class="gs-pestana-n" data-n="${id}" hidden></b></button>`).join('')}</div>
<div class="gs-dentro" role="group" aria-label="Profesionales" hidden>${DENTRO.map(([v,t])=>`<button type="button" data-gs-ir="${v}">${t}<b class="gs-pestana-n" data-n="${v}-n" hidden></b></button>`).join('')}</div>
<p class="nt-alumnos-aviso gs-aviso" role="status" aria-live="polite"></p>
<div id="gs-vista" role="tabpanel" class="gs-vista" tabindex="-1"></div>`;
const $=s=>hub.querySelector(s),caja=()=>$('#gs-vista');
const ficha=document.createElement('dialog');ficha.className='nt-admin gs-ficha';ficha.setAttribute('aria-labelledby','gs-ficha-titulo');
const consulta=document.createElement('dialog');consulta.className='nt-admin gs-pregunta';consulta.setAttribute('aria-labelledby','gs-pregunta-titulo');
let vista='resumen',sistema='registro',resumen=null,entrenadores=[],alumnos=null,opciones=null,conversaciones=null,hilo=null,charla=null,abierto=null,detalle=null,correos=null,errores=null,planes=null,profesionales=null,acciones=null;
const f={profesionales:{q:'',estado:'todos',orden:'visita'},alumnos:{q:'',estado:'todos',org:''},mensajes:{q:''},suscripciones:{estado:''}},borradores=new Map(),abiertos=new Set();
// El aviso vive en la página o, si está abierta, en la ficha: un diálogo tapa lo de atrás.
const aviso=(t,mal=false)=>{for(const a of [$('.gs-aviso'),ficha.querySelector('.gs-aviso')]){if(!a)continue;a.textContent=t||'';a.classList.toggle('es-error',!!mal);}};
const quien=e=>e.nombre||e.email||e.consulta,inactiva=e=>!e.demo&&!e.admin&&e.estado!=='eliminada'&&Math.max(Date.parse(e.ultimaVisita)||0,Date.parse(e.creada)||0)<Date.now()-30*DIA;
const visitaDe=e=>e.ultimaVisita?hace(e.ultimaVisita):'aún no entra';
const quedan=a=>Math.max(0,Math.ceil((Date.parse(a.hasta)-Date.now())/DIA));
function vence(e){const a=e.acceso;if(e.demo||e.admin)return '';if(!a||e.estado==='eliminada')return e.eliminada?'desde el '+corta(e.eliminada):'';if(a.estado==='cortesia')return '';if(e.estado==='suspendida')return '';return e.estado==='vencida'?'desde el '+corta(a.hasta):e.estado==='prueba'?(quedan(a)===1?'queda 1 día':`quedan ${quedan(a)} días`):`${planNT(a.plan)?.nombre||'Plan'}, hasta el ${corta(a.hasta)}`;}
const reales=()=>entrenadores.filter(e=>!e.demo&&!e.admin&&e.estado!=='eliminada');

// ---------- Resumen ----------
function pintarResumen(){
 if(!resumen){caja().innerHTML=CARGANDO;return;}const r=resumen,s=r.estados;
 const dato=(n,t,ic,ir,filtro='')=>`<button type="button" class="nt-hub-dato" data-gs-ir="${ir}" data-gs-filtro="${filtro}"><span class="nt-hub-dato-icono" aria-hidden="true">${icon(ic,{size:18})}</span><strong>${n}</strong><span>${t}</span></button>`;
 const pend=[];
 const pon=(ic,t,det,ir,filtro='',mal=false)=>pend.push(`<li><button type="button" class="gs-pendiente${mal?' es-mal':''}" data-gs-ir="${ir}" data-gs-filtro="${filtro}"><span class="gs-pend-icono" aria-hidden="true">${icon(ic,{size:18})}</span><span><b>${t}</b><small>${det}</small></span>${icon('chevron-right',{size:18})}</button></li>`);
 const nombres=l=>esc(l.slice(0,3).map(x=>x.nombre).join(', '))+(l.length>3?` y ${l.length-3} más`:'');
 if(r.sinLeer)pon('message-circle',cuantos(r.sinLeer,'conversación sin leer','conversaciones sin leer'),'Profesionales que esperan tu respuesta','mensajes');
 if(r.pedidos.length)pon('credit-card',cuantos(r.pedidos.length,'persona pidió un plan','personas pidieron un plan'),nombres(r.pedidos),'suscripciones');
 if(r.vencen.length)pon('hourglass',cuantos(r.vencen.length,'prueba termina en 3 días o menos','pruebas terminan en 3 días o menos'),nombres(r.vencen),'suscripciones');
 if(r.porRevisar)pon('badge-check',cuantos(r.porRevisar,'perfil por revisar','perfiles por revisar'),'Títulos y documentos para el directorio','verificaciones');
 if(r.inactivas)pon('clock',cuantos(r.inactivas,'cuenta sin entrar','cuentas sin entrar'),'Hace 30 días o más','profesionales','inactivas');
 if(r.errores)pon('bug',cuantos(r.errores,'error sin resolver','errores sin resolver'),'Fallas que vieron profesionales o alumnos','sistema','errores',true);
 if(!r.correoActivo)pon('mail','El envío de correos está apagado','Falta la clave del servicio de correo en el servidor','sistema','correos',true);
 const total=Object.values(s).reduce((a,b)=>a+b,0)-s.eliminada,barra=['activa','cortesia','prueba','vencida','suspendida'].filter(k=>s[k]);
 caja().innerHTML=`<div class="nt-hub-resumen gs-resumen">${dato(total,total===1?'profesional':'profesionales','users','profesionales')}${dato(`${r.alumnosActivos}<small> de ${r.alumnos}</small>`,'alumnos con cuenta activa','graduation-cap','alumnos')}${dato(r.activos7,'personas entraron esta semana','activity','profesionales')}${dato(pesosNT(r.ingresos),'al mes, según los planes activos','wallet','suscripciones')}</div>
 <div class="gs-dos"><section class="gs-panel gs-bloque"><h2>Por atender</h2>${pend.length?`<ul class="gs-pendientes">${pend.join('')}</ul>`:`<p class="gs-vacio">${icon('circle-check',{size:18})}No hay nada pendiente.</p>`}</section>
 <section class="gs-panel gs-bloque"><h2>Cuentas profesionales</h2>${total?`<div class="gs-barra" aria-hidden="true">${barra.map(k=>`<i class="es-${k}" style="flex:${s[k]}"></i>`).join('')}</div>`:''}<ul class="gs-leyenda">${['activa','cortesia','prueba','vencida','suspendida','eliminada'].map(k=>`<li><button type="button" data-gs-ir="profesionales" data-gs-filtro="${k}"><i class="es-${k}" aria-hidden="true"></i><span>${ESTADOS[k][0]}</span><b>${s[k]}</b></button></li>`).join('')}</ul></section></div>`;
}

// ---------- Profesionales ----------
const FILTROS_PRO=[['todos','Todos',e=>e.estado!=='eliminada'],['activa','Plan pagado',e=>!e.admin&&e.estado==='activa'],['prueba','En prueba',e=>!e.admin&&e.estado==='prueba'],['cortesia','Sin vencimiento',e=>!e.admin&&e.estado==='cortesia'],['vencida','Vencidas',e=>!e.admin&&e.estado==='vencida'],['inactivas','Sin entrar hace 30 días',inactiva],['suspendida','Suspendidas',e=>e.estado==='suspendida'],['eliminada','Eliminadas',e=>e.estado==='eliminada']];
const ORDEN={visita:['Última visita',(a,b)=>b.ultimaVisita.localeCompare(a.ultimaVisita)],nombre:['Nombre',(a,b)=>quien(a).localeCompare(quien(b),'es')],vence:['Vence antes',(a,b)=>((a.acceso.estado==='cortesia'?'9':a.acceso.hasta)||'9').localeCompare((b.acceso.estado==='cortesia'?'9':b.acceso.hasta)||'9')],alumnos:['Más alumnos',(a,b)=>b.activos-a.activos],nueva:['Más nuevas',(a,b)=>b.creada.localeCompare(a.creada)]};
const mostrar=(que,lista,actual,cuenta)=>`<label class="gs-orden"><span>Mostrar</span><select data-gs-estado="${que}">${lista.filter(([id])=>id==='todos'||id===actual||cuenta(id)).map(([id,t])=>`<option value="${id}" ${id===actual?'selected':''}>${t} (${cuenta(id)})</option>`).join('')}</select></label>`;
const buscador=(que,texto)=>`<label class="nt-hub-buscar"><span class="sr-only">${texto}</span>${icon('search',{size:18})}<input type="search" data-gs-buscar="${que}" placeholder="${texto}" autocomplete="off" value="${esc(f[que].q)}"></label>`;
function filaPro(e){
 return `<li><button type="button" class="gs-persona" data-gs-ficha="${esc(e.id)}">${avatar({nombre:e.nombre,foto:e.foto},e.email,44)}
  <span class="gs-persona-txt"><b>${esc(quien(e))}</b><span>${esc(e.nombre?e.email:e.consulta)}</span></span>
  <span class="gs-persona-est">${chapa(e)}<small>${esc(vence(e))}</small></span>
  <span class="gs-cifras"><b>${e.activos}</b> ${e.activos===1?'alumno activo':'alumnos activos'}<small>de ${e.alumnos} · ${cuantos(e.fichas,'ficha','fichas')}</small></span>
  <span class="gs-cuando${inactiva(e)?' es-mal':''}"><small>Entró</small> ${esc(visitaDe(e))}</span>${icon('chevron-right',{size:18})}</button></li>`;
}
function pintarProfesionales(){
 const q=norm(f.profesionales.q),fil=FILTROS_PRO.find(x=>x[0]===f.profesionales.estado)||FILTROS_PRO[0],cuenta=id=>entrenadores.filter(FILTROS_PRO.find(x=>x[0]===id)[2]).filter(e=>!e.demo&&!e.admin).length;
 const lista=entrenadores.filter(fil[2]).filter(e=>!q||norm([e.nombre,e.email,e.consulta,e.especialidad].join(' ')).includes(q)).sort((a,b)=>a.demo-b.demo||a.admin-b.admin||ORDEN[f.profesionales.orden][1](a,b));
 caja().innerHTML=`<div class="gs-herramientas">${buscador('profesionales','Buscar por nombre, correo o consulta')}${mostrar('profesionales',FILTROS_PRO,fil[0],cuenta)}<label class="gs-orden"><span>Ordenar</span><select data-gs-orden>${Object.entries(ORDEN).map(([k,[t]])=>`<option value="${k}" ${k===f.profesionales.orden?'selected':''}>${t}</option>`).join('')}</select></label></div>
 ${lista.length?`<ul class="gs-lista gs-panel"></ul>`:`<p class="gs-panel gs-vacio">${q?'Nadie coincide con esa búsqueda.':'No hay cuentas en este grupo.'}</p>`}`;
 if(lista.length)porTramos(caja().querySelector('.gs-lista'),lista,filaPro,{clave:'admin pro '+[q,fil[0],f.profesionales.orden]});
}

// ---------- Alumnos ----------
const quieto=a=>a.cuenta&&!(Date.parse(a.ultimaVisita)>Date.now()-30*DIA);
const FILTROS_AL=[['todos','Todos',()=>true],['activos','Activos',a=>a.cuenta&&!quieto(a)],['quietos','Sin entrar hace 30 días',quieto],['invitados','Invitados sin entrar',a=>!a.cuenta]];
function filaAlumno(a){
 const b=(acc,ic,t)=>`<button type="button" class="nt-button text" data-gs-alumno-acc="${acc}" data-id="${esc(a.id)}">${icon(ic,{size:18})}<span>${t}</span></button>`;
 return `<li class="gs-alumno">${avatar({nombre:a.nombre,foto:a.foto},a.email,36)}<span class="gs-persona-txt"><b>${esc(a.nombre||a.email)}</b><span>${esc(a.email)}</span></span>
  <span class="gs-persona-est">${a.cuenta?(quieto(a)?'<span class="gs-chapa">Sin entrar</span>':'<span class="gs-chapa es-ok">Activo</span>'):'<span class="gs-chapa es-azul">Invitado</span>'}<small>${a.cuenta?'entró '+esc(hace(a.ultimaVisita)):a.invitado?esc(hace(a.invitado)):'sin invitación enviada'}</small></span>
  ${a.demo?'<span></span>':mas('Más acciones para '+(a.nombre||a.email),`${a.cuenta?'':b('invitar','mail','Volver a invitar')}${b('mover','arrow-right-left','Cambiar de profesional')}<hr>${b('quitar','user-x','Quitar acceso')}`)}</li>`;
}
function pintarAlumnos(){
 if(!alumnos){caja().innerHTML=CARGANDO;return;}
 const F=f.alumnos,q=norm(F.q),de=alumnos.alumnos.filter(a=>!F.org||a.org===F.org),casa=a=>!q||norm([a.nombre,a.email,a.profesional,a.consulta].join(' ')).includes(q);
 const lista=[...FILTROS_AL,['quitados','Acceso quitado'],['sueltos','Sin profesional']],cuenta=id=>id==='quitados'?alumnos.quitados.filter(a=>!F.org||a.org===F.org).length:id==='sueltos'?alumnos.sueltos.length:de.filter(a=>!a.demo).filter(FILTROS_AL.find(x=>x[0]===id)[2]).length;
 let cuerpo='';
 if(F.estado==='quitados'){const l=alumnos.quitados.filter(a=>(!F.org||a.org===F.org)&&casa(a));cuerpo=l.length?`<p class="gs-nota">Se pueden recuperar por 30 días. La ficha sigue con su profesional.</p><ul class="gs-lista gs-panel">${l.map(a=>`<li class="gs-alumno">${avatar({nombre:a.nombre},a.email,36)}<span class="gs-persona-txt"><b>${esc(a.nombre)}</b><span>${esc(a.email)}</span></span><span class="gs-persona-est"><span>${esc(a.consulta)}</span><small>quitado ${esc(hace(a.quitado))}</small></span><span class="gs-acc"><button type="button" class="gs-boton" data-gs-alumno-acc="restaurar" data-id="${esc(a.id)}">${icon('rotate-ccw',{size:18})}<span>Devolver acceso</span></button></span></li>`).join('')}</ul>`:'';}
 else if(F.estado==='sueltos'){const l=alumnos.sueltos.filter(casa);cuerpo=l.length?`<p class="gs-nota">Crearon su cuenta, pero ningún profesional los tiene en su consulta.</p><ul class="gs-lista gs-panel">${l.map(a=>`<li class="gs-alumno">${avatar({nombre:a.nombre,foto:a.foto},a.email,36)}<span class="gs-persona-txt"><b>${esc(a.nombre||a.email)}</b><span>${esc(a.email)}</span></span><span class="gs-persona-est">${a.solicitud==='pendiente'?`<span class="gs-chapa es-azul">Pidió unirse</span><small>a ${esc(a.consulta)}</small>`:a.solicitud==='rechazada'?`<span class="gs-chapa">Rechazado</span><small>por ${esc(a.consulta)}</small>`:`<small>entró ${esc(hace(a.ultimaVisita))}</small>`}</span><span class="gs-acc"><button type="button" class="gs-boton" data-gs-alumno-acc="asignar" data-id="${esc(a.id)}">${icon('user-plus',{size:18})}<span>Asignar</span></button><button type="button" class="gs-boton es-icono" data-gs-alumno-acc="borrar" data-id="${esc(a.id)}" aria-label="Borrar la cuenta de ${esc(a.email)}" data-tip="Borrar cuenta">${icon('trash-2',{size:18})}</button></span></li>`).join('')}</ul>`:'';}
 else{const fil=FILTROS_AL.find(x=>x[0]===F.estado)||FILTROS_AL[0],grupos=new Map();for(const a of de.filter(fil[2]).filter(casa)){if(!grupos.has(a.org))grupos.set(a.org,[]);grupos.get(a.org).push(a);}
  const orden=[...grupos].sort((x,y)=>x[1][0].demo-y[1][0].demo||y[1].length-x[1].length),pocos=orden.length<=3||q||F.org;
  cuerpo=orden.map(([org,l])=>{const e=entrenadores.find(x=>x.id===org),t=l[0];return `<details class="gs-panel gs-grupo" data-org="${esc(org)}" ${pocos||abiertos.has(org)?'open':''}><summary>${avatar({nombre:t.profesional,foto:e?.foto},t.consulta,40)}<span class="gs-persona-txt"><b>${esc(t.profesional)}</b><span>${esc(t.demo?'Consulta de ejemplo':t.consulta)}</span></span><span class="gs-cifras"><b>${l.filter(a=>a.cuenta&&!quieto(a)).length}</b> activos <small>de ${l.length}</small></span>${icon('chevron-down',{size:18})}</summary><ul class="gs-lista"></ul></details>`;}).join('');gruposAl=grupos;}
 caja().innerHTML=`<div class="gs-herramientas">${buscador('alumnos','Buscar alumno, correo o profesional')}${mostrar('alumnos',lista,F.estado,cuenta)}<label class="gs-orden"><span>Profesional</span><select data-gs-org><option value="">Todos</option>${entrenadores.filter(e=>e.alumnos||e.id===F.org).map(e=>`<option value="${esc(e.id)}" ${e.id===F.org?'selected':''}>${esc(quien(e))}</option>`).join('')}</select></label></div>
 ${cuerpo||`<p class="gs-panel gs-vacio">${q?'Nadie coincide con esa búsqueda.':'No hay alumnos en este grupo.'}</p>`}`;
 for(const d of caja().querySelectorAll('.gs-grupo[open]'))llenarGrupo(d);
}
// Las filas de cada profesional se dibujan al abrir su grupo.
let gruposAl=new Map();
function llenarGrupo(d){const ul=d.querySelector('.gs-lista'),l=gruposAl.get(d.dataset.org);if(ul&&l&&!ul.childElementCount)porTramos(ul,l,filaAlumno,{clave:'admin al '+d.dataset.org+f.alumnos.q+f.alumnos.estado});}

// ---------- Suscripciones y pruebas ----------
const pideA=e=>!!e.acceso?.pedido&&e.estado!=='activa',porVencer=e=>e.estado==='prueba'&&quedan(e.acceso)<=3;
const FILTROS_SUS=[['atender','Por atender',e=>pideA(e)||porVencer(e)||e.estado==='vencida'],['activa','Pagados',e=>e.estado==='activa'],['prueba','En prueba',e=>e.estado==='prueba'],['cortesia','Sin vencimiento',e=>e.estado==='cortesia']];
function pintarSuscripciones(){
 if(!resumen){caja().innerHTML=CARGANDO;return;}
 const l=reales(),cuenta=id=>l.filter(FILTROS_SUS.find(x=>x[0]===id)[2]).length,sel=f.suscripciones.estado||(cuenta('atender')?'atender':'activa'),orden=e=>pideA(e)?0:porVencer(e)?1:2;
 const lista=l.filter(FILTROS_SUS.find(x=>x[0]===sel)[2]).sort((a,b)=>(sel==='atender'?orden(a)-orden(b):0)||a.acceso.hasta.localeCompare(b.acceso.hasta));
 const fila=e=>{const n=7,pago=e.estado!=='cortesia'?`<button type="button" class="gs-boton" data-gs-pago="${esc(e.id)}">${icon('credit-card',{size:18})}<span>Registrar pago</span></button>`:'<span></span>',suma=['prueba','vencida'].includes(e.estado)?`<button type="button" class="nt-button text" data-gs-rapido="${n}" data-id="${esc(e.id)}">${icon('calendar-plus',{size:18})}<span>Dar ${n} días más</span></button>`:'';
  return `<li class="gs-sus"><button type="button" class="gs-sus-quien" data-gs-ficha="${esc(e.id)}">${avatar({nombre:e.nombre,foto:e.foto},e.email,40)}<span class="gs-persona-txt"><b>${esc(quien(e))}</b><span>${esc(pideA(e)?`Pidió el plan ${planNT(e.acceso.plan)?.nombre.toLowerCase()||''} ${hace(e.acceso.pedido)}`:vence(e)||e.email)}</span></span><span class="gs-persona-est">${pideA(e)?'<span class="gs-chapa es-azul">Pidió un plan</span>':chapa(e)}</span></button><span class="gs-acc">${pago}${mas('Más acciones para '+quien(e),suma+`<button type="button" class="nt-button text" data-gs-ficha="${esc(e.id)}">${icon('contact',{size:18})}<span>Ver ficha</span></button>`)}</span></li>`;};
 caja().innerHTML=`<div class="gs-ingreso"><p><strong>${pesosNT(resumen.ingresos)}</strong> al mes, estimado con ${cuantos(resumen.estados.activa,'plan activo','planes activos')}</p></div>
 <div class="gs-filtros" role="group" aria-label="Filtrar">${FILTROS_SUS.map(([id,t])=>`<button type="button" class="nt-hub-chip" aria-pressed="${id===sel}" data-gs-chip="suscripciones:${id}">${t}<span>${cuenta(id)}</span></button>`).join('')}</div>
 ${lista.length?`<ul class="gs-lista gs-panel">${lista.map(fila).join('')}</ul>`:`<p class="gs-panel gs-vacio">${sel==='atender'?icon('circle-check',{size:18})+'Nada por atender.':'No hay cuentas en este grupo.'}</p>`}`;
}

// ---------- Mensajes ----------
const diaDe=x=>new Date(x).toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'});
function listaCharlas(){const q=norm(f.mensajes.q),l=(conversaciones||[]).filter(c=>!q||norm([c.nombre,c.consulta,c.email].join(' ')).includes(q)).sort((a,b)=>(b.sinLeer>0)-(a.sinLeer>0));
 return l.map(c=>`<li><button type="button" class="nt-chat-persona${c.id===charla?' es-actual':''}${c.sinLeer?' tiene-nuevos':''}" data-gs-charla="${esc(c.id)}" aria-current="${c.id===charla}">${avatar({nombre:c.nombre,foto:c.foto},c.email,40)}<span class="nt-chat-persona-txt"><span class="nt-chat-persona-fila"><strong>${esc(c.nombre)}</strong><time>${c.ultimo?esc(hace(c.ultimo.fecha).replace('hace ','')):''}</time></span><span class="nt-chat-persona-fila"><span class="nt-chat-previa">${esc(c.ultimo?(c.ultimo.autor==='nutraining'?'Tú: ':'')+c.ultimo.texto:c.consulta)}</span>${c.sinLeer?`<span class="nt-chat-cuenta" aria-label="${c.sinLeer} sin leer">${c.sinLeer}</span>`:''}</span></span></button></li>`).join('')||'<li class="nt-chat-nadie">Nadie con ese nombre.</li>';}
function burbujas(){let dia='';return (hilo||[]).map(m=>{const d=diaDe(m.fecha),mio=m.autor==='nutraining';let h='';if(d!==dia){dia=d;h=`<li class="nt-chat-dia"><span>${esc(d)}</span></li>`;}
 return h+`<li class="nt-burbuja ${mio?'es-mia':'es-suya'}${m.enviando?' es-enviando':''}">${m.tipo==='mensaje'?'':`<span class="nt-burbuja-sesion">${icon(m.tipo==='anuncio'?'megaphone':'info',{size:14})}${m.tipo==='anuncio'?'Anuncio':'Aviso de cuenta'}</span>`}<p>${esc(m.texto)}</p><span class="nt-burbuja-pie"><time>${new Date(m.fecha).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'})}</time>${mio?`<span>${icon(m.leido?'check-check':'check',{size:14})}${m.enviando?'Enviando…':m.leido?'Visto':'Enviado'}</span>`:''}</span></li>`;}).join('')||'<li class="nt-chat-inicio">Todavía no se han escrito. Lo que envíes le llega a Mensajes, y un correo le avisa.</li>';}
function pintarMensajes(){
 if(!conversaciones){caja().innerHTML=CARGANDO;return;}const c=conversaciones.find(x=>x.id===charla);
 caja().innerHTML=`<div class="gs-charlas gs-panel${c?' con-hilo':''}"><aside aria-label="Profesionales"><div class="gs-charlas-cab">${buscador('mensajes','Buscar profesional')}</div><ul class="nt-chat-personas">${listaCharlas()}</ul></aside>
 <section>${c?`<header class="nt-chat-cab"><button type="button" class="gs-boton es-icono gs-volver" data-gs-charla="" aria-label="Volver a la lista">${icon('chevron-left',{size:18})}</button>${avatar({nombre:c.nombre,foto:c.foto},c.email,40)}<div class="nt-chat-quien"><h3>${esc(c.nombre)}</h3><p>${esc(c.consulta)}</p></div><button type="button" class="gs-boton" data-gs-ficha="${esc(c.id)}">${icon('contact',{size:18})}<span>Ver ficha</span></button></header><ol class="nt-chat-mensajes" aria-live="polite">${hilo?burbujas():''}</ol><form class="nt-chat-escribir" data-gs-escribir><label class="sr-only" for="gs-texto">Mensaje para ${esc(c.nombre)}</label><textarea id="gs-texto" rows="1" maxlength="2000" placeholder="Escribe a ${esc(c.nombre.split(' ')[0])}…">${esc(borradores.get(charla)||'')}</textarea><button type="submit" class="gs-boton es-fuerte">${icon('send',{size:18})}<span>Enviar</span></button></form>`:`<div class="nt-chat-vacio">${icon('messages-square',{size:28})}<p><b>Elige un profesional</b>Te lee en Mensajes, en la conversación Soporte NuTraining.</p></div>`}</section></div>`;
 const m=caja().querySelector('.nt-chat-mensajes');if(m)m.scrollTop=m.scrollHeight;
}
async function abrirCharla(id,foco=true){
 charla=id||null;hilo=null;pintarMensajes();if(!charla)return;
 try{const d=await pedir('/api/admin/mensajes/'+charla);if(charla!==id)return;hilo=d.mensajes;const c=conversaciones.find(x=>x.id===id);if(c?.sinLeer){c.sinLeer=0;if(resumen)resumen.sinLeer=Math.max(0,resumen.sinLeer-1);insignias();enviar(`mensajes/${id}/leido`).catch(()=>{});}pintarMensajes();if(foco&&matchMedia('(pointer:fine)').matches)$('#gs-texto')?.focus({preventScroll:true});}catch(e){aviso(e.message,true);}
}
async function escribir(){
 const t=$('#gs-texto'),texto=t.value.trim(),id=charla;if(!texto){t.focus();return;}
 const temp={autor:'nutraining',tipo:'mensaje',texto,fecha:new Date().toISOString(),enviando:true};hilo=[...(hilo||[]),temp];borradores.delete(id);pintarMensajes();$('#gs-texto').focus();
 try{const d=await enviar('mensajes/'+id,{texto});if(charla===id){hilo=hilo.filter(m=>m!==temp).concat(d.mensaje);}const c=conversaciones.find(x=>x.id===id);c.ultimo={texto,autor:'nutraining',tipo:'mensaje',fecha:d.mensaje.fecha};conversaciones=[c,...conversaciones.filter(x=>x!==c)];if(charla===id&&vista==='mensajes'){const b=$('#gs-texto')?.value;if(b)borradores.set(id,b);pintarMensajes();$('#gs-texto')?.focus();}}
 catch(e){hilo=(hilo||[]).filter(m=>m!==temp);borradores.set(id,texto);if(vista==='mensajes')pintarMensajes();aviso(e.message,true);}
}
// Con la sección abierta, lo nuevo llega solo cada 10 segundos sin tocar lo que se está escribiendo.
setInterval(async()=>{if(hub.hidden||vista!=='mensajes'||document.visibilityState!=='visible'||!conversaciones)return;
 try{const id=charla,[a,b]=await Promise.all([pedir('/api/admin/mensajes'),id?pedir('/api/admin/mensajes/'+id):null]);if(vista!=='mensajes'||charla!==id||hilo?.some(m=>m.enviando))return;conversaciones=a.conversaciones;const l=caja().querySelector('.nt-chat-personas');
  if(b){const nuevos=JSON.stringify(b.mensajes)!==JSON.stringify(hilo),m=caja().querySelector('.nt-chat-mensajes'),c=conversaciones.find(x=>x.id===id);hilo=b.mensajes;if(nuevos&&m){const pegado=m.scrollHeight-m.scrollTop-m.clientHeight<60;m.innerHTML=burbujas();if(pegado)m.scrollTop=m.scrollHeight;}if(c?.sinLeer){c.sinLeer=0;enviar(`mensajes/${id}/leido`).catch(()=>{});}}
  if(l&&!l.contains(document.activeElement))l.innerHTML=listaCharlas();}catch{}},10000);

// ---------- Verificaciones y sistema ----------
const EST={en_revision:['Por revisar','clock',''],aprobado:['Aprobado','circle-check','es-ok'],rechazado:['Con cambios pedidos','circle-alert','es-mal']};
function pintarVerificaciones(){
 if(!profesionales){caja().innerHTML=CARGANDO;return;}
 caja().innerHTML=profesionales.length?`<ul class="gs-prof">${profesionales.map(p=>{const [t,i,c]=EST[p.estado],reg=profesion(p.profesion)?.registro,extra=p.pendiente&&p.estado==='aprobado';return `<li class="gs-panel" data-gs-prof="${esc(p.id)}">${avatar({nombre:p.nombre,foto:p.foto},p.email,64)}<div><div class="gs-prof-cab"><h3>${esc(p.nombre||p.email)}</h3><span class="gs-estado ${extra?'':c}">${icon(extra?'clock':i,{size:14})}${extra?'Aprobado, con un documento nuevo':t}${p.estado==='aprobado'&&!p.visible?' (oculto)':''}</span></div><p class="gs-correo">${esc(profesion(p.profesion)?.nombre)} · ${esc(p.email)}${p.comuna?' · '+esc(p.comuna):''}</p><p><b>${esc(p.titular)}</b></p><p>${esc(p.bio)}</p><p class="gs-correo">${p.especialidades.map(e=>esc(especialidad(e))).join(', ')}</p>
  ${reg?`<p>Registro de la Superintendencia de Salud: <b>${esc(p.registro||'sin número')}</b>. <a href="https://rnpi.superdesalud.gob.cl/" target="_blank" rel="noopener noreferrer">Comprobar en el registro</a></p>`:''}
  <ul class="gs-mini">${p.documentos.map(d=>`<li><b>${esc(d.nombre)}</b><span>${esc(d.institucion)}, ${d.ano} · ${TIPOS_DOCUMENTO[d.tipo]}${d.verificado?' · verificado':''}</span><button type="button" class="gs-boton" data-gs-doc="${esc(d.id)}">${icon('eye',{size:16})}<span>Ver documento</span></button></li>`).join('')}</ul>${p.motivo&&p.estado==='rechazado'?`<p class="gs-correo">Le pediste: ${esc(p.motivo)}</p>`:''}
  ${p.pendiente||p.estado==='aprobado'?`<form data-gs-revision="${esc(p.id)}" novalidate><label>Motivo, si no lo apruebas<input name="motivo" maxlength="400" placeholder="Ej.: la foto del título no se lee"></label><div class="gs-demo-acciones">${p.pendiente?`<button type="submit" value="aprobar" class="gs-boton es-fuerte">${icon('badge-check',{size:16})}<span>Aprobar</span></button>`:''}<button type="submit" value="rechazar" class="gs-boton"><span>${extra?'No aceptar el documento nuevo':p.estado==='aprobado'?'Quitar la aprobación':'Pedir un cambio'}</span></button></div></form>`:''}</div></li>`;}).join('')}</ul>`:`<div class="gs-panel gs-sin-errores">${icon('badge-check',{size:20})}<p><b>Nadie ha enviado su perfil todavía.</b> Cuando un profesional envíe su título, lo revisas aquí antes de publicarlo.</p></div>`;
}
function pintarPlanes(){
 if(!planes){caja().innerHTML=CARGANDO;return;}
 caja().innerHTML=planes.funciones.map(f=>`<section class="gs-panel gs-funcion"><div><h3>${esc(f.nombre)}</h3><p>${esc(f.detalle)}</p></div><div class="gs-funcion-planes">${planes.planes.map(p=>{const v=f.planes[p.id];return `<form data-gs-funcion="${esc(f.id)}" data-gs-plan="${esc(p.id)}"><label class="gs-marca"><input type="checkbox" name="activa" ${v.activa?'checked':''}>Plan ${esc(p.nombre)}</label><label>Usos al mes por consulta<input type="number" name="limite" min="0" max="100000" step="1" required value="${v.limite}"></label><button type="submit" class="gs-boton">Guardar</button></form>`;}).join('')}</div></section>`).join('')+'<p class="gs-vacio">El plan de cada consulta se cambia en Profesionales, al abrir su ficha.</p>';
}
function pintarCorreos(){
 const c=correos||{activo:true,correos:[]};
 caja().innerHTML=`<div class="gs-panel gs-correo-estado">
  <div>${c.activo?`<p><b>${icon('circle-check',{size:16})}Envío activo</b> desde hola@nutraining.cl. NuTraining avisa al alumno cuando le escribes o actualizas su plan, sin incluir el contenido.</p>`
   :`<p class="gs-mal"><b>${icon('triangle-alert',{size:16})}El envío de correos está apagado.</b> Falta la clave de Resend en el servidor (RESEND_API_KEY).</p>`}</div>
  <button type="button" class="gs-boton" data-gs-prueba ${c.activo?'':'disabled'}>${icon('send',{size:16})}<span>Enviarme un correo de prueba</span></button></div>
 ${c.correos.length?`<table class="gs-tabla"><caption class="sr-only">Correos enviados</caption><thead><tr><th scope="col">Fecha</th><th scope="col">Para</th><th scope="col">Tipo</th><th scope="col">Consulta</th><th scope="col">Resultado</th></tr></thead><tbody>
  ${c.correos.map(x=>`<tr><td>${esc(fechaHora(x.fecha))}</td><td>${esc(x.para)}</td><td>${esc(TIPOS[x.tipo]||x.tipo||'Otro')}</td><td>${esc(x.consulta)}</td><td>${x.ok?`<span class="gs-estado es-ok">${icon('circle-check',{size:14})}Enviado</span>`:`<span class="gs-estado es-mal" title="${esc(x.error)}">${icon('circle-alert',{size:14})}${esc(x.error||'Falló')}</span>`}</td></tr>`).join('')}</tbody></table>`
  :'<p class="gs-vacio">Aún no se ha enviado ningún correo desde que se activó este registro.</p>'}`;
}
function pintarErrores(){
 const lista=errores||[];
 caja().innerHTML=lista.length?`<ul class="gs-errores">${lista.map(e=>`<li class="${e.resuelto?'es-resuelto':''}">
  <div class="gs-error-cab"><span class="gs-estado ${e.resuelto?'es-ok':'es-mal'}">${icon(e.resuelto?'circle-check':'bug',{size:14})}${e.resuelto?'Resuelto':FUENTES[e.fuente]||e.fuente}</span>
   <b>${esc(e.mensaje)}</b>${e.resuelto?'':`<button type="button" class="gs-boton" data-gs-resolver="${esc(e.id)}">${icon('check',{size:16})}<span>Marcar resuelto</span></button>`}</div>
  <p class="gs-error-meta">${e.veces} ${e.veces===1?'vez':'veces'} · última ${esc(hace(e.ultima))} · primera ${esc(fechaHora(e.primera))}${e.ruta?` · en ${esc(e.ruta)}`:''}</p>
  ${e.detalle||e.agente?`<details><summary>Ver detalle técnico</summary><pre>${esc(e.detalle)}${e.agente?`\n\n${esc(e.agente)}`:''}</pre></details>`:''}</li>`).join('')}</ul>`
  :`<div class="gs-panel gs-sin-errores">${icon('circle-check',{size:20})}<p><b>Sin errores registrados.</b> Cuando algo falle en la página de un profesional o de un alumno, aparecerá aquí con cuántas veces pasó y dónde.</p></div>`;
}
function pintarRegistro(){
 if(!acciones){caja().innerHTML=CARGANDO;return;}let dia='';
 caja().innerHTML=acciones.length?`<ol class="gs-panel gs-registro">${acciones.map(a=>{const d=diaDe(a.fecha),h=d===dia?'':`<li class="gs-registro-dia">${esc(d)}</li>`;dia=d;return h+`<li><time>${new Date(a.fecha).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'})}</time><span><b>${esc(ACCIONES[a.accion]||a.accion)} ${esc(a.a)}</b><small>${esc([a.detalle,a.quien].filter(Boolean).join(' · '))}</small></span></li>`;}).join('')}</ol>`:'<p class="gs-panel gs-vacio">Aquí queda quién hizo cada cambio y cuándo. Todavía no hay ninguno.</p>';
}
const SISTEMA=[['registro','Registro de acciones'],['correos','Correos enviados'],['planes','Funciones por plan'],['errores','Errores']];
function pintarSistema(){
 ({registro:pintarRegistro,correos:()=>correos?pintarCorreos():caja().innerHTML=CARGANDO,planes:pintarPlanes,errores:()=>errores?pintarErrores():caja().innerHTML=CARGANDO})[sistema]();
 caja().insertAdjacentHTML('afterbegin',`<div class="gs-filtros" role="group" aria-label="Apartado de Sistema">${SISTEMA.map(([id,t])=>`<button type="button" class="nt-hub-chip" aria-pressed="${id===sistema}" data-gs-sistema="${id}">${t}${id==='errores'&&resumen?.errores?`<span>${resumen.errores}</span>`:''}</button>`).join('')}</div>`);
}

// ---------- Ficha de un profesional ----------
function pintarFicha(){
 const e=entrenadores.find(x=>x.id===abierto);if(!e)return ficha.close();const d=detalle,a=e.acceso,arriba=ficha.scrollTop;
 const bot=(acc,ic,t,c='')=>`<button type="button" class="gs-boton ${c}" data-gs-pro-acc="${acc}">${icon(ic,{size:18})}<span>${t}</span></button>`;
 const dato=(t,v)=>`<div><dt>${t}</dt><dd>${v}</dd></div>`;
 const al=d?.alumnos||[],fuera=e.estado==='eliminada',borrable=fuera&&(!e.fichas||Date.parse(e.eliminada)<Date.now()-30*DIA);
 const con=al.filter(x=>x.cuenta&&x.ficha);
 const demo=e.demo?`<section><h3>Mirar la consulta de ejemplo</h3><p>Los datos son ficticios. No cuentan en las cifras y nadie recibe correos. Al mirarla no se guardan cambios.</p><div class="gs-demo-acciones"><button type="button" class="gs-boton es-fuerte" data-gs-ver="">${icon('eye',{size:18})}<span>Ver como profesional</span></button>${con.length?`<label>Alumno<select data-gs-alumno>${con.map(x=>`<option value="${esc(x.ficha)}">${esc(x.nombre)}</option>`).join('')}</select></label><button type="button" class="gs-boton" data-gs-ver="alumno">${icon('smartphone',{size:18})}<span>Ver como alumno</span></button>`:''}</div>
  <p>Para entrar y probar con cambios, crea una clave. Se muestra una sola vez.</p><div class="gs-demo-acciones"><button type="button" class="gs-boton" data-gs-clave="">${icon('key-round',{size:18})}<span>Clave del profesional</span></button>${con.length?`<button type="button" class="gs-boton" data-gs-clave="alumno">${icon('key-round',{size:18})}<span>Clave del alumno elegido</span></button>`:''}</div><p class="gs-demo-clave" role="status"></p></section>`:'';
 ficha.innerHTML=`<div class="gs-ficha-cab">${avatar({nombre:e.nombre,foto:e.foto},e.email,64)}<div><h2 id="gs-ficha-titulo">${esc(quien(e))}</h2><p>${esc(e.consulta)}</p><p>${chapa(e)} ${esc(vence(e))}</p></div><button type="button" class="gs-boton es-icono" data-gs-cerrar aria-label="Cerrar">${icon('x',{size:20})}</button></div>
 <p class="gs-aviso" role="status" aria-live="polite"></p>
 <dl class="gs-datos">${dato('Correo',esc(e.email))}${dato('Última visita',esc(visitaDe(e)))}${dato('Cuenta creada',esc(corta(e.creada)))}${dato('Alumnos activos',`${e.activos} de ${e.alumnos}`)}${dato('Fichas de alumnos',e.fichas)}${e.especialidad?dato('Especialidad',esc(e.especialidad)):''}</dl>${demo}
 ${e.demo||e.admin?'':fuera?`<section><h3>Cuenta eliminada</h3><p>${borrable?'Ya se puede borrar para siempre.':`Se puede recuperar completa. Desde el ${corta(Date.parse(e.eliminada)+30*DIA)} se puede borrar para siempre.`}</p><div class="gs-acciones">${bot('restaurar','rotate-ccw','Recuperar la cuenta','es-fuerte')}${borrable?bot('borrar','trash-2','Borrar para siempre','es-peligro'):''}</div></section>`:`
 <section><h3>Acceso</h3><p>${e.estado==='suspendida'?'Suspendida: no puede entrar a su consulta. Lo que le quedaba de acceso se conserva hasta su fecha.':a.pedido&&e.estado!=='activa'?`Pidió el plan ${planNT(a.plan)?.nombre.toLowerCase()||''} ${esc(hace(a.pedido))}.`:e.cobroAutomatico?'Paga con cobro automático de Mercado Pago.':a.estado==='cortesia'?'Usa NuTraining sin fecha de término.':'Los días que agregues se suman a los que le quedan.'}</p>
  <div class="gs-acciones">${a.estado==='cortesia'?'':[7,14,30].map(n=>`<button type="button" class="gs-boton" data-gs-rapido="${n}" data-id="${esc(e.id)}"><span>+${n} días</span></button>`).join('')}<button type="button" class="gs-boton es-fuerte" data-gs-pago="${esc(e.id)}">${icon('credit-card',{size:18})}<span>Registrar pago</span></button>${bot('acceso','sliders-horizontal','Otro cambio')}</div></section>
 <section><h3>Contacto</h3><div class="gs-acciones">${bot('mensaje','message-circle','Mensaje')}${bot('correo','mail','Correo')}${bot('enlace','key-round','Enlace para entrar')}</div><label class="gs-marca"><input type="checkbox" data-gs-novedades ${e.novedades?'checked':''}>Recibe anuncios por correo</label></section>`}
 ${fuera?'':`<section><h3>Alumnos ${d?`<span>${al.length}</span>`:''}${e.demo?'':`<button type="button" class="gs-boton" data-gs-alumno-acc="nuevo" data-org="${esc(e.id)}">${icon('user-plus',{size:18})}<span>Agregar</span></button>`}</h3>${!d?CARGANDO:al.length?`<ul class="gs-lista">${al.map(x=>filaAlumno({...x,demo:e.demo})).join('')}</ul>`:'<p>Aún no tiene alumnos con acceso.</p>'}</section>`}
 ${d&&d.equipo.length>1?`<section><h3>Equipo</h3><ul class="gs-mini">${d.equipo.map(m=>`<li><b>${esc(m.nombre||m.email)}</b><span>${esc({owner:'Dueño de la cuenta',coach:'Entrenador',nutritionist:'Nutricionista',assistant:'Asistente'}[m.rol]||m.rol)} · ${esc(hace(m.ultimaVisita))}</span></li>`).join('')}</ul></section>`:''}
 ${planes&&!fuera&&!e.demo?`<section><h3>Funciones</h3><label class="gs-plan">Nivel de funciones<select data-gs-plan-de="${esc(e.id)}">${planes.planes.map(p=>`<option value="${esc(p.id)}" ${p.id===(e.plan||'gratis')?'selected':''}>${esc(p.nombre)}</option>`).join('')}</select></label></section>`:''}
 ${d?.acciones.length||d?.correos.length?`<section><h3>Historial</h3><ul class="gs-mini">${[...d.acciones.map(x=>[x.fecha,`${ACCIONES[x.accion]||x.accion} ${x.a}`,x.detalle]),...d.correos.map(x=>[x.fecha,(x.ok?'Correo: ':'Correo no enviado: ')+(TIPOS[x.tipo]||x.tipo),x.para])].sort((x,y)=>y[0].localeCompare(x[0])).slice(0,12).map(([t,b,c])=>`<li><b>${esc(b)}</b><span>${esc([c,fechaHora(t)].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul></section>`:''}
 ${e.demo||e.admin||fuera?'':`<section class="gs-final"><h3>Cuenta</h3><div class="gs-acciones">${e.estado==='suspendida'?bot('reactivar','rotate-ccw','Reactivar','es-fuerte'):bot('suspender','circle-pause','Suspender')}${bot('eliminar','trash-2','Eliminar cuenta','es-peligro')}</div></section>`}`;
 ficha.scrollTop=arriba;
}
async function abrirFicha(id){abierto=id;detalle=null;if(!ficha.isConnected)document.body.append(ficha,consulta);pintarFicha();if(!ficha.open){ficha.showModal();ficha.scrollTop=0;}await traerDetalle();}
async function traerDetalle(){const id=abierto;try{const d=await pedir('/api/admin/entrenadores/'+id);if(abierto===id&&ficha.open){detalle=d;pintarFicha();}}catch(e){aviso(e.message,true);}}

// ---------- Preguntas: un solo diálogo para confirmar o pedir datos. Muestra el error sin perder lo escrito. ----------
function pregunta({titulo,texto='',campos='',boton,peligro=false,alAbrir,hacer}){
 if(!consulta.isConnected)document.body.append(ficha,consulta);
 consulta.innerHTML=`<form novalidate><h2 id="gs-pregunta-titulo">${titulo}</h2>${texto?`<p>${texto}</p>`:''}${campos}<p class="gs-error" role="alert"></p><div class="gs-pie"><button type="button" class="gs-boton" data-gs-no>Cancelar</button><button type="submit" class="gs-boton ${peligro?'es-peligro':'es-fuerte'}">${boton}</button></div></form>`;
 const form=consulta.querySelector('form'),mal=consulta.querySelector('.gs-error'),b=form.querySelector('[type=submit]');
 consulta.showModal();alAbrir?.(form);(form.querySelector('input:not([type=radio]):not([type=checkbox]),textarea,select')||form.querySelector(peligro?'[data-gs-no]':'[type=submit]')).focus();
 form.querySelector('[data-gs-no]').onclick=()=>consulta.close();
 form.onsubmit=async ev=>{ev.preventDefault();if(b.disabled)return;mal.textContent='';b.disabled=true;b.classList.add('es-ocupado');
  try{const hecho=await hacer(form);consulta.close();await cargar();if(ficha.open)await traerDetalle();aviso(hecho||'Listo.');}catch(e){mal.textContent=e.message;b.disabled=false;b.classList.remove('es-ocupado');}};
}
const campo=(n,t,extra='')=>`<label>${t}<input name="${n}" ${extra}></label>`,TOPE='required maxlength="100" autocomplete="off"';
const ACCESOS=(libre='')=>`<fieldset class="gs-opciones"><legend>Acceso</legend><label><input type="radio" name="acceso" value="prueba" checked><span>Días de prueba <input type="number" name="dias" min="1" max="365" value="7" aria-label="Días de prueba"></span></label><label><input type="radio" name="acceso" value="meses"><span>Meses pagados <input type="number" name="meses" min="1" max="36" value="1" aria-label="Meses pagados"></span></label><label><input type="radio" name="acceso" value="cortesia"><span>Sin vencimiento</span></label>${libre}</fieldset>`;
const leerAcceso=x=>({acceso:x.acceso.value,...(x.dias?{dias:Number(x.dias.value)}:{}),...(x.meses?{meses:Number(x.meses.value)}:{})});
const alEscribirNumero=x=>x.addEventListener('focusin',e=>{if(e.target.type==='number'){const r=e.target.closest('label').querySelector('[type=radio]');if(r)r.checked=true;}});
const correoEnviado=(r,t)=>r.enviado?` Le enviamos ${t} por correo.`:' No se pudo enviar el correo: reintenta desde su ficha.';
function nuevoProfesional(){pregunta({titulo:'Agregar profesional',texto:'Creamos su cuenta y le enviamos un enlace para entrar y elegir su contraseña.',campos:campo('nombre','Nombre y apellido',TOPE)+campo('email','Correo','type="email" required maxlength="254" autocomplete="off"')+campo('consulta','Nombre de su consulta (opcional)','maxlength="80" autocomplete="off"')+ACCESOS(),boton:'Crear cuenta',alAbrir:alEscribirNumero,
 hacer:async x=>{const r=await enviar('profesionales',{nombre:x.nombre.value,email:x.email.value,consulta:x.consulta.value,acceso:leerAcceso(x)});return `Creamos la cuenta de ${x.nombre.value.trim()}.`+correoEnviado(r,'su enlace');}});}
function nuevoAlumno(org='',previo={}){const l=reales();if(!l.length)return aviso('Primero agrega un profesional.',true);
 pregunta({titulo:'Agregar alumno',texto:'Su ficha queda en blanco en la consulta del profesional, que recibe un aviso.',campos:`<label>Profesional<select name="org">${l.map(e=>`<option value="${esc(e.id)}" ${e.id===org?'selected':''}>${esc(quien(e))}</option>`).join('')}</select></label>`+campo('nombre','Nombre y apellido',TOPE+` value="${esc(previo.nombre||'')}"`)+campo('email','Correo',`type="email" required maxlength="254" autocomplete="off" value="${esc(previo.email||'')}"`)+'<label class="gs-marca"><input type="checkbox" name="invitar" checked>Enviarle la invitación por correo</label>',boton:'Agregar alumno',
 hacer:async x=>{const r=await enviar(`entrenadores/${x.org.value}/alumnos`,{nombre:x.nombre.value,email:x.email.value,invitar:x.invitar.checked});return `Agregamos a ${x.nombre.value.trim()}.`+(x.invitar.checked?correoEnviado(r,'la invitación'):'');}});}
function registrarPago(e){pregunta({titulo:`Registrar pago de ${esc(quien(e))}`,texto:'El tiempo pagado se suma al que le queda. Esto no cobra: anota un pago que ya recibiste.',campos:`<fieldset class="gs-opciones"><legend>Plan</legend>${PLANES_NT.map(p=>`<label><input type="radio" name="plan" value="${p.id}" ${p.id===(e.acceso.plan||'mensual')?'checked':''}><span>${p.nombre}, ${pesosNT(p.total)}<small>Suma ${cuantos(p.meses,'mes','meses')}</small></span></label>`).join('')}</fieldset>`,boton:'Registrar pago',
 hacer:async x=>{await enviar(`entrenadores/${e.id}/acceso`,{acceso:'plan',plan:x.plan.value});return 'Pago registrado. Le avisamos que su plan está activo.';}});}
const conCorreo=(e,titulo,varios)=>{const p=opciones.plantillas,g=opciones.segmentos;pregunta({titulo,texto:varios?'Cada persona lo recibe en Mensajes, en su conversación con Soporte.':'',campos:`${varios?`<label>Para<select name="segmento">${g.map(s=>`<option value="${s.id}" ${s.n?'':'disabled'}>${s.nombre} (${s.n})</option>`).join('')}</select></label>`:''}<label>Partir de<select name="plantilla">${p.map(x=>`<option value="${x.id}">${x.nombre}</option>`).join('')}</select></label>${varios?`<label class="gs-marca"><input type="checkbox" name="correo" ${opciones.correo?'':'disabled'}>Enviarlo también por correo</label>`:''}<div data-asunto ${varios?'hidden':''}>${campo('asunto','Asunto','maxlength="140" autocomplete="off"')}</div><label>Mensaje<textarea name="texto" rows="6" maxlength="2000"></textarea></label><p class="gs-nota">Escribe {nombre} o {fecha} y se completa con los datos de cada cuenta.</p>`,boton:varios?'Enviar a todos':'Enviar correo',
 alAbrir:x=>{x.plantilla.onchange=()=>{const t=p.find(y=>y.id===x.plantilla.value);x.asunto.value=t.asunto;x.texto.value=t.texto;};if(varios)x.correo.onchange=()=>{x.querySelector('[data-asunto]').hidden=!x.correo.checked;};},
 hacer:async x=>{if(!varios){const r=await enviar(`entrenadores/${e.id}/correo`,{asunto:x.asunto.value,texto:x.texto.value});return `Correo enviado a ${r.enviado}.`;}
  const r=await enviar('mensajes/anuncio',{segmento:x.segmento.value,texto:x.texto.value,asunto:x.asunto.value,correo:x.correo.checked});return `Anuncio enviado a ${cuantos(r.mensajes,'profesional','profesionales')}.`+(x.correo.checked?` ${cuantos(r.enviados,'correo enviado','correos enviados')}${r.fallidos?`, ${r.fallidos} con error`:''}.`:'');}});};
const accionPro={
 mensaje:async e=>{ficha.close();vista='mensajes';charla=e.id;pintar();await cargar();await abrirCharla(e.id);},
 correo:e=>conCorreo(e,`Correo para ${esc(quien(e))}`,false),
 enlace:e=>pregunta({titulo:'Enviar enlace para entrar',texto:`Le llega a ${esc(e.email)}. Sirve una vez y, al entrar, tendrá que crear una contraseña nueva.`,boton:'Enviar enlace',hacer:async()=>{await enviar(`entrenadores/${e.id}/enlace`);return `Enlace enviado a ${e.email}.`;}}),
 acceso:e=>pregunta({titulo:`Acceso de ${esc(quien(e))}`,texto:'Los días y meses se suman a los que le quedan.',campos:ACCESOS('<label><input type="radio" name="acceso" value="quitar"><span>Quitar el acceso ahora<small>Sus datos se conservan y sus alumnos siguen viendo su plan</small></span></label>'),boton:'Cambiar acceso',alAbrir:alEscribirNumero,hacer:async x=>{await enviar(`entrenadores/${e.id}/acceso`,leerAcceso(x));return 'Acceso actualizado. Le avisamos.';}}),
 suspender:e=>pregunta({titulo:`¿Suspender a ${esc(quien(e))}?`,texto:'No podrá entrar a su consulta hasta que la reactives. Sus datos se conservan y sus alumnos siguen viendo su plan.',campos:campo('motivo','Motivo (se lo enviamos)','maxlength="200" autocomplete="off"'),boton:'Suspender',peligro:true,hacer:async x=>{await enviar(`entrenadores/${e.id}/suspender`,{motivo:x.motivo.value});return 'Cuenta suspendida. Le avisamos.';}}),
 reactivar:async e=>{await enviar(`entrenadores/${e.id}/reactivar`);return 'Cuenta reactivada. Le avisamos.';},
 restaurar:async e=>{await enviar(`entrenadores/${e.id}/restaurar`);return 'Cuenta recuperada con todos sus datos.';},
 eliminar:e=>pregunta({titulo:`¿Eliminar la cuenta de ${esc(quien(e))}?`,texto:`Deja de tener acceso ahora. Durante 30 días puedes recuperarla completa y la persona puede descargar su respaldo. Tiene ${cuantos(e.fichas,'ficha','fichas')} y ${cuantos(e.activos,'alumno activo','alumnos activos')}.`,campos:campo('nombre',`Para confirmar, escribe «${esc(e.consulta)}»`,'required autocomplete="off"'),boton:'Eliminar cuenta',peligro:true,hacer:async x=>{await enviar(`entrenadores/${e.id}/eliminar`,{nombre:x.nombre.value});return 'Cuenta eliminada. Queda en Eliminadas por si necesitas recuperarla.';}}),
 borrar:e=>pregunta({titulo:'¿Borrar para siempre?',texto:`Se borran la cuenta de ${esc(quien(e))}, ${cuantos(e.fichas,'ficha','fichas')} y todo lo que registraron sus alumnos. Esto no se puede deshacer.`,campos:campo('nombre',`Para confirmar, escribe «${esc(e.consulta)}»`,'required autocomplete="off"'),boton:'Borrar para siempre',peligro:true,hacer:async x=>{await enviar(`entrenadores/${e.id}/borrar`,{nombre:x.nombre.value});ficha.close();return 'La cuenta se borró para siempre.';}})
};
const alumnoPor=id=>[...(detalle?.alumnos||[]),...(alumnos?.alumnos||[]),...(alumnos?.quitados||[]),...(alumnos?.sueltos||[])].find(a=>a.id===id);
const accionAlumno={
 nuevo:(a,b)=>nuevoAlumno(b.dataset.org||f.alumnos.org),
 asignar:a=>nuevoAlumno(a.pide||'',a),
 invitar:async a=>{await enviar(`alumnos/${a.id}/invitar`);return `Invitación enviada a ${a.email}.`;},
 restaurar:async a=>{await enviar(`alumnos/quitados/${a.id}/restaurar`);return `${a.nombre} recuperó su acceso.`;},
 mover:a=>{const actual=a.org||abierto,l=reales().filter(e=>e.id!==actual);if(!l.length)return aviso('No hay otro profesional a quien asignarlo.',true);pregunta({titulo:`Cambiar de profesional a ${esc(a.nombre)}`,texto:'Conserva su cuenta. Su historial se queda con el profesional anterior y en la nueva consulta parte una ficha en blanco. Les avisamos a los tres.',campos:`<label>Nuevo profesional<select name="destino">${l.map(e=>`<option value="${esc(e.id)}">${esc(quien(e))}</option>`).join('')}</select></label>`,boton:'Cambiar',hacer:async x=>{await enviar(`alumnos/${a.id}/mover`,{destino:x.destino.value});return `${a.nombre} ahora está con ${x.destino.selectedOptions[0].textContent}.`;}});},
 quitar:a=>pregunta({titulo:`¿Quitar el acceso a ${esc(a.nombre)}?`,texto:'Deja de ver su plan. La ficha sigue con su profesional y puedes devolverle el acceso por 30 días.',boton:'Quitar acceso',peligro:true,hacer:async()=>{await enviar(`alumnos/${a.id}`,{},'DELETE');return `${a.nombre} quedó sin acceso.`;}}),
 borrar:a=>pregunta({titulo:'¿Borrar esta cuenta?',texto:`Se borra para siempre la cuenta de ${esc(a.email)}. No está con ningún profesional.`,boton:'Borrar cuenta',peligro:true,hacer:async()=>{await enviar(`cuentas/${a.id}`,{},'DELETE');return 'Cuenta borrada.';}})
};

// ---------- General ----------
function insignias(){const r=resumen;if(!r)return;for(const [k,v] of Object.entries({mensajes:r.sinLeer,profesionales:r.porRevisar+r.pedidos.length,'verificaciones-n':r.porRevisar,'suscripciones-n':r.pedidos.length,sistema:r.errores})){const n=$(`[data-n="${k}"]`);if(!n)continue;n.hidden=!v;n.textContent=v||'';}document.dispatchEvent(new Event('nm-marcar'));}
const PINTAR={resumen:pintarResumen,profesionales:pintarProfesionales,alumnos:pintarAlumnos,suscripciones:pintarSuscripciones,mensajes:pintarMensajes,verificaciones:pintarVerificaciones,sistema:pintarSistema};
function pintar(){const m=madre(vista),d=$('.gs-dentro'),p=PRINCIPAL[m],ph=p?`<button type="button" class="gs-boton es-fuerte" ${p[0]}>${icon(p[1],{size:18})}<span>${p[2]}</span></button>`:'',pc=$('.gs-principal');if(pc.dataset.de!==m){pc.dataset.de=m;pc.innerHTML=ph;}
 d.hidden=m!=='profesionales';for(const b of d.children)b.setAttribute('aria-pressed',String(b.dataset.gsIr===vista));
 for(const b of hub.querySelectorAll('[data-gs-vista]')){const si=b.dataset.gsVista===m;b.setAttribute('aria-selected',String(si));b.tabIndex=si?0:-1;}caja().setAttribute('aria-labelledby','gs-tab-'+m);insignias();document.dispatchEvent(new Event('nm-marcar'));PINTAR[vista]();}
function ir(v,filtro=''){vista=v;if(v==='profesionales')f.profesionales.estado=filtro||'todos';if(v==='sistema'&&filtro)sistema=filtro;aviso('');pintar();const c=caja();c.classList.remove('gs-entra');void c.offsetWidth;c.classList.add('gs-entra');const b=$('#gs-tab-'+madre(v)),t=b.parentElement;t.scrollTo({left:b.offsetLeft-(t.clientWidth-b.offsetWidth)/2,behavior:'smooth'});return cargar();}
// Cada dato se pinta apenas llega. Si algo falla, se ve lo demás y se ofrece reintentar: nunca queda la pantalla cargando.
async function cargar(){
 const v=vista,s=sistema,extra={alumnos:['alumnos',d=>{alumnos=d;}],mensajes:['mensajes',d=>{conversaciones=d.conversaciones;}],verificaciones:['directorio',d=>{profesionales=d.profesionales;}],registro:['acciones',d=>{acciones=d.acciones;}],correos:['correos',d=>{correos=d;}],errores:['errores',d=>{errores=d.errores;}]}[v==='sistema'?s:v];
 const listas=()=>resumen&&entrenadores,mostrar=()=>{if(vista!==v||sistema!==s||!listas())return;if(v==='mensajes'&&$('#gs-texto')?.value)borradores.set(charla,$('#gs-texto').value);pintar();if(ficha.open)pintarFicha();};
 const una=(ruta,poner)=>pedir('/api/admin/'+ruta).then(poner);
 const base=Promise.all([una('resumen',d=>{resumen=d;}),una('entrenadores',d=>{entrenadores=d.entrenadores;})]);
 const r=await Promise.allSettled([base.then(()=>{if(!extra)mostrar();}),extra&&una(...extra),una('opciones',d=>{opciones=d;}),planes||una('planes',d=>{planes=d;})]);
 const fallo=r.find(x=>x.status==='rejected');mostrar();if(!fallo||vista!==v||sistema!==s)return !fallo;
 const falta=caja().querySelector('.gs-esqueleto');if(falta)falta.outerHTML=`<div class="gs-panel gs-bloque gs-fallo" role="alert"><h2>No pudimos cargar estos datos</h2><p>Revisa tu conexión y vuelve a intentar.</p><button type="button" class="gs-boton es-fuerte" data-gs-recargar>${icon('refresh-cw',{size:18})}<span>Reintentar</span></button></div>`;
 else aviso('Algunos datos no se actualizaron. Vuelve a intentar en un momento.',true);
 return false;
}
// Acciones directas (sin pregunta): bloquean su botón mientras trabajan.
async function directo(b,fn){b.disabled=true;b.classList.add('es-ocupado');try{const t=await fn();if(t){await cargar();if(ficha.open)await traerDetalle();aviso(t);}}catch(e){aviso(e.message,true);}finally{b.disabled=false;b.classList.remove('es-ocupado');}}
async function clic(e){
 for(const m of hub.querySelectorAll('.pc-mas[open]'))if(!m.contains(e.target)||e.target.closest('.pc-menu button'))m.open=false;
 const t=e.target.closest('button');if(!t||t.disabled)return;const d=t.dataset;
 if(d.gsVista)return ir(d.gsVista);if(d.gsIr)return ir(d.gsIr,d.gsFiltro);
 if('gsRecargar' in d)return directo(t,async()=>{if(await cargar())aviso('Datos actualizados.');});if('gsNuevo' in d)return nuevoProfesional();if('gsCerrar' in d)return ficha.close();
 if(d.gsChip){const [q,v]=d.gsChip.split(':');f[q].estado=v;PINTAR[q]();hub.querySelector(`[data-gs-chip="${d.gsChip}"]`)?.focus();return;}
 if(d.gsSistema){sistema=d.gsSistema;pintar();hub.querySelector(`[data-gs-sistema="${sistema}"]`)?.focus();return cargar();}
 if(d.gsFicha)return abrirFicha(d.gsFicha);
 if(d.gsCharla!==undefined)return abrirCharla(d.gsCharla);if('gsAnuncio' in d)return opciones&&conCorreo(null,'Escribir a varios',true);
 if(d.gsRapido)return directo(t,async()=>{await enviar(`entrenadores/${d.id}/acceso`,{acceso:'prueba',dias:Number(d.gsRapido)});return `Sumamos ${d.gsRapido} días a ${quien(entrenadores.find(x=>x.id===d.id))}. Le avisamos.`;});
 if(d.gsPago)return registrarPago(entrenadores.find(x=>x.id===d.gsPago));
 if(d.gsProAcc){const x=entrenadores.find(y=>y.id===abierto),fn=accionPro[d.gsProAcc];return ['reactivar','restaurar'].includes(d.gsProAcc)?directo(t,()=>fn(x)):fn(x);}
 if(d.gsAlumnoAcc){const a=d.id?alumnoPor(d.id):null,fn=accionAlumno[d.gsAlumnoAcc];return ['invitar','restaurar'].includes(d.gsAlumnoAcc)?directo(t,()=>fn(a)):fn(a,t);}
 if(d.gsDoc)return directo(t,async()=>{await verDocumento('/api/admin/directorio/documentos/'+d.gsDoc);});
 const elegido=()=>ficha.querySelector('[data-gs-alumno]')?.value||'';
 if(d.gsVer!==undefined){window.open(location.pathname+'?ver='+abierto+(d.gsVer?'/'+elegido():''),'_blank','noopener');return;}
 if(d.gsClave!==undefined){t.disabled=true;const c=ficha.querySelector('.gs-demo-clave');try{const r=await enviar(`demo/${abierto}/clave`,{paciente:d.gsClave?elegido():''});c.innerHTML=`Entra en una ventana privada con <b>${esc(r.email)}</b> y la clave <code>${esc(r.clave)}</code>. Al entrar te pedirá crear la tuya.`;}catch(err){c.textContent=err.message;}t.disabled=false;return;}
 if('gsPrueba' in d)return directo(t,async()=>{const r=await enviar('correos/prueba');return `Correo de prueba enviado a ${r.enviado}. Revisa también la carpeta de spam.`;});
 if(d.gsResolver)return directo(t,async()=>{await enviar(`errores/${d.gsResolver}/resuelto`);return 'Marcado como resuelto. Si vuelve a pasar, se reabre solo.';});
}
async function cambio(e){const t=e.target,d=t.dataset;
 if(d?.gsEstado){f[d.gsEstado].estado=t.value;PINTAR[d.gsEstado]();hub.querySelector(`[data-gs-estado="${d.gsEstado}"]`)?.focus();}
 else if(d?.gsOrden!==undefined){f.profesionales.orden=t.value;pintarProfesionales();}
 else if(d?.gsOrg!==undefined){f.alumnos.org=t.value;pintarAlumnos();}
 else if(d?.gsNovedades!==undefined)await directo(t,async()=>{await enviar(`entrenadores/${abierto}/novedades`,{recibe:t.checked});return t.checked?'Vuelve a recibir anuncios por correo.':'Ya no recibe anuncios por correo.';});
 else if(d?.gsPlanDe)await directo(t,async()=>{await enviar(`entrenadores/${d.gsPlanDe}/plan`,{plan:t.value},'PUT');return 'Nivel de funciones actualizado.';});
}
for(const x of [hub,ficha]){x.addEventListener('click',clic);x.addEventListener('change',cambio);}
ficha.addEventListener('click',e=>{if(e.target===ficha)ficha.close();});ficha.addEventListener('close',()=>{abierto=null;detalle=null;});
consulta.addEventListener('click',e=>{if(e.target===consulta&&!consulta.querySelector('input,textarea'))consulta.close();});
hub.addEventListener('submit',async e=>{const x=e.target.closest('form');if(!x)return;e.preventDefault();const b=e.submitter||x.querySelector('button');
 if('gsEscribir' in x.dataset)return escribir();
 if(x.dataset.gsRevision)return directo(b,async()=>{const p=profesionales.find(y=>y.id===x.dataset.gsRevision);await enviar('directorio/'+p.id,{accion:b.value,motivo:x.motivo.value,documentos:p.documentos.map(d=>d.id)});return b.value==='aprobar'?`Aprobaste a ${p.nombre}. Le avisamos por correo.`:`Le enviamos el motivo a ${p.nombre}.`;});
 if(x.dataset.gsFuncion)return directo(b,async()=>{await enviar('planes',{plan:x.dataset.gsPlan,funcion:x.dataset.gsFuncion,activa:x.activa.checked,limite:Number(x.limite.value)},'PUT');planes=null;return 'Cambios guardados.';});});
const buscarEn=conPausa(q=>{const a=$('[data-gs-buscar]'),pos=a?.selectionStart,foco=document.activeElement===a;if(vista!==q)return;PINTAR[q]();if(foco){const i=$('[data-gs-buscar]');i.focus();i.setSelectionRange(pos,pos);}});
hub.addEventListener('input',e=>{const t=e.target,q=t.dataset?.gsBuscar;if(q){f[q].q=t.value;if(q==='mensajes'){caja().querySelector('.nt-chat-personas').innerHTML=listaCharlas();return;}buscarEn(q);}
 else if(t.id==='gs-texto'){borradores.set(charla,t.value);t.style.height='auto';t.style.height=Math.min(t.scrollHeight,160)+'px';}});
hub.addEventListener('toggle',e=>{const o=e.target.dataset?.org;if(o){if(e.target.open){abiertos.add(o);llenarGrupo(e.target);}else abiertos.delete(o);}},true);
hub.addEventListener('keydown',e=>{if(e.target.id==='gs-texto'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();escribir();}});
$('.gs-secciones').addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const t=[...hub.querySelectorAll('[data-gs-vista]')],i=t.indexOf(document.activeElement);if(i<0)return;const n=t[(i+(e.key==='ArrowRight'?1:t.length-1))%t.length];n.focus();n.click();});

// ---------- sección del menú (al final, separada del trabajo diario) ----------
let boton=null;
function montar(){
 if(hub.isConnected)return;
 document.querySelector('main').append(hub);
 const nav=document.querySelector('.office-rail nav');
 boton=document.createElement('button');boton.type='button';boton.dataset.ntHub='admin';boton.className='nt-nav-admin';boton.innerHTML=`${icon('shield',{size:20})}Administración`;
 nav?.append(boton);
 boton.addEventListener('click',()=>abrirAdmin());
 nav?.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b!==boton)cerrar();},true);
 for(const s of ['#nt-mensajes-abrir'])document.querySelector(s)?.addEventListener('click',cerrar,true);
 if(nav)new MutationObserver(()=>{if(hub.hidden)return;nav.querySelectorAll('button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
}
function cerrar(){if(hub.hidden)return;hub.hidden=true;if(document.documentElement.dataset.ntHub==='admin')delete document.documentElement.dataset.ntHub;boton?.classList.remove('active');boton?.removeAttribute('aria-current');document.querySelectorAll('.office-rail nav button[data-nt-antes]').forEach(b=>{b.classList.add('active');delete b.dataset.ntAntes;});}
export async function abrirAdmin(){
 montar();
 if(hub.hidden){
  document.querySelectorAll('.office-rail nav button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});
  boton.classList.add('active');boton.setAttribute('aria-current','page');document.documentElement.dataset.ntHub='admin';hub.hidden=false;window.scrollTo({top:0});
 }
 pintar();
 await cargar();
}
montar();
