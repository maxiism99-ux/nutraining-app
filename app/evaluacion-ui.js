// Evaluación corporal en la web: leer un informe de bioimpedancia con IA (si el plan lo permite), archivos adjuntos,
// mostrar la comparación al alumno e ir a los informes. Los valores leídos siempre se revisan antes de copiarse al control.
import {icon} from './icons.js';
import {today} from './program-model.js';
import {inbodyFields} from './anthropometry.js';
import {anthroExport,aplicarBioimpedancia} from './anthro-ui.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pedir=async(ruta,method='GET',body)=>{const r=await fetch('/api/evaluacion/'+ruta,{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo completar. Intenta de nuevo.');return d;};
const falla=e=>e instanceof TypeError?'No hay conexión. Intenta de nuevo.':e.message,larga=f=>new Date(f+'T12:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'});
const paciente=()=>anthroExport().patient;
let permiso=null,archivos=[],de='',aviso='',alerta='',ocupado=false,compartida={desde:'',hasta:''};

export async function preparar(f){
 const leer=b=>new Promise((ok,mal)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=()=>mal(new Error('No se pudo leer el archivo.'));r.readAsDataURL(b);});
 if(f.type==='application/pdf'){if(f.size>4e6)throw new Error('El PDF supera 4 MB. Sube una foto o solo la página de resultados.');return {mime:f.type,datos:await leer(f)};}
 if(!/^image\//.test(f.type))throw new Error('Sube una foto o un PDF.');
 const url=URL.createObjectURL(f);try{const im=new Image();im.src=url;await im.decode().catch(()=>{throw new Error('No se pudo abrir la foto. Prueba con JPG o PNG.');});
  const k=Math.min(1,2200/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);return {mime:'image/jpeg',datos:c.toDataURL('image/jpeg',.86).split(',')[1]};}finally{URL.revokeObjectURL(url);}
}
function pintar(){
 const c=document.getElementById('anthro-inbody-ia');if(!c)return;const p=paciente(),conIA=permiso?.permitido&&permiso.disponible,quedan=conIA?Math.max(0,permiso.limite-permiso.usadas):0;
 c.innerHTML=`<div class="ei">${conIA?`<p class="nd-nota">Sube la foto o el PDF y Claude, de Anthropic, copia los valores para que los revises. Si el informe muestra el nombre, tápalo antes. Quedan ${quedan} lecturas este mes.</p>`:''}<div class="ei-acciones">${conIA?`<label class="nt-button accent ${ocupado||!quedan?'es-inactivo':''}">${icon('camera',{size:18})}${ocupado?'Leyendo…':'Leer foto o PDF'}<input type="file" accept="image/*,application/pdf" class="sr-only" data-ei="leer" ${ocupado||!quedan?'disabled':''}></label>`:''}${p?`<label class="nt-button subtle">${icon('upload',{size:18})}Solo adjuntar el informe<input type="file" accept="image/*,application/pdf" class="sr-only" data-ei="adjuntar" ${ocupado?'disabled':''}></label>`:''}</div>
 ${aviso?`<p class="nd-nota" role="status">${esc(aviso)}</p>`:''}${alerta?`<p class="nd-aviso" role="alert">${icon('circle-alert',{size:16})}<span>${esc(alerta)}</span></p>`:''}
 ${archivos.length?`<ul class="ap-lista in-lista">${archivos.map(a=>`<li><span>${esc(a.titulo)}<small>${esc(larga(a.fecha))}</small></span><span class="in-fila"><button type="button" class="nt-button subtle" data-ei-abrir="${esc(a.id)}">Abrir</button><button type="button" class="nt-button icon" data-ei-borrar="${esc(a.id)}" aria-label="Borrar ${esc(a.titulo)}">${icon('trash-2',{size:18})}</button></span></li>`).join('')}</ul>`:''}</div>`;
}
async function cargar(){
 const p=paciente();const id=p?.id||'';if(id===de&&permiso)return;de=id;archivos=[];aviso='';alerta='';compartida={desde:'',hasta:''};
 const [x,a,s]=await Promise.all([permiso||pedir('inbody').catch(()=>null),id?pedir('archivos?paciente='+encodeURIComponent(id)).catch(()=>null):null,id?pedir('comparacion?paciente='+encodeURIComponent(id)).catch(()=>null):null]);
 permiso=x;if(de!==id)return;archivos=(a?.archivos||[]).filter(f=>f.tipo==='bioimpedancia');if(s)compartida=s;pintar();pintarCompartir();pintarBoton();
}
const adjuntar=async(id,a,fecha)=>{const r=await pedir('archivos','POST',{paciente:id,tipo:'bioimpedancia',titulo:'Informe de bioimpedancia',fecha,...a});if(de===id)archivos.unshift(r.archivo);};
// Cada valor se puede corregir o borrar antes de copiarlo. Los que no se leyeron quedan vacíos.
function revisar(d,a,id){
 const g=document.createElement('dialog');g.className='pr-dialogo ap-dialogo ei-dialogo';g.setAttribute('aria-labelledby','ei-titulo');
 g.innerHTML=`<div class="ap-cab"><div><h2 id="ei-titulo">Revisa los valores</h2><p>Compáralos con el informe. Corrige los que no coincidan.</p></div><button type="button" class="nt-button icon" data-ei-cerrar aria-label="Cerrar">${icon('x',{size:20})}</button></div><div class="ei-partes">${a.mime==='application/pdf'?`<div class="ei-vista in-visor"><div class="ei-hojas">Abriendo el PDF…</div></div>`:`<div class="ei-vista"><img src="data:${a.mime};base64,${a.datos}" alt="Informe subido"></div>`}<form><label>Equipo<input name="equipo" maxlength="120" value="${esc(d.equipo)}"></label>${inbodyFields.map(([k,n,u,min,max,dec])=>`<label>${esc(n)}${u?' · '+esc(u):''}<input name="${k}" type="number" min="${min}" max="${max}" step="${dec?1/10**dec:1}" value="${d.valores[k]??''}" placeholder="No se leyó"></label>`).join('')}${d.fecha?`<p class="nd-nota ei-ancho">Fecha del informe: ${esc(larga(d.fecha))}. Revisa que sea la del control.</p>`:''}${id?`<label class="pr-marca ei-ancho"><input type="checkbox" name="guardar" checked>Dejar el archivo adjunto al paciente</label>`:'<p class="nd-nota ei-ancho">El archivo no quedará adjunto: guarda primero la ficha del paciente.</p>'}<p role="alert" class="ei-ancho"></p><button class="nt-button accent ei-ancho">Copiar al control</button></form></div>`;
 let visor;g.addEventListener('click',e=>{if(e.target.closest('[data-ei-cerrar]'))g.close();});g.addEventListener('close',()=>{visor?.destroy();g.remove();});
 g.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,b=f.querySelector('.accent'),err=f.querySelector('[role=alert]'),v=Object.fromEntries(inbodyFields.map(([k])=>[k,f[k].value]).filter(x=>x[1]!==''));
  if(!Object.keys(v).length){err.textContent='Anota al menos un valor.';return;}if((paciente()?.id||'')!==id){err.textContent='Cambiaste de paciente. Cierra esta ventana y vuelve a subir el informe.';return;}
  b.disabled=true;aviso='Valores copiados. Guarda el control para conservarlos.';if(f.guardar?.checked)try{await adjuntar(id,a,d.fecha||today());aviso='Valores copiados y archivo adjunto. Guarda el control para conservarlos.';}catch(x){alerta='Los valores se copiaron, pero el archivo no quedó adjunto: '+falla(x);}
  aplicarBioimpedancia(v,f.equipo.value.trim());g.close();pintar();});
 document.body.append(g);g.showModal();const host=g.querySelector('.ei-hojas');if(host)import('./pdf-preview.js').then(m=>{visor=m.mountPdfPreview(host,Uint8Array.from(atob(a.datos),c=>c.charCodeAt(0)));return visor.ready;}).catch(()=>{host.textContent='No se pudo mostrar el PDF. Compáralo con tu copia.';});
}
function pintarCompartir(){const s=document.querySelector('[data-cc-compartir]');if(!s)return;const v=k=>document.querySelector(`[data-cc=${k}]`)?.value||'',d=v('desde'),h=v('hasta'),puesta=!!compartida.desde&&[compartida.desde,compartida.hasta].sort().join()===[d,h].sort().join();
 s.innerHTML=d&&h&&d!==h&&paciente()?`<button type="button" class="nt-button subtle" data-ei-compartir="${puesta?'no':'si'}" aria-pressed="${puesta}">${icon(puesta?'check':'smartphone',{size:18})}${puesta?'Visible en su app. Quitar':'Mostrar en su app'}</button>`:'';}
// Acceso directo a los informes desde la evaluación.
function pintarBoton(){const a=document.querySelector('#anthropometry .section-top .actions');if(!a)return;let b=a.querySelector('[data-informes-de]');const p=paciente();if(!p){b?.remove();return;}if(!b){b=document.createElement('button');b.type='button';b.className='nt-button subtle';b.innerHTML=icon('file-text',{size:18})+'Informes';a.prepend(b);}b.dataset.informesDe=p.id;b.dataset.nombre=p.name;}
document.addEventListener('anthro-comparacion',()=>{pintarCompartir();cargar();});
document.addEventListener('change',async e=>{const t=e.target,que=t.dataset?.ei;if(!que||!t.files?.[0])return;const f=t.files[0],id=paciente()?.id||'';ocupado=true;aviso=que==='leer'?'Leyendo el informe. Puede tardar un minuto.':'Subiendo el archivo…';alerta='';pintar();
 try{const a=await preparar(f);if(que==='adjuntar'){await adjuntar(id,a,today());aviso='Informe adjunto.';}else{const d=await pedir('inbody','POST',a);permiso.usadas++;aviso='';if((paciente()?.id||'')===id)revisar(d,a,id);else alerta='Cambiaste de paciente mientras se leía el informe, así que se descartó.';}}
 catch(x){aviso='';alerta=falla(x);if(que==='leer')permiso=await pedir('inbody').catch(()=>permiso);}
 ocupado=false;pintar();});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ei-abrir],[data-ei-borrar],[data-ei-compartir]');if(!b)return;const x=b.dataset,id=paciente()?.id;
 if(x.eiBorrar&&x.seguro!=='1'){x.seguro='1';b.classList.remove('icon');b.textContent='Borrar';return;}
 b.disabled=true;alerta='';
 try{if(x.eiAbrir){const a=await pedir('archivos/'+x.eiAbrir);if(a.mime==='application/pdf')(await import('./informes-ui.js')).verPdf(a.datos,a.titulo);else{const g=document.createElement('dialog');g.className='pr-dialogo ap-dialogo';g.setAttribute('aria-label',a.titulo);g.innerHTML=`<div class="ap-cab"><h2>${esc(a.titulo)}</h2><button type="button" class="nt-button icon" aria-label="Cerrar">${icon('x',{size:20})}</button></div><div class="ei-vista"><img src="data:${a.mime};base64,${a.datos}" alt="${esc(a.titulo)}"></div>`;g.querySelector('button').onclick=()=>g.close();g.addEventListener('close',()=>g.remove());document.body.append(g);g.showModal();}}
  else if(x.eiBorrar){await pedir('archivos/'+x.eiBorrar,'DELETE');archivos=archivos.filter(a=>a.id!==x.eiBorrar);pintar();}
  else{const v=k=>document.querySelector(`[data-cc=${k}]`).value;compartida=x.eiCompartir==='si'?await pedir('comparacion','PUT',{paciente:id,desde:v('desde'),hasta:v('hasta')}):await pedir('comparacion?paciente='+encodeURIComponent(id),'DELETE');pintarCompartir();document.querySelector('[data-ei-compartir]')?.focus();}}
 catch(err){alerta=falla(err);pintar();if(x.eiCompartir)b.textContent=alerta;}
 if(b.isConnected)b.disabled=false;});
cargar();
