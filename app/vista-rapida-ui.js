// Vista rápida de un paciente (versión web, solo el profesional). Al tocar un nombre en Pacientes se abre
// un panel a la derecha con lo esencial: servicios, próximo control, su semana de entrenamiento, acceso de
// alumno, mensajes y cobros. La lista sigue a la vista: tocar otro nombre cambia el panel, y con ↑ ↓ se
// recorre la lista sin cerrar. Desde el panel se llega a la ficha, la planificación, la nutrición, los
// mensajes o los cobros de esa persona. Solo lee datos: no cambia nada por su cuenta.
import {icon} from './icons.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iniciales=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(p=>p[0]||'').join('').toUpperCase()||'?';
const pesos=new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0});
const dia=d=>d.toLocaleDateString('sv');
const deFecha=f=>{const [a,m,d]=String(f).slice(0,10).split('-').map(Number);return new Date(a,m-1,d);};
const fechaCorta=f=>f?deFecha(f).toLocaleDateString('es-CL',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,''):'';
const fechaLarga=f=>f?deFecha(f).toLocaleDateString('es-CL',{day:'numeric',month:'long'}):'';
const SERVICIO={nutrition:'Nutrición',training:'Entrenamiento',both:'Nutrición + Entrenamiento'};
const ESTADO={new:'Nuevo',active:'En seguimiento',paused:'En pausa',discharged:'Alta'};
const SESION={draft:'Borrador',published:'Publicada',completed:'Completada'};
const pedir=async ruta=>{const r=await fetch(ruta);const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo cargar.');return d;};

const panel=document.createElement('dialog');
panel.className='nt-vr';panel.setAttribute('aria-labelledby','nt-vr-titulo');
document.body.append(panel);
let actualId=null,cache=null,cacheHora=0,cacheDe=null,pasar=false,pedido=0;
const controlesDe=new Map(); // id -> lista de controles (del más antiguo al más nuevo)
document.addEventListener('patients-updated',()=>{controlesDe.clear();cache=null;});
async function controles(id){if(!controlesDe.has(id)){try{controlesDe.set(id,(await pedir('/api/anthro/patients/'+encodeURIComponent(id)+'/controls')).controls||[]);}catch{return null;}}return controlesDe.get(id);}
const sumarDias=(f,n)=>{const d=deFecha(f);d.setDate(d.getDate()+n);return dia(d);};

// Todo lo que muestra el panel sale de cuatro pedidos que ya usa la app. Se guardan 30 s para que
// recorrer la lista con ↑ ↓ sea instantáneo.
async function datos(forzar=false,id=actualId){
 if(cache&&cacheDe!==id)cache=null;if(!forzar&&cache&&Date.now()-cacheHora<30000)return cache;
 const [p,t,a,c,m]=await Promise.all([pedir('/api/anthro/patients'),pedir('/api/anthro/training?paciente='+encodeURIComponent(id||'')).catch(()=>null),pedir('/api/alumnos').catch(()=>({alumnos:[]})),pedir('/api/pagos').catch(()=>({pagos:[]})),pedir('/api/mensajes?resumen=1&fotos=0').catch(()=>({conversaciones:[]}))]);cacheDe=id;
 cache={pacientes:p.patients||[],entreno:t?.data||{profiles:[],programs:[],sessions:[]},alumnos:a.alumnos||[],pagos:c.pagos||[],conversaciones:m.conversaciones||[]};cacheHora=Date.now();
 return cache;
}

function cargando(nombre){
 panel.innerHTML=`<div class="nt-vr-cab"><span class="nt-vr-avatar" aria-hidden="true">${esc(iniciales(nombre))}</span><div><h2 id="nt-vr-titulo">${esc(nombre||'Alumno')}</h2><p>Cargando…</p></div>${cerrarBoton()}</div>
 <div class="nt-vr-cuerpo" aria-busy="true">${'<div class="nt-vr-esqueleto"></div>'.repeat(4)}</div>`;
}
const cerrarBoton=()=>`<button type="button" class="nt-vr-cerrar" data-vr="cerrar" aria-label="Cerrar vista rápida" title="Cerrar (Esc)">${icon('x',{size:20})}</button>`;

function pintar(id,d,ctl){
 const p=d.pacientes.find(x=>x.id===id);
 if(!p){panel.innerHTML=`<div class="nt-vr-cab"><div><h2 id="nt-vr-titulo">Alumno no disponible</h2><p>Puede que esté en la papelera.</p></div>${cerrarBoton()}</div>`;return;}
 const pf=d.entreno.profiles?.find(x=>x.id===id),servicio=pf?.service||'nutrition',ocultas=p.hiddenAreas||[];
 const entrena=servicio!=='nutrition'&&!ocultas.includes('training'),nutre=servicio!=='training'&&!ocultas.includes('nutrition');
 const hoy=dia(new Date()),lun=new Date();lun.setDate(lun.getDate()-((lun.getDay()+6)%7));const dom=new Date(lun);dom.setDate(lun.getDate()+6);
 const sesiones=(d.entreno.sessions||[]).filter(s=>s.patientId===id).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const semana=sesiones.filter(s=>s.date>=dia(lun)&&s.date<=dia(dom));
 const proxima=sesiones.find(s=>s.date>=hoy&&s.status!=='completed');
 const borradores=sesiones.filter(s=>s.status==='draft'&&s.date>=hoy).length;
 const programas=(d.entreno.programs||[]).filter(x=>x.patientId===id&&!x.archived);
 const alumno=d.alumnos.find(a=>a.patientId===id);
 const conv=d.conversaciones.find(c=>c.patientId===id);
 const cobros=d.pagos.filter(x=>x.patientId===id&&!x.pagado);
 const vencidos=cobros.filter(x=>x.vence<hoy),proximoCobro=cobros.filter(x=>x.vence>=hoy).sort((a,b)=>a.vence.localeCompare(b.vence))[0];
 const ultimoPago=d.pagos.filter(x=>x.patientId===id&&x.pagado).sort((a,b)=>b.pagado.localeCompare(a.pagado))[0];
 const dato=(t,v)=>`<div class="nt-vr-dato"><dt>${t}</dt><dd>${v}</dd></div>`;
 // Controles: el último con su cambio respecto del anterior comparable (mismo método), y el próximo editable aquí mismo.
 const lista=ctl||[],ult=lista.at(-1);
 const comp=(k,met)=>{if(!ult||!Number.isFinite(ult.result?.[k]))return null;for(let i=lista.length-2;i>=0;i--){const c=lista[i];if(!Number.isFinite(c.result?.[k]))continue;if(met&&c.result?.[met]!==ult.result?.[met])return null;return c;}return null;};
 const cifra=(k,u,met)=>{const v=ult?.result?.[k];if(!Number.isFinite(v))return '';const r=comp(k,met),c=r?Math.round((v-r.result[k])*10)/10:null;
  return `<li><span>${{weight:'Peso',fatPct:'Grasa',muscle:'Músculo',waist:'Cintura'}[k]}</span><strong>${v.toLocaleString('es-CL',{maximumFractionDigits:1})} ${u}</strong><small>${c===null?'—':c===0?'sin cambio':(c>0?'+':'−')+Math.abs(c).toLocaleString('es-CL',{maximumFractionDigits:1})+' '+(u==='%'?'pp':u)}</small></li>`;};
 const bloqueControles=nutre||lista.length?`<section class="nt-vr-bloque" aria-labelledby="nt-vr-ctl"><div class="nt-vr-bloque-cab"><h3 id="nt-vr-ctl">Controles</h3>${lista.length?`<span class="nt-vr-pista">${lista.length} ${lista.length===1?'registrado':'registrados'}</span>`:''}</div>
   ${ctl===null?'<p class="nt-vr-vacio">No se pudieron cargar los controles.</p>':ult?`<p class="nt-vr-ctl-ult">Último: <b>${esc(fechaLarga(ult.date))}</b>${ult.result?.fatMethod?` · <span>${esc(String(ult.result.fatMethod).split(' ·')[0])}</span>`:''}</p><ul class="nt-vr-cifras">${cifra('weight','kg')}${cifra('fatPct','%','fatMethod')}${cifra('muscle','kg','muscleMethod')}${cifra('waist','cm')}</ul>`:'<p class="nt-vr-vacio">Aún sin controles.</p>'}
   <div data-vr-vigencia></div><div data-vr-cita></div>
   <form class="nt-vr-proximo" data-vr-proximo novalidate><label for="nt-vr-fecha">Próximo control</label><div class="nt-vr-proximo-fila"><input id="nt-vr-fecha" type="date" value="${esc(p.nextControl||'')}"><button type="submit" class="nt-vr-accion">Guardar</button></div>
    <div class="nt-vr-atajos" role="group" aria-label="Agendar en">${[[14,'+2 semanas'],[28,'+4 semanas'],[42,'+6 semanas'],[56,'+8 semanas']].map(([n,t])=>`<button type="button" data-vr-en="${n}">${t}</button>`).join('')}</div><p class="nt-vr-aviso" role="status"></p></form>
   ${nutre?`<button type="button" class="nt-vr-accion nt-vr-nuevo" data-vr="nuevo-control">${icon('plus',{size:16})}<span>Registrar control</span></button>`:''}
  </section>`:'';
 const accion=(texto,ic,attrs,clase='')=>`<button type="button" class="nt-vr-accion ${clase}" ${attrs}>${icon(ic,{size:16})}<span>${texto}</span></button>`;
 const sesionFila=s=>`<li class="${s.date===hoy?'es-hoy':''}"><span class="nt-vr-fecha">${esc(fechaCorta(s.date))}</span><span class="nt-vr-sesion">${esc(s.title||'Sesión')}${s.type?`<small>${esc(s.type)}${s.duration?' · '+esc(s.duration)+' min':''}</small>`:''}</span><span class="nt-vr-estado es-${esc(s.status)}">${SESION[s.status]||esc(s.status)}</span></li>`;

 panel.innerHTML=`<div class="nt-vr-cab">
  <span class="nt-vr-avatar" aria-hidden="true">${esc(iniciales(p.name))}</span>
  <div><h2 id="nt-vr-titulo">${esc(p.name)}</h2><p>${esc(ESTADO[p.status]||'Alumno')}${p.code?' · '+esc(p.code):''}</p></div>
  ${cerrarBoton()}
 </div>
 <div class="nt-vr-cuerpo">
  <div class="nt-vr-rapidas" role="group" aria-label="Ir a">
   ${entrena?accion('Planificar','calendar-days','data-vr="planificar"'):''}
   ${nutre?accion('Nutrición','utensils','data-vr="nutricion"'):''}
   ${alumno?.activo?accion('Escribirle','message-circle','data-vr="mensajes"'):accion(alumno?'Ver acceso':'Dar acceso','key-round','data-vr="acceso"')}
   ${accion('Editar ficha','pencil','data-vr="ficha"')}
  </div>
  <dl class="nt-vr-datos">
   ${dato('Servicios',`<span class="nt-service is-${esc(servicio)}">${SERVICIO[servicio]}</span>`)}
   ${dato('Programa',programas.length?esc(programas.map(x=>x.name).join(', ')):'<span class="nt-vr-vacio">Sin programa</span>')}
   ${dato('Acceso de alumno',alumno?(alumno.activo?'Cuenta activa':'Invitado, sin activar'):'<span class="nt-vr-vacio">Sin acceso</span>')}
  </dl>
  ${bloqueControles}
  ${entrena?`<section class="nt-vr-bloque" aria-labelledby="nt-vr-semana"><div class="nt-vr-bloque-cab"><h3 id="nt-vr-semana">Esta semana</h3>${borradores?`<span class="nt-vr-pista">${borradores} ${borradores===1?'sesión':'sesiones'} en borrador</span>`:''}</div>
   ${semana.length?`<ol class="nt-vr-sesiones">${semana.map(sesionFila).join('')}</ol>`:`<p class="nt-vr-vacio">No tiene sesiones esta semana.${proxima?' La próxima es el '+esc(fechaCorta(proxima.date))+'.':''}</p>`}
  </section><div data-vr-deporte></div>`:''}
  <button type="button" class="nt-vr-accion nt-vr-nuevo" data-informes-de="${esc(id)}" data-nombre="${esc(p.name)}">${icon('file-text',{size:16})}<span>Informes y exámenes</span></button>
  ${alumno?`<button type="button" class="nt-vr-accion nt-vr-nuevo" data-registros-de="${esc(id)}" data-nombre="${esc(p.name)}">${icon('smartphone',{size:16})}<span>Lo que registró en su app</span></button>`:''}
  ${conv&&conv.mensajes?.length?`<section class="nt-vr-bloque" aria-labelledby="nt-vr-msj"><div class="nt-vr-bloque-cab"><h3 id="nt-vr-msj">Último mensaje</h3>${conv.noLeidos?`<span class="nt-vr-insignia">${conv.noLeidos} sin leer</span>`:''}</div>
   <button type="button" class="nt-vr-mensaje" data-vr="mensajes"><span>${esc(String(conv.mensajes[0]?.texto||'').slice(0,140))}</span><small>${conv.mensajes[0]?.autor==='alumno'?esc(p.name.split(' ')[0]):'Tú'}</small></button></section>`:''}
  <section class="nt-vr-bloque" aria-labelledby="nt-vr-cobros"><div class="nt-vr-bloque-cab"><h3 id="nt-vr-cobros">Cobros</h3>${d.pagos.some(x=>x.patientId===id)?`<button type="button" class="nt-vr-enlace" data-vr="cobros">Ver todos</button>`:''}</div>
   ${vencidos.length?`<p class="nt-vr-cobro es-alerta">${icon('circle-alert',{size:16})}<span><b>${pesos.format(vencidos.reduce((s,x)=>s+x.monto,0))}</b> vencido · ${vencidos.length} ${vencidos.length===1?'cobro':'cobros'}</span></p>`:''}
   ${proximoCobro?`<p class="nt-vr-cobro">${icon('clock',{size:16})}<span>Próximo: <b>${pesos.format(proximoCobro.monto)}</b> el ${esc(fechaLarga(proximoCobro.vence))}</span></p>`:''}
   ${ultimoPago?`<p class="nt-vr-cobro">${icon('circle-check',{size:16})}<span>Último pago: ${pesos.format(ultimoPago.monto)} el ${esc(fechaLarga(ultimoPago.pagado))}</span></p>`:''}
   ${!cobros.length&&!ultimoPago?'<p class="nt-vr-vacio">Sin cobros registrados.</p>':''}
  </section>
  ${p.notes?`<section class="nt-vr-bloque"><h3>Notas</h3><p class="nt-vr-notas">${esc(p.notes)}</p></section>`:''}
 </div>
 <p class="nt-vr-pie"><kbd>↑</kbd><kbd>↓</kbd> otro alumno · <kbd>Esc</kbd> cerrar</p>`;
}

const filas=()=>[...document.querySelectorAll('.nt-personas .nt-person-link[data-nt="profile"]')];
function marcar(){filas().forEach(b=>{const tr=b.closest('tr');tr?.classList.toggle('nt-vr-activa',b.dataset.id===actualId&&panel.open);b.setAttribute('aria-expanded',String(b.dataset.id===actualId&&panel.open));});}

export async function abrirVistaRapida(id,nombre=''){
 const n=++pedido;actualId=id;
 const ancho=matchMedia('(min-width: 861px)').matches;
 if(!panel.open){if(ancho){const barra=document.querySelector('.desktop-bar');const borde=barra?Math.max(0,Math.round(barra.getBoundingClientRect().bottom)):0;panel.style.setProperty('--nt-vr-top',borde+'px');}ancho?panel.show():panel.showModal();document.documentElement.classList.add('nt-vr-abierta');}
 marcar();
 if(!cache||Date.now()-cacheHora>=30000)cargando(nombre);
 try{const [d,ctl]=await Promise.all([datos(),controles(id)]);if(n!==pedido)return;pintar(id,d,ctl);vigenciaPlan(id);proximaCita(id);const hueco=panel.querySelector('[data-vr-deporte]');if(hueco)import('./deporte-ui.js').then(m=>m.resumenDeporte(id,d.entreno)).then(h=>{if(n===pedido&&hueco.isConnected)hueco.innerHTML=h;}).catch(()=>{});}
 catch(e){if(n!==pedido)return;panel.querySelector('.nt-vr-cuerpo').innerHTML=`<div class="nt-vr-error" role="alert"><p>${esc(e.message||'No se pudo cargar.')}</p><button type="button" class="nt-vr-accion" data-vr="reintentar">${icon('refresh-cw',{size:16})}<span>Reintentar</span></button></div>`;}
 if(ancho)panel.querySelector('.nt-vr-cerrar')?.focus({preventScroll:true});
}
// Días que le quedan al plan vigente, contados hasta el próximo control.
async function vigenciaPlan(id){const h=panel.querySelector('[data-vr-vigencia]');if(!h)return;try{const [d,m]=await Promise.all([pedir('/api/informes/vigencia?paciente='+encodeURIComponent(id)),import('./informes-ui.js')]);if(actualId===id&&h.isConnected)h.innerHTML=m.barraVigencia(d.desde,d.control);}catch{}}
// Próxima cita de la agenda y acceso directo para agendar otra.
async function proximaCita(id){const h=panel.querySelector('[data-vr-cita]');if(!h)return;try{const c=(await pedir('/api/agenda/paciente?id='+encodeURIComponent(id))).citas[0];if(actualId!==id||!h.isConnected)return;h.innerHTML=`<p class="nt-vr-ctl-ult">${c?`Próxima cita: <b>${esc(fechaLarga(c.fecha))}, ${esc(c.hora)}</b> · <span>${esc(c.servicio)}</span>`:'Sin citas agendadas.'}</p><button type="button" class="nt-vr-accion" data-vr="agendar">${icon('calendar-days',{size:16})}<span>Agendar cita</span></button>`;}catch{}}
function cerrar(){if(!panel.open)return;panel.close();}
panel.addEventListener('close',()=>{document.documentElement.classList.remove('nt-vr-abierta');const b=filas().find(x=>x.dataset.id===actualId);marcar();b?.focus({preventScroll:true});});

function mover(paso){const l=filas();if(!l.length)return;let i=l.findIndex(b=>b.dataset.id===actualId);i=Math.max(0,Math.min(l.length-1,i+paso));const b=l[i];b.scrollIntoView({block:'nearest'});abrirVistaRapida(b.dataset.id,b.querySelector('strong')?.textContent||'');}

// Tocar el nombre abre la vista rápida en vez de la edición; «Editar ficha» sigue disponible en el panel.
document.addEventListener('click',e=>{
 if(pasar)return;
 const b=e.target.closest('.nt-personas .nt-person-link[data-nt="profile"]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(panel.open&&actualId===b.dataset.id){cerrar();return;}
 abrirVistaRapida(b.dataset.id,b.querySelector('strong')?.textContent||'');
},true);

panel.addEventListener('click',async e=>{
 if(e.target===panel){cerrar();return;}
 const t=e.target.closest('[data-vr]');if(!t)return;const id=actualId,que=t.dataset.vr;
 if(que==='cerrar'){cerrar();return;}
 if(que==='reintentar'){cache=null;abrirVistaRapida(id);return;}
 cerrar();
 if(que==='ficha'){const link=filas().find(x=>x.dataset.id===id);if(link){pasar=true;try{link.click();}finally{pasar=false;}}return;}
 if(que==='planificar'||que==='nutricion'){(await import('./alumnos-ui.js')).ir(que==='planificar'?'entrenamiento':'nutricion',id);return;}
 if(que==='mensajes'){(await import('./mensajes-ui.js')).abrirMensajes(id);return;}
 if(que==='acceso'){(await import('./alumnos-ui.js')).darAccesoA(id);return;}
 if(que==='nuevo-control'){const m=await import('./alumnos-ui.js');await m.ir('nutricion',id);for(let i=0;i<30;i++){const b=document.querySelector('[data-flow="anthro"]');if(b&&b.offsetParent){b.click();setTimeout(()=>document.getElementById('anthro-new-control')?.click(),250);break;}await new Promise(r=>setTimeout(r,100));}return;}
 if(que==='agendar'){document.dispatchEvent(new CustomEvent('nt-abrir-agenda',{detail:{nueva:id}}));return;}
 if(que==='cobros'){document.dispatchEvent(new CustomEvent('nt-abrir-consulta',{detail:{cobrosDe:id}}));}
});
// Agendar el próximo control desde el panel (el mismo dato que se edita en la ficha del paciente).
panel.addEventListener('click',e=>{const b=e.target.closest('[data-vr-en]');if(!b)return;const f=panel.querySelector('#nt-vr-fecha');f.value=sumarDias(dia(new Date()),Number(b.dataset.vrEn));panel.querySelector('[data-vr-proximo]').requestSubmit();});
panel.addEventListener('submit',async e=>{
 const f=e.target.closest('[data-vr-proximo]');if(!f)return;e.preventDefault();
 const id=actualId,valor=f.querySelector('input').value,aviso=f.querySelector('.nt-vr-aviso'),boton=f.querySelector('button[type=submit]');
 boton.disabled=true;aviso.className='nt-vr-aviso';aviso.textContent='Guardando…';
 try{const r=await fetch('/api/anthro/patients/'+encodeURIComponent(id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({nextControl:valor||null})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo guardar la fecha.');
  const p=cache?.pacientes.find(x=>x.id===id);if(p)p.nextControl=valor||null;
  vigenciaPlan(id);aviso.textContent=valor?'Listo: próximo control el '+fechaLarga(valor)+'.':'Fecha quitada.';
  // La lista de Pacientes muestra la fecha: se actualiza sin cerrar el panel.
  document.querySelector('[data-nt="reload"]')?.click();
 }catch(err){aviso.className='nt-vr-aviso es-alerta';aviso.textContent=err.message;}
 finally{boton.disabled=false;}
});
panel.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();cerrar();return;}
 if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
 if(e.key==='ArrowDown'||e.key==='j'){e.preventDefault();mover(1);}
 else if(e.key==='ArrowUp'||e.key==='k'){e.preventDefault();mover(-1);}
});
// Con el panel abierto, ↑ ↓ también funcionan con el foco en la lista.
document.addEventListener('keydown',e=>{
 if(!panel.open||panel.contains(e.target)||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
 if(e.key==='Escape'&&!document.querySelector('dialog[open]:not(.nt-vr)')){cerrar();return;}
 if(!e.target.closest?.('.nt-personas'))return;
 if(e.key==='ArrowDown'){e.preventDefault();mover(1);}else if(e.key==='ArrowUp'){e.preventDefault();mover(-1);}
});
// Si la lista se vuelve a pintar (búsqueda, cambio de sección) o se cambian datos, el panel se ajusta.
new MutationObserver(()=>{if(!panel.open)return;if(!filas().length){cerrar();return;}marcar();}).observe(document.querySelector('main')||document.body,{childList:true,subtree:true});
for(const ev of ['nt-alumnos-cambio','nt-pagos-cambio','nt-mensajes-cambio'])document.addEventListener(ev,()=>{cache=null;});
