// Acceso de alumnos (versión web, solo el profesional): da acceso por correo a la ficha de cada alumno,
// muestra quién ya activó su cuenta y arma el mensaje de invitación para enviarlo por el canal habitual.
import {icon} from './icons.js';

const ENLACE='https://nutraining.cl/app/?alumno';
// La invitación abre directo «Crear mi cuenta» en el acceso de alumnos.
const ENLACE_CREAR=ENLACE+'#crear';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pedir=async(ruta,opciones={})=>{const r=await fetch(ruta,{...opciones,headers:{'Content-Type':'application/json'}});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo completar.');return d;};
const invitacion=a=>`Hola ${String(a.nombre||'').split(' ')[0]}. Ya puedes ver tu plan de entrenamiento y alimentación en NuTraining.\n\n1. Entra a ${ENLACE_CREAR}\n2. Crea tu cuenta con este correo: ${a.email}\n3. Abre el correo de confirmación que te llega y listo.\n\nTus sesiones aparecen día por día, con el video de cada ejercicio, junto a tu pauta de alimentación. Todo se actualiza solo cuando yo hago un cambio.`;

const dialogo=document.createElement('dialog');dialogo.id='nt-alumnos';dialogo.className='nt-alumnos';dialogo.setAttribute('aria-labelledby','nt-alumnos-titulo');
dialogo.innerHTML=`<div class="nt-alumnos-cab"><div><span class="nt-alumnos-ceja">Entrenamiento</span><h2 id="nt-alumnos-titulo">Acceso de alumnos</h2></div><button type="button" class="nt-alumnos-cerrar" data-cerrar aria-label="Cerrar">${icon('x')}</button></div>
<p class="nt-alumnos-sub">Tu alumno entra en <b>nutraining.cl/app</b> con su correo y ve sus sesiones <b>Publicadas</b> y <b>Completadas</b> (con el video de cada ejercicio) y su plan de alimentación <b>Vigente</b>. Cada cambio que guardes le aparece al instante. Los borradores no los ve.</p>
<form class="nt-alumnos-form" novalidate>
 <div class="nt-alumnos-campo"><label for="nt-alumno-ficha">Ficha del alumno</label><select id="nt-alumno-ficha" required></select></div>
 <div class="nt-alumnos-campo"><label for="nt-alumno-correo">Correo del alumno</label><input id="nt-alumno-correo" type="email" autocomplete="off" placeholder="alumno@correo.cl" required></div>
 <button class="primary" type="submit">${icon('plus',{size:16})}Dar acceso</button>
</form>
<p class="nt-alumnos-aviso" role="status" aria-live="polite"></p>
<div class="nt-alumnos-lista"></div>`;
document.body.append(dialogo);
const $=s=>dialogo.querySelector(s);
const aviso=(t,error=false)=>{const p=$('.nt-alumnos-aviso');p.textContent=t;p.classList.toggle('es-error',error);};
let alumnos=[];
// Qué ve hoy el alumno, para saber si falta publicar algo antes de invitarlo.
const queVe=ve=>{if(!ve)return '';const s=ve.sesiones||0,partes=[];
 if(s)partes.push(s===1?'1 sesión':s+' sesiones');if(ve.pauta)partes.push('pauta vigente');
 return partes.length?'Ve: '+partes.join(' y '):'Aún no ve nada: publica una sesión o deja su plan de alimentación Vigente.';};

async function pintarLista(){
 const caja=$('.nt-alumnos-lista');
 try{alumnos=(await pedir('/api/alumnos')).alumnos;}catch(e){caja.innerHTML='';aviso(e.message,true);return;}
 caja.innerHTML=alumnos.length?`<table><thead><tr><th scope="col">Alumno</th><th scope="col">Estado</th><th scope="col"><span class="sr-only">Acciones</span></th></tr></thead><tbody>${alumnos.map(a=>`<tr>
  <td><strong>${esc(a.nombre)}</strong><span>${esc(a.email)}</span></td>
  <td>${a.activo?`<span class="nt-alumnos-estado es-activo">${icon('circle-check',{size:16})}Cuenta activa</span>`:`<span class="nt-alumnos-estado">${icon('clock',{size:16})}Falta que cree su cuenta</span>`}<span class="nt-alumnos-ve">${queVe(a.ve)}</span></td>
  <td class="nt-alumnos-acciones"><button type="button" class="quiet" data-copiar="${esc(a.id)}">${icon('copy',{size:16})}Copiar invitación</button><button type="button" class="nt-alumnos-quitar" data-quitar="${esc(a.id)}">Quitar acceso</button></td></tr>`).join('')}</tbody></table>`
  :'<p class="nt-alumnos-vacio">Aún no das acceso a ningún alumno.</p>';
}

async function pintarFichas(){
 const sel=$('#nt-alumno-ficha');
 try{const {patients}=await pedir('/api/anthro/patients');sel.innerHTML='<option value="">Elige una ficha</option>'+patients.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');}
 catch(e){sel.innerHTML='<option value="">No se pudieron cargar las fichas</option>';}
}

export async function abrirAlumnos(){aviso('');dialogo.showModal();await Promise.all([pintarFichas(),pintarLista()]);}

$('.nt-alumnos-form').addEventListener('submit',async e=>{
 e.preventDefault();
 const patientId=$('#nt-alumno-ficha').value,email=$('#nt-alumno-correo').value.trim(),boton=e.currentTarget.querySelector('button[type=submit]');
 if(!patientId){aviso('Elige la ficha del alumno.',true);$('#nt-alumno-ficha').focus();return;}
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){aviso('Escribe un correo válido.',true);$('#nt-alumno-correo').focus();return;}
 boton.disabled=true;
 try{const {alumno}=await pedir('/api/alumnos',{method:'POST',body:JSON.stringify({patientId,email})});$('#nt-alumno-correo').value='';await pintarLista();
  const a=alumnos.find(x=>x.id===alumno.id);
  aviso(a?.activo?'Listo: ya puede ver su semana.':'Acceso creado. Copia la invitación y envíasela a tu alumno.');
 }catch(err){aviso(err.message,true);}finally{boton.disabled=false;}
});
dialogo.addEventListener('click',async e=>{
 if(e.target===dialogo||e.target.closest('[data-cerrar]')){dialogo.close();return;}
 const copiar=e.target.closest('[data-copiar]'),quitar=e.target.closest('[data-quitar]');
 if(copiar){const a=alumnos.find(x=>x.id===copiar.dataset.copiar);if(!a)return;try{await navigator.clipboard.writeText(invitacion(a));aviso('Invitación copiada. Pégala en WhatsApp o en un correo para '+a.nombre+'.');}catch{aviso('No se pudo copiar. Envíale este enlace: '+ENLACE_CREAR+' y que cree su cuenta con '+a.email+'.');}}
 if(quitar){const a=alumnos.find(x=>x.id===quitar.dataset.quitar);if(!a)return;
  if(quitar.dataset.confirmar!=='1'){quitar.dataset.confirmar='1';quitar.textContent='Confirmar: quitar';aviso('Pulsa de nuevo para quitarle el acceso a '+a.nombre+'. Dejará de ver sus sesiones.');return;}
  quitar.disabled=true;try{await pedir('/api/alumnos/'+a.id,{method:'DELETE'});aviso('Acceso quitado. '+a.nombre+' ya no ve sus sesiones.');await pintarLista();}catch(err){aviso(err.message,true);quitar.disabled=false;}}
});
