// Informes y exámenes de un paciente: elegir, ver, descargar y enviar los PDF; órdenes y resultados; diseño de los informes.
import {icon} from './icons.js';
import {today,shift,monday} from './program-model.js';
import {ajustes} from './consulta-config.js';
import {TIPOS_INFORME,vigencia} from './informes.js';
import {saveFile} from './file-download.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const larga=f=>f?new Date(f+'T12:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'}):'',corta=f=>new Date(f+'T12:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'short'}).replace('.','');
const pedir=async(ruta,method='GET',body)=>{const r=await fetch('/api/informes'+ruta,{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo completar. Intenta de nuevo.');return d;};
const falla=e=>e instanceof TypeError&&/fetch|network|load failed/i.test(e.message)?'No hay conexión. Intenta de nuevo.':e.message;
const aBytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0)),aBase64=async b=>new Promise((ok,mal)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=mal;r.readAsDataURL(new Blob([b]));});
const archivo=(t,n)=>[t,n].filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.pdf';
const nombreTipo=t=>TIPOS_INFORME.find(x=>x[0]===t)?.[1]||'Informe';

/* Barra de días que le quedan al plan. La usa también la vista rápida del paciente. */
export function barraVigencia(desde,control){
 const v=vigencia(desde,control,today());if(v.estado==='sin-plan')return '';
 if(v.estado==='sin-control')return `<div class="in-vigencia"><p><strong>El plan no tiene fecha de término</strong><span>Agenda el próximo control. Lo habitual es a las 6 u 8 semanas.</span></p></div>`;
 const dias=n=>n+(n===1?' día':' días'),t=v.estado==='vencido'?`Venció hace ${dias(-v.quedan)}`:v.quedan===0?'Termina hoy':`${v.quedan===1?'Queda':'Quedan'} ${dias(v.quedan)}`;
 return `<div class="in-vigencia es-${v.estado}"><p><strong>${t}</strong><span>Plan desde el ${esc(corta(desde))} hasta el control del ${esc(corta(control))}</span></p><div class="in-barra" aria-hidden="true"><i style="width:${v.pct}%"></i></div></div>`;
}
function dialogo(titulo,sub,clase=''){
 const d=document.createElement('dialog');d.className='pr-dialogo ap-dialogo in-dialogo '+clase;d.setAttribute('aria-label',titulo);
 d.innerHTML=`<div class="ap-cab"><div><h2>${esc(titulo)}</h2><p>${esc(sub)}</p></div><button type="button" class="nt-button icon" data-in-cerrar aria-label="Cerrar">${icon('x',{size:20})}</button></div><div class="in-cuerpo"><p class="ap-vacio" role="status">Cargando…</p></div>`;
 d.addEventListener('click',e=>{if(e.target.closest('[data-in-cerrar]'))d.close();});d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();return d;
}
/* Visor de un PDF. Lo usan el profesional y el alumno. «pdf»: base64 o bytes. */
export function verPdf(pdf,titulo,nombre=''){
 const b=typeof pdf==='string'?aBytes(pdf):pdf,d=dialogo(titulo,nombre,'in-visor'),c=d.querySelector('.in-cuerpo');let visor;
 c.innerHTML=`<div class="in-hojas"><p class="ap-vacio" role="status">Abriendo el PDF…</p></div><div class="in-acciones"><button type="button" class="nt-button accent" data-in-bajar>${icon('download',{size:18})}Descargar</button></div>`;
 c.querySelector('[data-in-bajar]').addEventListener('click',()=>saveFile(new Blob([b],{type:'application/pdf'}),archivo(titulo,nombre)));
 const host=c.querySelector('.in-hojas');import('./pdf-preview.js').then(m=>{visor=m.mountPdfPreview(host,b.slice());return visor.ready;}).catch(()=>{host.innerHTML='<p class="ap-vacio" role="alert">No se pudo mostrar aquí. Descárgalo para verlo.</p>';});
 d.addEventListener('close',()=>visor?.destroy());
}
async function reducir(f,lado,tope,png){
 if(!/^image\//.test(f.type))throw new Error('Elige una imagen (PNG, JPG o WebP).');const url=URL.createObjectURL(f);
 try{const im=new Image();im.src=url;await im.decode().catch(()=>{throw new Error('No se pudo leer la imagen. Prueba con otra.');});
  for(const k of [1,.75,.5,.35]){const s=Math.min(1,lado*k/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*s));c.height=Math.max(1,Math.round(im.naturalHeight*s));const x=c.getContext('2d');if(!png){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);}x.drawImage(im,0,0,c.width,c.height);const u=png?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.84);if(u.length<tope)return u;}
  throw new Error('La imagen es muy grande. Prueba con otra más simple.');}finally{URL.revokeObjectURL(url);}
}
export async function abrirInformes(id,nombre='',vista='informes'){
 const d=dialogo('Informes y exámenes',nombre),c=d.querySelector('.in-cuerpo');let D,entreno=null,correo=null;const elegidos=new Set(),op={};
 async function cargar(){const [x,t]=await Promise.all([pedir('?paciente='+encodeURIComponent(id)),entreno?null:fetch('/api/anthro/training?paciente='+encodeURIComponent(id)).then(r=>r.json()).catch(()=>({}))]);D={...x,hoy:today()};if(t)entreno={sesiones:(t.data?.sessions||[]).filter(s=>s.patientId===id&&s.status!=='cancelled'),programas:t.data?.programs||[]};
  op.hasta??=D.controles.at(-1)?.date;op.desde??=D.controles.at(-2)?.date;if(!D.ordenes.some(o=>o.id===op.orden))op.orden=D.ordenes[0]?.id;const s=semanas();if(!s.includes(op.semana))op.semana=s.filter(x=>x<=monday(today())).at(-1)||s[0];}
 const semanas=()=>[...new Set(entreno.sesiones.map(s=>monday(s.date)))].sort();
 // Por qué un informe no se puede hacer todavía. Vacío: disponible.
 const falta=t=>({evaluacion:!D.controles.length&&'Registra un control primero.',clinico:!D.controles.length&&'Registra un control primero.',comparativa:D.controles.length<2&&'Necesita dos controles.',pauta:!D.pauta&&'No tiene una pauta activa.',examenes:!D.ordenes.length&&'Crea una orden en Exámenes.',entrenamiento:!entreno.sesiones.length&&'No tiene sesiones planificadas.'}[t]||'');
 async function hacer(t){
  const {crearInforme}=await import('./informes-pdf.js'),{desde,hasta,orden,semana}=op;
  const ss=t==='entrenamiento'?entreno.sesiones.filter(s=>s.date>=semana&&s.date<=shift(semana,6)):[];
  return crearInforme(t,{...D,entrenamiento:{semana,sesiones:ss,programa:[...new Set(ss.map(s=>entreno.programas.find(p=>p.id===s.programId)?.name).filter(Boolean))].join(' / ')}},{desde,hasta,orden,semana});
 }
 const titulo=t=>nombreTipo(t)+(t==='entrenamiento'?' · semana del '+corta(op.semana):'');
 const sel=(k,etq,l)=>`<label>${etq}<select data-in-op="${k}">${l.map(([v,n])=>`<option value="${esc(v)}" ${v===op[k]?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
 const opciones=t=>{if(falta(t))return '';const f=D.controles.map(x=>[x.date,larga(x.date)]);
  return t==='comparativa'?sel('desde','Desde',f)+sel('hasta','Hasta',f):t==='examenes'&&D.ordenes.length>1?sel('orden','Orden',D.ordenes.map(o=>[o.id,larga(o.fecha)+' · '+o.examenes.length+' exámenes'])):t==='entrenamiento'?sel('semana','Semana',semanas().reverse().map(s=>[s,'Del '+corta(s)+' al '+corta(shift(s,6))])):'';};
 const envio=()=>{const con=D.acceso,n=elegidos.size;if(!n)return '<p class="ap-vacio">Marca uno o más informes para descargarlos o enviarlos.</p>';
  correo??={correo:con?.correo||'',mensaje:ajustes.correo.mensaje.replaceAll('{nombre}',nombre.split(/\s+/)[0]||''),invitar:!con?.activo};
  return `<form data-in-form="enviar"><h3>Enviar ${n===1?'1 informe':n+' informes'}</h3>${D.conCorreo?`<label>Correo<input name="correo" type="email" autocomplete="off" required maxlength="254" value="${esc(correo.correo)}"></label><label>Mensaje<textarea name="mensaje" rows="4" maxlength="2000" placeholder="Te dejo tus informes adjuntos.">${esc(correo.mensaje)}</textarea></label>${con?.activo?'<p class="ap-vacio">También quedan en su app, en «Mis informes».</p>':`<label class="pr-marca"><input type="checkbox" name="invitar" ${correo.invitar?'checked':''}>Invitar a la app con un botón para entrar</label>`}`:'<p class="ap-vacio">El envío por correo aún no está activado. Puedes descargarlos o dejarlos en su app.</p>'}<p role="alert"></p><div class="in-acciones">${D.conCorreo?`<button class="nt-button accent">${icon('send',{size:18})}Enviar por correo</button>`:''}<button type="button" class="nt-button subtle" data-in-bajar>${icon('download',{size:18})}Descargar</button><button type="button" class="nt-button subtle" data-in-app>${icon('smartphone',{size:18})}Solo dejar en su app</button></div></form>`;};
 const vacia=t=>`<p class="ap-vacio">${t}</p>`,borrar=(que,x,n)=>`<button type="button" class="nt-button icon" data-in-borrar="${que}/${esc(x)}" aria-label="Borrar ${esc(n)}">${icon('trash-2',{size:18})}</button>`;
 const vistas={
  informes:()=>`${barraVigencia(D.planDesde,D.paciente.proximoControl)}<section><ul class="in-tipos">${TIPOS_INFORME.map(([t,n,q])=>{const f=falta(t);return `<li class="${f?'es-falta':''}"><label class="pr-marca"><input type="checkbox" data-in-tipo="${t}" ${elegidos.has(t)?'checked':''} ${f?'disabled':''}><span><strong>${n}</strong><small>${esc(f||q)}</small></span></label>${f?'':`<button type="button" class="nt-button subtle" data-in-ver="${t}" aria-label="Ver ${esc(n)}">${icon('eye',{size:18})}Ver</button>`}${opciones(t)?`<div class="in-opciones">${opciones(t)}</div>`:''}</li>`;}).join('')}</ul></section><section data-in-envio>${envio()}</section>
   <section><h3>Enviados</h3>${D.enviados.length?`<ul class="ap-lista in-lista">${D.enviados.map(x=>`<li><span>${esc(x.titulo)}<small>${esc(larga(x.fecha))}${x.correo?' · '+esc(x.correo):' · En su app'}</small></span><span class="in-fila"><button type="button" class="nt-button subtle" data-in-abrir="${esc(x.id)}">Abrir</button>${borrar('archivos',x.id,x.titulo)}</span></li>`).join('')}</ul>`:vacia('Aún no envías informes a este alumno.')}</section>`,
  examenes:()=>`<section><h3>Nueva orden</h3><form data-in-form="orden"><fieldset class="in-examenes"><legend>Exámenes</legend>${D.ajustes.examenes.map(x=>`<label class="pr-marca"><input type="checkbox" name="examen" value="${esc(x)}">${esc(x)}</label>`).join('')}</fieldset><label>Otros, separados por coma<input name="otros" maxlength="600" placeholder="Zinc sérico, magnesio"></label><div class="in-dos"><label>Fecha<input name="fecha" type="date" required value="${D.hoy}"></label><label>Motivo<input name="motivo" maxlength="300" placeholder="Control de rutina"></label></div><label>Indicaciones<textarea name="nota" rows="2" maxlength="600" placeholder="Ayuno de 8 a 12 horas."></textarea></label><p role="alert"></p><button class="nt-button accent">Crear orden</button></form></section>
   <section><h3>Órdenes</h3>${D.ordenes.length?`<ul class="ap-lista in-lista">${D.ordenes.map(o=>`<li><span>${esc(larga(o.fecha))}<small>${esc(o.examenes.join(', '))}</small></span><span class="in-fila"><button type="button" class="nt-button subtle" data-in-orden="${esc(o.id)}">Ver PDF</button>${borrar('ordenes',o.id,'la orden del '+larga(o.fecha))}</span></li>`).join('')}</ul>`:vacia('Aún no hay órdenes.')}</section>
   <section><h3>Resultados</h3>${D.resultados.length?`<ul class="ap-lista in-lista">${D.resultados.map(r=>`<li><span>${esc(r.nombre)}<small>${esc(larga(r.fecha))}${r.referencia?' · Referencia: '+esc(r.referencia):''}${r.nota?' · '+esc(r.nota):''}</small></span><span class="in-fila"><strong class="${r.estado==='alterado'?'es-alterado':''}">${esc(r.valor)} ${esc(r.unidad)}${r.estado==='alterado'?'<small>Fuera de rango</small>':r.estado==='normal'?'<small>En rango</small>':''}</strong>${borrar('resultados',r.id,r.nombre)}</span></li>`).join('')}</ul>`:vacia('Aún no hay resultados.')}
    <form data-in-form="resultado"><h3>Agregar un resultado</h3><div class="in-dos"><label>Examen<input name="nombre" list="in-lista-ex" required maxlength="80"></label><label>Fecha<input name="fecha" type="date" required max="${D.hoy}" value="${D.hoy}"></label><label>Resultado<input name="valor" required maxlength="40"></label><label>Unidad<input name="unidad" maxlength="30" placeholder="ng/mL"></label><label>Referencia<input name="referencia" maxlength="60" placeholder="30 a 200"></label><label>Estado<select name="estado"><option value="">Sin indicar</option><option value="normal">En rango</option><option value="alterado">Fuera de rango</option></select></label></div><datalist id="in-lista-ex">${[...new Set([...D.ordenes.flatMap(o=>o.examenes),...D.ajustes.examenes])].map(x=>`<option value="${esc(x)}">`).join('')}</datalist><p role="alert"></p><button class="nt-button accent">Guardar resultado</button></form></section>`,
  diseno:()=>{const a=D.ajustes,img=(k,n,q,v)=>`<div class="in-imagen"><span>${n}<small>${q}</small></span><div class="ap-logo">${v?`<img src="${esc(v)}" alt="">`:''}<label class="nt-button subtle">${icon('upload',{size:18})}${v?'Cambiar':'Subir'}<input type="file" accept="image/*" class="sr-only" data-in-img="${k}" aria-label="${n}"></label>${v?`<button type="button" class="nt-button subtle" data-in-quitar="${k}">Quitar</button>`:''}</div></div>`;
   return `<form data-in-form="diseno"><section><h3>Portada y pie</h3><p class="ap-vacio">El fondo es siempre blanco. El logo y el color salen de tu marca.</p><button type="button" class="in-enlace" data-in-marca>Cambiar mi marca</button><label>Título de la portada<input name="titulo" maxlength="80" value="${esc(a.titulo)}" placeholder="Si lo dejas vacío, el nombre del informe"></label><label>Bajada<input name="bajada" maxlength="200" value="${esc(a.bajada)}"></label><label>Pie de página<input name="pie" maxlength="160" value="${esc(a.pie)}" placeholder="Tu sitio, correo o teléfono"></label></section>
    <section><h3>Firma</h3><div class="in-dos"><label>Nombre<input name="f-nombre" maxlength="80" value="${esc(a.firma.nombre||D.profesional.nombre)}"></label><label>Título<input name="f-titulo" maxlength="80" value="${esc(a.firma.titulo||D.profesional.especialidad)}"></label><label>Registro profesional<input name="f-registro" maxlength="60" value="${esc(a.firma.registro)}"></label></div>${img('firma','Firma','Una foto de tu firma sobre papel blanco.',a.firma.imagen)}</section>
    <section><h3>Imágenes</h3>${img('portada','Portada','Aparece en la evaluación y en la pauta.',a.imagenes.portada)}${img('ejemplo','Ejemplo de comidas','Va sobre la primera tabla de la pauta.',a.imagenes.ejemplo)}${img('pie','Pie de página','Pequeña, junto al texto del pie.',a.imagenes.pie)}</section>
    <section><h3>Lista de exámenes</h3><label>Un examen por línea<textarea name="examenes" rows="8">${esc(a.examenes.join('\n'))}</textarea></label></section><p role="alert"></p><button class="nt-button accent">Guardar diseño</button></form>`;}
 };
 const pintar=(aviso='')=>{c.innerHTML=`<div class="nd-modo" role="group" aria-label="Sección">${[['informes','Informes'],['examenes','Exámenes'],['diseno','Diseño']].map(([k,n])=>`<button type="button" data-in-vista="${k}" aria-pressed="${k===vista}">${n}</button>`).join('')}</div><p class="in-estado" role="status">${esc(aviso)}</p>${vistas[vista]()}`;};
 const decir=t=>{const s=c.querySelector('.in-estado');s.textContent=t;s.scrollIntoView({block:'nearest'});},error=(t,f)=>{const s=f?.querySelector('[role=alert]');if(s)s.textContent=t;else decir(t);};
 const ocupado=async(b,fn,f)=>{if(b)b.disabled=true;error('',f);try{await fn();}catch(e){error(falla(e),f);}finally{if(b?.isConnected)b.disabled=false;}};
 const leerDiseno=()=>{const f=c.querySelector('[data-in-form=diseno]'),v=Object.fromEntries(new FormData(f)),a=D.ajustes;Object.assign(a,{titulo:v.titulo,bajada:v.bajada,pie:v.pie,examenes:v.examenes.split('\n').map(x=>x.trim()).filter(Boolean)});Object.assign(a.firma,{nombre:v['f-nombre'],titulo:v['f-titulo'],registro:v['f-registro']});return a;};
 const guardarCorreo=()=>{const f=c.querySelector('[data-in-form=enviar]');if(f&&D.conCorreo)correo={correo:f.correo.value,mensaje:f.mensaje.value,invitar:!!f.invitar?.checked};};
 async function mandar(porCorreo){const archivos=[];for(const t of elegidos)archivos.push({tipo:t,titulo:titulo(t),pdf:await aBase64(await hacer(t))});
  await pedir('/enviar','POST',{paciente:id,archivos,porCorreo,...(porCorreo?{correo:correo.correo.trim(),mensaje:correo.mensaje,invitar:correo.invitar&&!D.acceso?.activo}:{})});const a=porCorreo?'Enviado a '+correo.correo.trim()+'.':D.acceso?'Listo: ya está en su app.':'Guardado. Lo verá cuando tenga acceso a la app.';elegidos.clear();correo=null;await cargar();pintar(a);if(porCorreo)document.dispatchEvent(new CustomEvent('nt-alumnos-cambio'));}
 try{await cargar();}catch(e){c.innerHTML=`<p role="alert">${esc(falla(e))}</p>`;return;}pintar();
 c.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const x=b.dataset;
  if(x.inVista){guardarCorreo();vista=x.inVista;pintar();c.querySelector(`[data-in-vista=${vista}]`).focus();}
  else if(x.inVer)ocupado(b,async()=>verPdf(await hacer(x.inVer),titulo(x.inVer),nombre));
  else if(x.inOrden)ocupado(b,async()=>{op.orden=x.inOrden;verPdf(await hacer('examenes'),nombreTipo('examenes'),nombre);});
  else if(x.inAbrir)ocupado(b,async()=>{const r=await pedir('/archivos/'+x.inAbrir);verPdf(r.pdf,r.titulo,nombre);});
  else if('inBajar' in x)ocupado(b,async()=>{for(const t of elegidos){await saveFile(new Blob([await hacer(t)],{type:'application/pdf'}),archivo(titulo(t),nombre));await new Promise(r=>setTimeout(r,250));}},b.closest('form'));
  else if('inApp' in x)ocupado(b,()=>mandar(false),b.closest('form'));
  else if('inMarca' in x)import('./app-alumno-ui.js').then(async m=>{leerDiseno();await m.abrirAppAlumnos('marca');const z=[...document.querySelectorAll('dialog.ap-dialogo')].at(-1);z?.addEventListener('close',async()=>{const r=await fetch('/api/app-alumno/marca').then(r=>r.json()).catch(()=>null);if(r?.marca)D.marca=r.marca;});});
  else if(x.inQuitar){const a=leerDiseno();if(x.inQuitar==='firma')a.firma.imagen='';else a.imagenes[x.inQuitar]='';pintar('Guarda el diseño para aplicar el cambio.');}
  else if(x.inBorrar){if(x.seguro!=='1'){x.seguro='1';b.classList.remove('icon');b.textContent='Borrar';return;}ocupado(b,async()=>{await pedir('/'+x.inBorrar,'DELETE');await cargar();if(falta('examenes'))elegidos.delete('examenes');pintar('Borrado.');});}
 });
 c.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.inTipo){guardarCorreo();t.checked?elegidos.add(t.dataset.inTipo):elegidos.delete(t.dataset.inTipo);c.querySelector('[data-in-envio]').innerHTML=envio();}
  else if(t.dataset.inOp)op[t.dataset.inOp]=t.value;
  else if(t.dataset.inImg&&t.files[0]){const k=t.dataset.inImg,f=t.files[0],chica=k==='firma'||k==='pie';ocupado(null,async()=>{const u=await reducir(f,chica?420:1100,chica?118000:315000,chica),a=leerDiseno();if(k==='firma')a.firma.imagen=u;else a.imagenes[k]=u;pintar('Guarda el diseño para aplicar el cambio.');},t.closest('form'));}});
 c.addEventListener('submit',e=>{e.preventDefault();const f=e.target,que=f.dataset.inForm,v=Object.fromEntries(new FormData(f)),b=f.querySelector('.accent');
  ocupado(b,async()=>{
   if(que==='enviar'){guardarCorreo();await mandar(true);}
   else if(que==='orden'){const examenes=[...new FormData(f).getAll('examen'),...v.otros.split(',').map(x=>x.trim()).filter(Boolean)];const r=await pedir('/ordenes','POST',{paciente:id,fecha:v.fecha,examenes,motivo:v.motivo,nota:v.nota});await cargar();op.orden=r.orden.id;pintar('Orden creada. Puedes verla o enviarla desde Informes.');}
   else if(que==='resultado'){await pedir('/resultados','POST',{paciente:id,...v});await cargar();pintar('Resultado guardado.');}
   else{D.ajustes=(await pedir('/ajustes','PUT',leerDiseno())).ajustes;pintar('Diseño guardado. Se aplica a todos tus informes.');}
  },f);});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-informes-de]');if(b)abrirInformes(b.dataset.informesDe,b.dataset.nombre);});
