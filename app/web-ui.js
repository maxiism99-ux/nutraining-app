// Versión web: barra superior con la cuenta, respaldo, importación y cerrar sesión.
import {programPatient,saveProgram} from './program-ui.js';
import {saveFile} from './file-download.js';
import {icon} from './icons.js';
async function flush(){if(window.nuTrainingProgramFlush)await window.nuTrainingProgramFlush();if(programPatient()||document.querySelector('[data-key="name"]')?.value.trim())await saveProgram({quiet:true});}
window.nuTrainingFlush=flush;
const notice=t=>{const n=document.querySelector('#notice');if(n)n.textContent=t;};
// Barra de cuenta compacta: «Alumnos» a la vista y lo demás (respaldo, importar, salir) en el menú de la cuenta.
const correo=window.ntCuenta?.email||'',esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bar=document.createElement('div');bar.className='desktop-bar nt-barra-cuenta';
bar.innerHTML=`<button id="nt-alumnos-abrir" class="nt-alumnos-boton" type="button">${icon('users',{size:16})}Alumnos<span class="nt-alumnos-pendientes" hidden></span></button>
<details class="nt-cuenta-menu"><summary aria-label="Tu cuenta: ${esc(correo)}"><span class="nt-cuenta-inicial" aria-hidden="true">${esc((correo[0]||'N').toUpperCase())}</span><span class="nt-cuenta-correo">${esc(correo)}</span>${icon('chevron-down',{size:16})}</summary>
<div class="nt-cuenta-lista"><p>Sesión iniciada como<b>${esc(correo)}</b></p>
<form class="nt-consulta-nombre" novalidate><label for="nt-consulta-nombre">Nombre de tu consulta <small>(lo ven tus alumnos)</small></label><div><input id="nt-consulta-nombre" maxlength="80" autocomplete="organization" placeholder="Ej.: Nutrición y Movimiento"><button type="submit">Guardar</button></div><span class="nt-consulta-aviso" role="status"></span></form>
<button id="desktop-backup" type="button">${icon('download',{size:16})}Crear respaldo</button>
<button id="desktop-import" type="button">${icon('upload',{size:16})}Importar respaldo</button>
<button id="nt-salir" type="button" class="nt-cuenta-salir">${icon('log-out',{size:16})}Cerrar sesión</button></div></details>`;
document.querySelector('main').prepend(bar);
// El botón de modo claro/oscuro se une a la barra de cuenta (una sola zona de controles arriba a la derecha).
const tema=document.getElementById('nt-theme-switch');if(tema)bar.append(tema);
const menu=bar.querySelector('.nt-cuenta-menu');
document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus();}});
menu.addEventListener('click',e=>{if(e.target.closest('.nt-cuenta-lista button'))menu.open=false;});

// Resumen de alumnos: en el botón (invitaciones pendientes) y en el Inicio.
let resumen=null;
async function cargarAlumnos(){try{const r=await fetch('/api/alumnos');if(!r.ok)return;const {alumnos}=await r.json();
 resumen={total:alumnos.length,activos:alumnos.filter(a=>a.activo).length,sinNada:alumnos.filter(a=>a.ve&&!a.ve.sesiones&&!a.ve.pauta).length};
 const n=resumen.total-resumen.activos,c=bar.querySelector('.nt-alumnos-pendientes');c.hidden=!n;c.textContent=n;c.title=n?n+(n===1?' invitación pendiente':' invitaciones pendientes'):'';
 pintarInicio();}catch{}}
function pintarInicio(){
 const panel=document.querySelector('.nt-home-grid');if(!panel||!resumen||panel.parentElement.querySelector('.nt-alumnos-inicio'))return;
 const {total,activos,sinNada}=resumen,pend=total-activos;
 const texto=!total?'Aún no das acceso a ningún alumno. Dales acceso para que vean su plan en el celular.'
  :`${activos} con cuenta activa${pend?` · ${pend} ${pend===1?'invitación pendiente':'invitaciones pendientes'}`:''}${sinNada?` · ${sinNada} sin nada publicado`:''}`;
 panel.insertAdjacentHTML('beforebegin',`<section class="nt-alumnos-inicio"><span class="nt-alumnos-inicio-icono" aria-hidden="true">${icon('users',{size:20})}</span><div><h2>Acceso de alumnos</h2><p>${texto}</p></div><button type="button" class="nt-button subtle" data-abrir-alumnos>${total?'Gestionar':'Dar acceso'}</button></section>`);
}
document.addEventListener('click',async e=>{if(e.target.closest('[data-abrir-alumnos]'))await abrirDialogo();});
new MutationObserver(()=>pintarInicio()).observe(document.querySelector('main'),{childList:true,subtree:true});
cargarAlumnos();
// Nombre de la consulta: se muestra a los alumnos («Plan de …»).
const formNombre=bar.querySelector('.nt-consulta-nombre'),campoNombre=formNombre.querySelector('input'),avisoNombre=formNombre.querySelector('.nt-consulta-aviso');
fetch('/api/cuenta').then(r=>r.ok?r.json():null).then(c=>{if(c?.organizacion?.name)campoNombre.value=c.organizacion.name;if(c?.organizacion?.role&&c.organizacion.role!=='owner')formNombre.hidden=true;}).catch(()=>{});
formNombre.addEventListener('click',e=>e.stopPropagation());
formNombre.addEventListener('submit',async e=>{e.preventDefault();const boton=formNombre.querySelector('button');boton.disabled=true;
 try{const r=await fetch('/api/cuenta',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({nombre:campoNombre.value})}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo guardar.');campoNombre.value=d.nombre;avisoNombre.textContent='Guardado. Tus alumnos ya lo ven.';avisoNombre.classList.remove('es-error');}
 catch(err){avisoNombre.textContent=err.message;avisoNombre.classList.add('es-error');}finally{boton.disabled=false;}});
const exportar=document.querySelector('#backup-export');if(exportar)exportar.textContent='Crear respaldo completo';
async function respaldo(){await flush();const r=await fetch('/api/desktop/backup'),data=await r.json();if(!r.ok)throw new Error(data.error||'No se pudo crear el respaldo.');await saveFile(new Blob([JSON.stringify(data)],{type:'application/json'}),'NuTraining_'+new Date().toISOString().slice(0,10)+'.nutraining');notice('Respaldo listo. Guárdalo en tu computador; puedes recuperarlo con «Importar respaldo».');}
for(const id of ['desktop-backup','backup-export']){const b=document.querySelector('#'+id);if(b)b.addEventListener('click',async e=>{e.stopImmediatePropagation();e.preventDefault();try{await respaldo();}catch(err){notice(err.message||'No se pudo crear el respaldo.');}},true);}
const archivo=document.createElement('input');archivo.type='file';archivo.accept='.nutraining,.json,application/json';archivo.hidden=true;document.body.append(archivo);
document.querySelector('#desktop-import').addEventListener('click',()=>{archivo.value='';archivo.click();});
archivo.addEventListener('change',async()=>{const f=archivo.files[0];if(!f)return;try{
 notice('Leyendo '+f.name+'…');try{await flush();}catch{}
 const texto=await f.text();try{JSON.parse(texto);}catch{throw new Error('Este archivo no es un respaldo válido de NuTraining.');}
 notice('Importando el respaldo…');
 const r=await fetch('/api/desktop/import',{method:'POST',headers:{'Content-Type':'application/json'},body:texto}),data=await r.json();
 if(!r.ok)throw new Error(data.error||'No se pudo importar.');
 if(data.alreadyImported){notice('Este respaldo ya estaba importado; no se duplicó nada.');return;}
 notice(`Importado: ${data.imported} persona(s). Actualizando…`);setTimeout(()=>location.reload(),800);
}catch(e){notice(e.message);}});
document.querySelector('#nt-salir').addEventListener('click',async()=>{try{await flush();}catch{}await window.ntSupabase.auth.signOut();});
async function abrirDialogo(){const {abrirAlumnos}=await import('./alumnos-ui.js');await abrirAlumnos();const d=document.getElementById('nt-alumnos');if(d&&!d.dataset.escucha){d.dataset.escucha='1';d.addEventListener('close',()=>{document.querySelector('.nt-alumnos-inicio')?.remove();cargarAlumnos();});}}
document.querySelector('#nt-alumnos-abrir').addEventListener('click',abrirDialogo);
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
  caja.innerHTML=v==='active'?`<span class="nt-pauta-vigente">${icon('circle-check',{size:16})}Vigente: tu alumno la ve</span>`
   :`<button type="button" class="primary" data-publicar-pauta>${icon('send',{size:16})}Publicar para el alumno</button><small>${v==='archived'?'Está archivada: el alumno no la ve.':'Está en borrador: el alumno aún no la ve.'}</small>`;};
 estadoPauta.addEventListener('change',pintar);setInterval(pintar,700);pintar();
 caja.addEventListener('click',e=>{if(!e.target.closest('[data-publicar-pauta]'))return;estadoPauta.value='active';estadoPauta.dispatchEvent(new Event('change',{bubbles:true}));pintar();document.querySelector('#program-save')?.click();});
}
