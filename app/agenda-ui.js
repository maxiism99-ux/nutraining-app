// «Agenda» (versión web, solo el profesional): citas por semana o por día, bloqueos, servicios y horario,
// página pública de reserva, reseñas verificadas y cuentas conectadas (Mercado Pago y Google Calendar).
import {ACTIVO} from './planes-nt.js';
import {icon} from './icons.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $$=n=>new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(n||0);
const pedir=async(ruta,method='GET',body)=>{let r;try{r=await fetch('/api/agenda'+ruta,{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});}catch{throw new Error('No hay conexión. Intenta de nuevo.');}const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo completar. Intenta de nuevo.');return d;};
const mover=(f,n)=>new Date(Date.parse(f+'T12:00:00Z')+n*864e5).toISOString().slice(0,10),diaSem=f=>(new Date(f+'T12:00:00Z').getUTCDay()+6)%7+1,lunesDe=f=>mover(f,1-diaSem(f));
const texto=(f,o)=>new Date(f+'T12:00:00Z').toLocaleDateString('es-CL',{timeZone:'UTC',...o}).replace(/\./g,''),larga=f=>texto(f,{weekday:'long',day:'numeric',month:'long'}),mins=h=>Number(h.slice(0,2))*60+Number(h.slice(3)),hhmm=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const DIAS=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'],MODOS={presencial:'Presencial',online:'En línea',ambas:'Presencial o en línea'},ZONAS={'America/Santiago':'Chile continental','America/Punta_Arenas':'Magallanes','Pacific/Easter':'Isla de Pascua'};
const ESTADOS={por_pagar:'Esperando pago',confirmada:'Confirmada',realizada:'Realizada',no_asistio:'No asistió',por_resolver:'Pagada sin hora'},PAGOS={pagado:'Pagada',abonado:'Abono pagado',pendiente:'Pago pendiente',esperando:'Esperando pago'};
const PX=72,reducido=()=>matchMedia('(prefers-reduced-motion: reduce)').matches,angosta=matchMedia('(max-width:760px)');

const hub=document.createElement('section');hub.id='nt-agenda';hub.className='nt-hub nt-agenda';hub.hidden=true;hub.setAttribute('aria-labelledby','nt-agenda-titulo');
const TABS=[['citas','Citas','calendar-days'],['servicios','Servicios y horario','clock'],['pagina','Página de reserva','link'],['resenas','Reseñas','star'],['conexiones','Conexiones','arrow-right-left']];
hub.innerHTML=`<div class="nt-hub-cab"><div><h1 id="nt-agenda-titulo">Agenda</h1><p class="nt-alumnos-sub">Tus citas, tu horario y la página donde tus pacientes reservan solos.</p></div><div class="nt-hub-cab-acc"><button type="button" class="nt-button subtle nt-hub-nuevo" data-ag="bloquear">${icon('lock',{size:16})}Bloquear horas</button><button type="button" class="nt-button accent nt-hub-nuevo" data-ag="nueva">${icon('plus',{size:16})}Nueva cita</button></div></div>
<div class="nt-hub-pestanas" role="tablist" aria-label="Apartados de la agenda">${TABS.map(([v,t,i],n)=>`<button type="button" role="tab" id="ag-tab-${v}" aria-controls="ag-${v}" aria-selected="${!n}" ${n?'tabindex="-1"':''} data-ag-vista="${v}">${icon(i,{size:16})}${t}</button>`).join('')}</div>
<p class="nt-alumnos-aviso ag-aviso" role="status" aria-live="polite"></p>
${TABS.map(([v],n)=>`<div id="ag-${v}" class="ag-vista" role="tabpanel" aria-labelledby="ag-tab-${v}" ${n?'hidden':''}>${n?'':'<p class="ap-vacio" role="status">Cargando tu agenda…</p>'}</div>`).join('')}`;
const $=s=>hub.querySelector(s),aviso=(t,error=false)=>{const p=$('.ag-aviso');p.textContent=t;p.classList.toggle('es-error',error);};
let conf=null,rango=null,vista='citas',modo=angosta.matches?1:7,dia='',boton=null,pacientes=[];

// ---------- citas ----------
const desde=()=>modo===7?lunesDe(dia):dia;
async function cargarCitas(){const d=lunesDe(dia);rango={...await pedir(`?desde=${d}&dias=7`),desde:d};}
// Reparte en columnas las citas que se cruzan (no debería pasar, salvo las «pagadas sin hora»).
function columnas(l){const r=[];for(const c of l){let k=r.findIndex(x=>mins(x.at(-1).fin)<=mins(c.hora));if(k<0){r.push([]);k=r.length-1;}r[k].push(c);c.col=k;}for(const c of l)c.cols=r.length;return l;}
function pintarCitas(){
 const dias=[...Array(modo)].map((_,i)=>mover(desde(),i)),h=conf.ajustes.horario,deDia=f=>rango.citas.filter(c=>c.fecha===f),bloq=f=>rango.bloqueos.filter(b=>b.fecha<=f&&b.hasta>=f).map(b=>({...b,a:b.fecha<f?0:mins(b.hora),z:b.hasta>f?1440:mins(b.fin)})).filter(b=>b.z>b.a);
 const tramos=dias.flatMap(f=>h[diaSem(f)]||[]),ini=Math.floor(Math.min(540,...tramos.map(t=>mins(t[0])),...dias.flatMap(deDia).map(c=>mins(c.hora)))/60),fin=Math.ceil(Math.max(1080,...tramos.map(t=>mins(t[1])),...dias.flatMap(deDia).map(c=>c.fin>c.hora?mins(c.fin):1440))/60),alto=(fin-ini)*PX,y=m=>(m-ini*60)/60*PX;
 const titulo=modo===7?`${texto(dias[0],{day:'numeric',month:'short'})} al ${texto(dias[6],{day:'numeric',month:'short',year:'numeric'})}`:larga(dia),porResolver=rango.citas.filter(c=>c.estado==='por_resolver');
 const tarjeta=c=>{const a=y(mins(c.hora)),z=y(c.fin>c.hora?mins(c.fin):1440),k=z-a;return `<button type="button" class="ag-cita es-${c.estado}${k<46?' es-corta':k<64?' es-media':''}" data-ag-cita="${c.id}" style="top:${a}px;height:${Math.max(26,z-a-2)}px;left:calc(${100*c.col/c.cols}% + 2px);width:calc(${100/c.cols}% - 4px)"><strong>${esc(c.nombre)}</strong><span><b>${c.hora}</b> · ${esc(c.servicio)}</span>${c.pago||c.modalidad==='online'?`<small>${[c.modalidad==='online'?'En línea':'',PAGOS[c.pago]||''].filter(Boolean).join(' · ')}</small>`:''}</button>`;};
 $('#ag-citas').innerHTML=`<div class="ag-barra"><div class="ag-mover"><button type="button" class="nt-button icon" data-ag-ir="-1" aria-label="${modo===7?'Semana':'Día'} anterior">${icon('chevron-left',{size:20})}</button><button type="button" class="nt-button subtle" data-ag-ir="0">Hoy</button><button type="button" class="nt-button icon" data-ag-ir="1" aria-label="${modo===7?'Semana':'Día'} siguiente">${icon('chevron-right',{size:20})}</button></div><h2>${titulo}</h2><div class="nd-modo" role="group" aria-label="Vista"><button type="button" data-ag-modo="7" aria-pressed="${modo===7}">Semana</button><button type="button" data-ag-modo="1" aria-pressed="${modo===1}">Día</button></div></div>
 ${porResolver.length?`<p class="nd-aviso ag-alerta">${icon('triangle-alert',{size:18})}<span>${porResolver.map(c=>esc(c.nombre)).join(', ')}: pagó cuando su hora ya estaba tomada. Ábrela y muévela a otra hora, o devuelve el pago.</span></p>`:''}
 ${modo===1?`<div class="ag-tira">${[...Array(7)].map((_,i)=>{const f=mover(lunesDe(dia),i),n=deDia(f).length;return `<button type="button" data-ag-dia="${f}" aria-pressed="${f===dia}" aria-label="${larga(f)}, ${n} ${n===1?'cita':'citas'}"><small>${texto(f,{weekday:'short'})}</small><b>${Number(f.slice(8))}</b><i ${n?'':'hidden'}></i></button>`;}).join('')}</div>`:''}
 <div class="ag-rejilla${modo===7?' es-semana':''}" style="--dias:${modo}">${modo===7?`<div class="ag-cabeza"><span></span>${dias.map(f=>`<button type="button" data-ag-dia="${f}" data-abrir class="${f===rango.hoy.fecha?'es-hoy':''}" aria-label="Ver ${larga(f)}"><small>${texto(f,{weekday:'short'})}</small><b>${Number(f.slice(8))}</b></button>`).join('')}</div>`:''}
 <div class="ag-cuerpo" style="height:${alto}px"><div class="ag-horas" aria-hidden="true">${[...Array(fin-ini)].map((_,i)=>`<span style="top:${i*PX}px">${hhmm((ini+i)*60)}</span>`).join('')}</div>
 ${dias.map(f=>`<div class="ag-dia" data-ag-col="${f}" role="group" aria-label="${larga(f)}">${(h[diaSem(f)]||[]).map(t=>`<div class="ag-abierto" style="top:${y(mins(t[0]))}px;height:${y(mins(t[1]))-y(mins(t[0]))}px"></div>`).join('')}${bloq(f).map(b=>{const a=Math.max(0,y(b.a)),z=Math.min(alto,y(b.z));return z>a?`<button type="button" class="ag-bloqueo" data-ag-bloqueo="${b.id}" style="top:${a}px;height:${z-a}px" aria-label="Bloqueo ${esc(b.motivo)}. Tócalo para quitarlo">${icon('lock',{size:16})}<span>${esc(b.motivo||'Bloqueado')}</span></button>`:'';}).join('')}${columnas(deDia(f)).map(tarjeta).join('')}${f===rango.hoy.fecha&&mins(rango.hoy.hora)>=ini*60&&mins(rango.hoy.hora)<=fin*60?`<div class="ag-ahora" style="top:${y(mins(rango.hoy.hora))}px"></div>`:''}</div>`).join('')}</div></div>
 ${dias.some(f=>deDia(f).length)?'':`<p class="ap-vacio ag-nada">${modo===7?'No hay citas esta semana.':'No hay citas este día.'} Toca una hora para agendar.</p>`}`;
 hub.dataset.agIni=ini;
}
function dialogo(titulo,cuerpo){
 const d=document.createElement('dialog');d.className='pr-dialogo ap-dialogo ag-dialogo';d.setAttribute('aria-labelledby','ag-dlg-t');
 d.innerHTML=`<div class="ap-cab"><h2 id="ag-dlg-t">${esc(titulo)}</h2><button type="button" class="nt-button icon" data-cerrar aria-label="Cerrar">${icon('x',{size:20})}</button></div>${cuerpo}<p role="alert"></p>`;
 d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-cerrar]'))d.close();});d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();return d;
}
// Envía un formulario del diálogo: deja el error a la vista y cierra solo si resultó.
const enviar=async(d,b,fn,ok)=>{const p=d.querySelector('[role=alert]:last-child');p.textContent='';b.disabled=true;try{const r=await fn();d.close();if(vista==='citas'){await cargarCitas();pintarCitas();}aviso(typeof ok==='function'?ok(r):ok);return r;}catch(e){p.textContent=e.message;b.disabled=false;}};
const opcionHora=(f,h)=>`<label>Día<input type="date" name="fecha" value="${f}" required></label><label>Hora<input type="time" name="hora" value="${h}" step="300" required></label>`;

async function nuevaCita({paciente='',fecha=dia,hora='09:00'}={}){
 try{const r=await fetch('/api/anthro/patients');pacientes=((await r.json()).patients||[]).filter(p=>p.status!=='discharged').sort((a,b)=>a.name.localeCompare(b.name,'es'));}catch{}
 const sv=conf.servicios.filter(s=>s.activo),p=sv[0];
 const d=dialogo('Nueva cita',`<form>
  <label>Paciente<select name="paciente"><option value="">Persona nueva</option>${pacientes.map(x=>`<option value="${esc(x.id)}" ${x.id===paciente?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
  <div class="ag-nueva ag-campos"><label>Nombre y apellido<input name="nombre" maxlength="150" autocomplete="off"></label><label>Correo<input name="correo" type="email" maxlength="254" autocomplete="off"></label><label>Teléfono (opcional)<input name="telefono" type="tel" maxlength="30" autocomplete="off"></label><label class="pr-marca"><input type="checkbox" name="crear" checked>Crear su ficha</label></div>
  <div class="ag-campos"><label>Servicio<select name="servicio">${sv.map(s=>`<option value="${s.id}">${esc(s.nombre)}</option>`).join('')}<option value="">Otro</option></select></label><label data-otro hidden>Nombre del servicio<input name="titulo" maxlength="80"></label>${opcionHora(fecha,hora)}<label>Minutos<input name="minutos" type="number" min="10" max="480" step="5" value="${p?.minutos||60}" required></label><label>Valor<input name="precio" type="number" min="0" step="1" inputmode="numeric" value="${p?.precio||0}"></label></div>
  <fieldset><legend>Modalidad</legend><label class="pr-marca"><input type="radio" name="modalidad" value="presencial" ${p?.modalidad!=='online'?'checked':''}>Presencial</label><label class="pr-marca"><input type="radio" name="modalidad" value="online" ${p?.modalidad==='online'?'checked':''}>En línea</label></fieldset>
  <label data-enlace hidden>Enlace de esta videollamada (opcional)<input name="enlace" type="url" placeholder="${esc(conf.ajustes.enlace||'https://')}" maxlength="300"></label>
  <label>Nota privada (opcional)<textarea name="nota" rows="2" maxlength="600"></textarea></label>
  <label class="pr-marca"><input type="checkbox" name="avisar" checked>Enviar la confirmación por correo</label>
  <button type="submit" class="nt-button accent">Agendar</button></form>`),f=d.querySelector('form');
 const ver=()=>{d.querySelector('.ag-nueva').hidden=!!f.paciente.value;d.querySelector('[data-otro]').hidden=!!f.servicio.value;d.querySelector('[data-enlace]').hidden=f.modalidad.value!=='online';};ver();
 f.addEventListener('change',e=>{if(e.target===f.servicio){const s=sv.find(x=>x.id===f.servicio.value);if(s){f.minutos.value=s.minutos;f.precio.value=s.precio;if(s.modalidad!=='ambas')f.modalidad.value=s.modalidad;}}ver();});
 f.addEventListener('submit',e=>{e.preventDefault();const online=f.modalidad.value==='online';enviar(d,e.submitter,()=>pedir('/citas','POST',{paciente:f.paciente.value,nombre:f.nombre.value,correo:f.paciente.value?'':f.correo.value,telefono:f.telefono.value,crear:f.crear.checked,servicio:f.servicio.value,titulo:f.titulo.value,fecha:f.fecha.value,hora:f.hora.value,minutos:Number(f.minutos.value),precio:Math.round(Number(f.precio.value)||0),modalidad:f.modalidad.value,enlace:online?f.enlace.value:'',nota:f.nota.value,avisar:f.avisar.checked}),r=>`Cita agendada para el ${larga(r.cita.fecha)} a las ${r.cita.hora}.${f.avisar.checked&&!r.correoEnviado?' No se envió correo: falta la dirección del paciente o el envío no está activado.':''}`).then(r=>{if(r&&r.cita.patientId&&!f.paciente.value)document.dispatchEvent(new CustomEvent('nt-alumnos-cambio'));});});
}
function verCita(id){
 const c=rango.citas.find(x=>x.id===id);if(!c)return;const paso=c.fecha+c.hora<=rango.hoy.fecha+rango.hoy.hora,movible=['confirmada','por_resolver'].includes(c.estado),b=(q,t,i,k='subtle')=>`<button type="button" class="nt-button ${k}" data-h="${q}">${icon(i,{size:16})}${t}</button>`,enlace=c.modalidad==='online'?c.enlace||conf.ajustes.enlace:'';
 const d=dialogo(c.nombre,`<dl class="ag-datos"><div><dt>Cuándo</dt><dd>${larga(c.fecha)}, ${c.hora} a ${c.fin}</dd></div><div><dt>Servicio</dt><dd>${esc(c.servicio)}</dd></div><div><dt>Modalidad</dt><dd>${MODOS[c.modalidad]}${enlace?` · <a href="${esc(enlace)}" target="_blank" rel="noopener noreferrer">Entrar a la videollamada</a>`:''}</dd></div><div><dt>Estado</dt><dd>${ESTADOS[c.estado]}${c.origen==='publica'?' · reservada en tu página':''}</dd></div>${c.precio?`<div><dt>Pago</dt><dd>${$$(c.precio)}${c.pago?' · '+PAGOS[c.pago].toLowerCase():''}</dd></div>`:''}${c.correo||c.telefono?`<div><dt>Contacto</dt><dd>${[c.correo,c.telefono].filter(Boolean).map(esc).join(' · ')}</dd></div>`:''}${c.nota?`<div><dt>Nota</dt><dd>${esc(c.nota)}</dd></div>`:''}</dl>
  <div class="in-acciones">${paso&&['confirmada','no_asistio'].includes(c.estado)?b('realizada','Marcar realizada','check','accent'):''}${paso&&['confirmada','realizada'].includes(c.estado)?b('no_asistio','No asistió','user-x'):''}${c.estado==='realizada'&&c.correo?(c.resena&&c.resena!=='pedida'?'<span class="nd-nota">Ya dejó su reseña.</span>':b('resena',c.resena?'Pedir la reseña de nuevo':'Pedir reseña','star')):''}${c.patientId?b('ficha','Ver paciente','user-round')+(c.precio?b('cobros','Ver cobros','wallet'):''):''}${movible||c.estado==='por_pagar'?b('cancelar','Cancelar cita','x'):''}</div>
  ${movible?`<form class="ag-mover-form"><h3>Mover a otra hora</h3><div class="ag-campos">${opcionHora(c.fecha,c.hora)}</div><label class="pr-marca"><input type="checkbox" name="avisar" checked>Avisar por correo</label><button type="submit" class="nt-button subtle">Mover cita</button></form>`:''}`);
 d.querySelector('form')?.addEventListener('submit',e=>{e.preventDefault();const f=e.target;enviar(d,e.submitter,()=>pedir('/citas/'+id,'PUT',{fecha:f.fecha.value,hora:f.hora.value,avisar:f.avisar.checked}),r=>`Cita movida al ${larga(r.cita.fecha)} a las ${r.cita.hora}.`);});
 d.addEventListener('click',async e=>{const t=e.target.closest('[data-h]');if(!t)return;const q=t.dataset.h;
  if(q==='ficha'){d.close();(await import('./vista-rapida-ui.js')).abrirVistaRapida(c.patientId,c.nombre);return;}
  if(q==='cobros'){d.close();cerrar();document.dispatchEvent(new CustomEvent('nt-abrir-consulta',{detail:{cobrosDe:c.patientId}}));return;}
  if(q==='resena'){enviar(d,t,()=>pedir(`/citas/${id}/resena`,'POST'),'Listo: le enviamos el correo con su código para escribir la reseña.');return;}
  if(q==='cancelar'&&!t.dataset.seguro){t.dataset.seguro='1';t.lastChild.textContent=c.pago==='pagado'||c.pago==='abonado'?'Sí, cancelar. La devolución la haces tú':'Sí, cancelar la cita';return;}
  enviar(d,t,()=>pedir('/citas/'+id,'PUT',{estado:q==='cancelar'?'cancelada':q}),q==='cancelar'?'Cita cancelada. Si tenía correo, le avisamos.':q==='realizada'?'Cita marcada como realizada.':'Quedó anotado que no asistió.');});
}
function bloquear(){
 const d=dialogo('Bloquear horas',`<form><p class="nd-nota">Nadie podrá reservar en ese tiempo. Sirve para vacaciones, trámites o clases.</p><div class="ag-campos"><label>Desde el<input type="date" name="fecha" value="${dia}" required></label><label>Hora<input type="time" name="hora" value="09:00" required></label><label>Hasta el<input type="date" name="hasta" value="${dia}" required></label><label>Hora<input type="time" name="fin" value="13:00" required></label></div><label>Motivo (solo lo ves tú)<input name="motivo" maxlength="120"></label><button type="submit" class="nt-button accent">Bloquear</button></form>`),f=d.querySelector('form');
 f.fecha.addEventListener('change',()=>{if(f.hasta.value<f.fecha.value)f.hasta.value=f.fecha.value;});
 f.addEventListener('submit',e=>{e.preventDefault();enviar(d,e.submitter,()=>pedir('/bloqueos','POST',Object.fromEntries(new FormData(f))),'Horas bloqueadas.');});
}

// ---------- servicios y horario ----------
const tramo=(n,a='09:00',b='13:00')=>`<span class="ag-tramo"><input type="time" value="${a}" aria-label="${DIAS[n]}, desde" step="300"><span>a</span><input type="time" value="${b}" aria-label="${DIAS[n]}, hasta" step="300"><button type="button" class="nt-button icon" data-ag-quitar aria-label="Quitar este tramo del ${DIAS[n].toLowerCase()}">${icon('x',{size:16})}</button></span>`;
function pintarServicios(){
 const a=conf.ajustes;
 $('#ag-servicios').innerHTML=`<div class="ag-dos"><section class="nt-hub-panel"><div class="ag-panel-cab"><h2>Servicios</h2><button type="button" class="nt-button subtle" data-ag="servicio">${icon('plus',{size:16})}Agregar</button></div>${conf.servicios.length?`<ul class="ag-lista">${conf.servicios.map(s=>`<li class="${s.activo?'':'es-apagado'}"><span><strong>${esc(s.nombre)}</strong><small>${s.minutos} min · ${MODOS[s.modalidad]}${s.activo?'':' · oculto'}</small></span><span class="ag-valor">${s.precio?$$(s.precio):'Sin valor'}<small>${s.cobro==='total'?'Se paga al reservar':s.cobro==='abono'?'Abono de '+$$(s.abono):s.precio?'Se paga en la consulta':''}</small></span><button type="button" class="nt-button icon" data-ag-servicio="${s.id}" aria-label="Editar ${esc(s.nombre)}">${icon('pencil',{size:16})}</button></li>`).join('')}</ul>`:'<p class="ap-vacio">Agrega lo que ofreces: primera consulta, control, evaluación. Tus pacientes eligen de esta lista.</p>'}</section>
 <section class="nt-hub-panel"><h2>Horario de atención</h2><form data-ag-form="horario" class="ag-horario">${DIAS.map((n,i)=>`<div class="ag-horario-dia" data-dia="${i+1}"><b>${n}</b><div class="ag-tramos">${(a.horario[i+1]||[]).map(t=>tramo(i,...t)).join('')}<span class="ag-cerrado">Sin atención</span></div><button type="button" class="nt-button icon" data-ag-tramo="${i}" aria-label="Agregar un tramo el ${n.toLowerCase()}">${icon('plus',{size:16})}</button></div>`).join('')}<div class="ag-campos"><label>Empezar cada<select name="paso">${[10,15,20,30,45,60].map(n=>`<option value="${n}" ${n===a.paso?'selected':''}>${n} minutos</option>`).join('')}</select></label><label>Zona horaria<select name="zona">${Object.entries(ZONAS).map(([k,v])=>`<option value="${k}" ${k===a.zona?'selected':''}>${v}</option>`).join('')}</select></label></div><button type="submit" class="nt-button accent">Guardar horario</button></form></section></div>`;
}
function editarServicio(id){
 const s=conf.servicios.find(x=>x.id===id)||{nombre:'',detalle:'',minutos:60,pausa:0,modalidad:'ambas',precio:0,cobro:'no',abono:0,activo:true},mp=conf.conexiones.mercadopago.conectado,op=(l,v)=>Object.entries(l).map(([k,t])=>`<option value="${k}" ${k===v?'selected':''}>${t}</option>`).join('');
 const d=dialogo(id?'Editar servicio':'Nuevo servicio',`<form><label>Nombre<input name="nombre" maxlength="80" value="${esc(s.nombre)}" required placeholder="Primera consulta"></label><label>Detalle (opcional)<textarea name="detalle" rows="2" maxlength="300">${esc(s.detalle)}</textarea></label>
 <div class="ag-campos"><label>Duración en minutos<input name="minutos" type="number" min="10" max="480" step="5" value="${s.minutos}" required></label><label>Pausa después<input name="pausa" type="number" min="0" max="120" step="5" value="${s.pausa}"></label><label>Modalidad<select name="modalidad">${op(MODOS,s.modalidad)}</select></label><label>Valor en pesos<input name="precio" type="number" min="0" step="1" inputmode="numeric" value="${s.precio}"></label></div>
 <div class="ag-campos"><label>Al reservar<select name="cobro">${op({no:'No se paga nada',abono:'Se paga un abono',total:'Se paga todo'},s.cobro)}</select></label><label data-abono>Abono<input name="abono" type="number" min="1" step="1" inputmode="numeric" value="${s.abono||''}"></label></div><p class="nd-nota" data-mp ${mp?'hidden':''}>Para cobrar al reservar conecta Mercado Pago en Conexiones. Mientras tanto, la reserva se confirma sin pago y queda como cobro pendiente.</p>
 <label class="pr-marca"><input type="checkbox" name="activo" ${s.activo?'checked':''}>Mostrar en mi página de reserva</label><div class="in-acciones"><button type="submit" class="nt-button accent">Guardar</button>${id?'<button type="button" class="nt-button text" data-borrar>Borrar servicio</button>':''}</div></form>`),f=d.querySelector('form');
 const ver=()=>{d.querySelector('[data-abono]').hidden=f.cobro.value!=='abono';if(!mp)d.querySelector('[data-mp]').hidden=f.cobro.value==='no';};ver();f.addEventListener('change',ver);
 const luego=async()=>{conf=await pedir('/ajustes');pintarServicios();};
 f.addEventListener('submit',async e=>{e.preventDefault();const n=k=>Math.round(Number(f[k].value)||0);if(await enviar(d,e.submitter,()=>pedir('/servicios'+(id?'/'+id:''),id?'PUT':'POST',{nombre:f.nombre.value,detalle:f.detalle.value,minutos:n('minutos'),pausa:n('pausa'),modalidad:f.modalidad.value,precio:n('precio'),cobro:f.cobro.value,abono:n('abono'),activo:f.activo.checked}),'Servicio guardado.'))await luego();});
 d.querySelector('[data-borrar]')?.addEventListener('click',async e=>{const b=e.currentTarget;if(!b.dataset.seguro){b.dataset.seguro='1';b.textContent='Sí, borrar. Las citas ya agendadas se mantienen';return;}if(await enviar(d,b,()=>pedir('/servicios/'+id,'DELETE'),'Servicio borrado.'))await luego();});
}
const guardarAjustes=async(b,cambios,ok)=>{b.disabled=true;try{conf.ajustes=(await pedir('/ajustes','PUT',{...conf.ajustes,...cambios})).ajustes;aviso(ok);pintar();return true;}catch(e){aviso(e.message,true);hub.querySelector('.ag-aviso').scrollIntoView({block:'center'});return false;}finally{b.disabled=false;}};

// ---------- página de reserva ----------
const direccionDe=s=>'nutraining.cl/r/'+s;
function pintarPagina(){
 const a=conf.ajustes,url=location.hostname==='localhost'?'/r/?p='+a.slug:'https://'+direccionDe(a.slug),listo=conf.servicios.some(s=>s.activo);
 $('#ag-pagina').innerHTML=`<div class="ag-dos"><form data-ag-form="pagina" class="nt-hub-panel ag-form"><h2>Tu página de reserva</h2>
 <label>Dirección<span class="ag-slug"><span>nutraining.cl/r/</span><input name="slug" value="${esc(a.slug)}" maxlength="40" pattern="[a-z0-9][a-z0-9\\-]{1,38}[a-z0-9]" placeholder="tu-nombre" autocapitalize="none" spellcheck="false"></span></label>
 <label>Presentación<textarea name="presentacion" rows="4" maxlength="600" placeholder="Qué haces y a quién atiendes. Si la dejas vacía se usa la de tu perfil.">${esc(a.presentacion)}</textarea></label>
 <label>Dirección de la consulta<input name="direccion" value="${esc(a.direccion)}" maxlength="200"></label>
 <label>Enlace de videollamada habitual<input name="enlace" type="url" value="${esc(a.enlace)}" maxlength="300" placeholder="https://"><small>Solo lo recibe quien reserva en línea, junto con la confirmación.</small></label>
 <div class="ag-campos"><label>Aviso mínimo (horas)<input name="aviso" type="number" min="0" max="336" value="${a.aviso}" required></label><label>Reservar hasta (días)<input name="horizonte" type="number" min="1" max="180" value="${a.horizonte}" required></label><label>Cancelar hasta (horas antes)<input name="cancelar" type="number" min="0" max="336" value="${a.cancelar}" required></label></div>
 <label class="pr-marca"><input type="checkbox" name="activa" ${a.activa?'checked':''} ${listo?'':'disabled'}>Recibir reservas en esta página</label>${listo?'':'<p class="nd-nota">Agrega un servicio visible para activarla.</p>'}<button type="submit" class="nt-button accent">Guardar</button></form>
 <aside class="nt-hub-panel"><h2>Compártela</h2>${a.activa?`<p class="ag-link">${esc(direccionDe(a.slug))}</p><div class="in-acciones"><button type="button" class="nt-button accent" data-ag="copiar">${icon('copy',{size:16})}Copiar enlace</button><a class="nt-button subtle" href="${esc(url)}" target="_blank" rel="noopener">${icon('external-link',{size:16})}Ver mi página</a></div><p class="nd-nota">Ponla en tu perfil de Instagram, en WhatsApp o en tu firma de correo.</p>`:'<p class="ap-vacio">Cuando la actives, aquí tendrás el enlace para compartir.</p>'}<h3>Qué pasa cuando alguien reserva</h3><ul class="ag-pasos"><li>La hora queda tomada en tu agenda.</li><li>Se crea su ficha si es una persona nueva.</li><li>Recibe la confirmación${ACTIVO.recordatorios?' y un recordatorio 24 horas antes':' por correo'}.</li><li>Tú recibes un aviso por correo.</li></ul></aside></div>`;
}
// ---------- reseñas y conexiones ----------
const estrellas=n=>`<span class="ag-estrellas" role="img" aria-label="${n} de 5 estrellas">${[1,2,3,4,5].map(i=>`<span class="${i<=n?'es-llena':''}">${icon('star',{size:16})}</span>`).join('')}</span>`;
function pintarResenas(){
 const l=conf.resenas,r=l.filter(x=>x.nota),p=l.filter(x=>!x.nota),vis=r.filter(x=>x.estado==='publicada');
 $('#ag-resenas').innerHTML=`<section class="nt-hub-panel ag-resenas"><div class="ag-panel-cab"><h2>Reseñas de tus pacientes</h2>${vis.length?`<p class="ag-media"><strong>${(vis.reduce((t,x)=>t+x.nota,0)/vis.length).toLocaleString('es-CL',{maximumFractionDigits:1})}</strong> de 5 en ${vis.length} ${vis.length===1?'reseña visible':'reseñas visibles'}</p>`:''}</div>
 ${r.length?`<ul class="ag-lista">${r.map(x=>`<li class="${x.estado==='oculta'?'es-apagado':''}"><span>${estrellas(x.nota)}<strong>${esc(x.nombre)}</strong>${x.texto?`<p>${esc(x.texto)}</p>`:''}<small>${larga(x.fecha)} · verificada por correo${x.estado==='oculta'?' · oculta':''}</small></span><button type="button" class="nt-button subtle" data-ag-resena="${x.id}" data-visible="${x.estado==='oculta'}">${x.estado==='oculta'?'Mostrar':'Ocultar'}</button></li>`).join('')}</ul>`:'<p class="ap-vacio">Aún no tienes reseñas. Abre una cita realizada y toca «Pedir reseña»: la persona recibe un código por correo que confirma que es tu paciente.</p>'}
 ${p.length?`<h3>Pedidas, sin responder</h3><p class="ap-vacio">${p.map(x=>esc(x.nombre)).join(', ')}</p>`:''}</section>`;
}
function pintarConexiones(){
 const c=conf.conexiones,caja=(id,titulo,sub,puntos,k,puede=true)=>`<section class="nt-hub-panel"><div class="ag-panel-cab"><h2>${titulo}</h2><span class="ag-estado ${k.conectado?'es-ok':''}">${k.conectado?icon('circle-check',{size:16})+'Conectado':k.vencido?'Hay que conectarlo de nuevo':'Sin conectar'}</span></div><p>${sub}</p><ul class="ag-pasos">${puntos.map(p=>`<li>${p}</li>`).join('')}</ul>${!puede?'<p class="nd-nota">Tu plan no incluye esta conexión.</p>':!k.disponible&&!k.conectado?'<p class="nd-nota">Estará disponible pronto.</p>':k.conectado?`<button type="button" class="nt-button subtle" data-ag-desconectar="${id}">Desconectar</button>`:`<button type="button" class="nt-button accent" data-ag-conectar="${id}">Conectar ${titulo}</button>`}</section>`;
 $('#ag-conexiones').innerHTML=`<div class="ag-dos es-pares">${caja('mercadopago','Mercado Pago','Cobra al reservar. El dinero llega directo a tu cuenta.',['Toca Conectar y entra con tu cuenta de Mercado Pago.','Acepta el permiso y vuelves aquí.','En cada servicio elige si se paga un abono o todo al reservar.','El pago queda registrado en Mi consulta. Las devoluciones las haces desde Mercado Pago.'],c.mercadopago)}${caja('google','Google Calendar','Ve tus citas en el calendario que ya usas.',['Creamos un calendario aparte llamado NuTraining.','Cada cita aparece ahí y se actualiza sola.','Si tienes algo en tu calendario principal, esa hora no se ofrece. Solo leemos si estás ocupado, no qué tienes.'],c.google,c.google.permitido)}</div>`;
}
const pintar=()=>({citas:pintarCitas,servicios:pintarServicios,pagina:pintarPagina,resenas:pintarResenas,conexiones:pintarConexiones})[vista]();
async function mostrar(v){vista=v;for(const b of hub.querySelectorAll('[data-ag-vista]')){const si=b.dataset.agVista===v;b.setAttribute('aria-selected',String(si));b.tabIndex=si?0:-1;}for(const s of hub.querySelectorAll('.ag-vista'))s.hidden=s.id!=='ag-'+v;if(v==='citas')await cargarCitas();pintar();}

// ---------- sección del menú ----------
function montar(){
 if(hub.isConnected)return;document.querySelector('main').append(hub);
 const nav=document.querySelector('.office-rail nav');boton=document.createElement('button');boton.type='button';boton.dataset.ntHub='agenda';boton.innerHTML=`${icon('calendar-days',{size:20})}Agenda`;
 const antes=nav?.querySelector('[data-nt-hub="consulta"]');if(antes)antes.before(boton);else nav?.append(boton);
 boton.addEventListener('click',()=>abrirAgenda());
 nav?.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b!==boton)cerrar();},true);document.querySelector('#nt-alumnos-abrir')?.addEventListener('click',cerrar,true);
 document.addEventListener('nt-abrir-consulta',cerrar,true);
 if(nav)new MutationObserver(()=>{if(hub.hidden)return;nav.querySelectorAll('button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
}
function cerrar(){if(hub.hidden)return;hub.hidden=true;if(document.documentElement.dataset.ntHub==='agenda')delete document.documentElement.dataset.ntHub;boton?.classList.remove('active');boton?.removeAttribute('aria-current');document.querySelectorAll('.office-rail nav button[data-nt-antes]').forEach(b=>{b.classList.add('active');delete b.dataset.ntAntes;});}
export async function abrirAgenda(o={}){
 montar();
 if(hub.hidden){
  // Si hay otra sección abierta (Alumnos, Mi consulta), se cierra también.
  for(const s of document.querySelectorAll('main>.nt-hub'))if(s!==hub)s.hidden=true;
  const m=()=>{document.querySelectorAll('.office-rail nav button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.removeAttribute('aria-current');if(!b.dataset.ntHub)b.dataset.ntAntes='1';}});boton.classList.add('active');boton.setAttribute('aria-current','page');document.documentElement.dataset.ntHub='agenda';hub.hidden=false;scrollTo({top:0});};
  if(document.startViewTransition&&!reducido())document.startViewTransition(m);else m();boton.scrollIntoView({inline:'center',block:'nearest'});
 }
 aviso('');
 try{conf=await pedir('/ajustes');dia||=new Date().toLocaleDateString('en-CA',{timeZone:conf.ajustes.zona});if(o.dia)dia=o.dia;await mostrar(o.vista||'citas');if(o.nueva)await nuevaCita({paciente:o.nueva===true?'':o.nueva});}catch(e){aviso(e.message,true);}
}
document.addEventListener('nt-abrir-agenda',e=>abrirAgenda(e.detail||{}));
angosta.addEventListener('change',e=>{modo=e.matches?1:7;if(!hub.hidden&&vista==='citas'&&rango)pintarCitas();});

hub.querySelector('.nt-hub-pestanas').addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const t=[...hub.querySelectorAll('[data-ag-vista]')],i=t.indexOf(document.activeElement);if(i<0)return;const n=t[(i+(e.key==='ArrowRight'?1:t.length-1))%t.length];n.focus();n.click();});
hub.addEventListener('click',async e=>{
 const t=e.target.closest('button'),d=t?.dataset;
 if(!t){const c=e.target.closest('[data-ag-col]');if(c){const m=Number(hub.dataset.agIni)*60+Math.floor((e.clientY-c.getBoundingClientRect().top)/PX*2)*30;nuevaCita({fecha:c.dataset.agCol,hora:hhmm(Math.min(1410,m))});}return;}
 try{
  if(d.agVista){aviso('');await mostrar(d.agVista);}
  else if(d.ag==='nueva'){if(conf)await nuevaCita();}else if(d.ag==='bloquear'){if(conf)bloquear();}else if(d.ag==='servicio')editarServicio();
  else if(d.ag==='copiar'){try{await navigator.clipboard.writeText('https://'+direccionDe(conf.ajustes.slug));aviso('Enlace copiado.');}catch{aviso('No se pudo copiar. Selecciona el enlace y cópialo.',true);}}
  else if(d.agIr){const n=Number(d.agIr);dia=n?mover(dia,n*modo):rango.hoy.fecha;await cargarCitas();pintarCitas();hub.querySelector(`[data-ag-ir="${n}"]`)?.focus();}
  else if(d.agModo){modo=Number(d.agModo);pintarCitas();}
  else if(d.agDia){dia=d.agDia;if('abrir' in d)modo=1;pintarCitas();hub.querySelector(`.ag-tira [data-ag-dia="${dia}"]`)?.focus();}
  else if(d.agCita)verCita(d.agCita);else if(d.agServicio)editarServicio(d.agServicio);
  else if(d.agBloqueo){const b=rango.bloqueos.find(x=>x.id===d.agBloqueo),q=dialogo('Quitar bloqueo',`<p>${esc(b.motivo||'Bloqueado')}: del ${larga(b.fecha)}, ${b.hora}, al ${larga(b.hasta)}, ${b.fin}.</p><div class="in-acciones"><button type="button" class="nt-button accent" data-si>Quitar bloqueo</button></div>`);q.querySelector('[data-si]').addEventListener('click',ev=>enviar(q,ev.currentTarget,()=>pedir('/bloqueos/'+b.id,'DELETE'),'Bloqueo quitado.'));}
  else if(d.agTramo!==undefined){const c=t.parentElement.querySelector('.ag-tramos'),u=[...c.querySelectorAll('.ag-tramo')].at(-1)?.querySelectorAll('input')[1].value;if(c.querySelectorAll('.ag-tramo').length<4){const a=u?Math.min(1380,mins(u)+60):540;c.querySelector('.ag-cerrado').insertAdjacentHTML('beforebegin',tramo(Number(d.agTramo),hhmm(a),hhmm(Math.min(1435,a+240))));}}
  else if('agQuitar' in d)t.closest('.ag-tramo').remove();
  else if(d.agResena){t.disabled=true;await pedir('/resenas/'+d.agResena,'PUT',{visible:d.visible==='true'});conf=await pedir('/ajustes');pintarResenas();}
  else if(d.agConectar){t.disabled=true;const r=await pedir(`/conexiones/${d.agConectar}/iniciar`,'POST');sessionStorage.setItem('nt-conexion',d.agConectar);location.href=r.url;}
  else if(d.agDesconectar){if(!d.seguro){d.seguro='1';t.textContent='Sí, desconectar';return;}t.disabled=true;conf.conexiones=await pedir('/conexiones/'+d.agDesconectar,'DELETE');pintarConexiones();aviso('Cuenta desconectada.');}
 }catch(err){aviso(err.message,true);t.disabled=false;}
});
hub.addEventListener('submit',e=>{const f=e.target;if(!f.dataset.agForm)return;e.preventDefault();
 if(f.dataset.agForm==='horario'){const horario={};for(const d of f.querySelectorAll('[data-dia]')){const l=[...d.querySelectorAll('.ag-tramo')].map(x=>[...x.querySelectorAll('input')].map(i=>i.value.slice(0,5)));if(l.length)horario[d.dataset.dia]=l;}guardarAjustes(e.submitter,{horario,paso:Number(f.paso.value),zona:f.zona.value},'Horario guardado.');}
 else guardarAjustes(e.submitter,{slug:f.slug.value.trim().toLowerCase(),presentacion:f.presentacion.value,direccion:f.direccion.value,enlace:f.enlace.value,aviso:Number(f.aviso.value),horizonte:Number(f.horizonte.value),cancelar:Number(f.cancelar.value),activa:f.activa.checked},'Página guardada.');
});
if(document.querySelector('.office-rail nav'))montar();
// Vuelta de Mercado Pago o Google: /conectar/ dejó aquí el código de un solo uso.
{const v=sessionStorage.getItem('nt-conexion-vuelta'),p=sessionStorage.getItem('nt-conexion');if(v&&p){sessionStorage.removeItem('nt-conexion-vuelta');sessionStorage.removeItem('nt-conexion');abrirAgenda({vista:'conexiones'}).then(async()=>{const q=new URLSearchParams(v);if(!q.get('code')){aviso('No se completó la conexión. Puedes intentarlo de nuevo.',true);return;}aviso('Conectando…');try{conf.conexiones=await pedir(`/conexiones/${p}/terminar`,'POST',{codigo:q.get('code'),estado:q.get('state')});pintarConexiones();aviso('Cuenta conectada.');}catch(e){aviso(e.message,true);}});}}
