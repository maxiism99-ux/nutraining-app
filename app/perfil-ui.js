// Mi perfil (profesional y alumno): nombre visible y foto; el profesional suma especialidad y una presentación corta.
// La foto se recorta en cuadrado y se reduce a 400 px en el navegador antes de subirla (queda en ~40-70 KB).
import {icon} from './icons.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iniciales=(nombre,correo)=>{const n=String(nombre||'').trim();if(n)return n.split(/\s+/).slice(0,2).map(p=>p[0]||'').join('').toUpperCase();return (String(correo||'N')[0]||'N').toUpperCase();};
const LADO=400;

// Círculo con la foto, o las iniciales si no hay foto. tam en px.
export function avatar(perfil,correo,tam=40,clase=''){
 const p=perfil||{};
 return p.foto?`<img class="nt-avatar ${clase}" src="${esc(p.foto)}" alt="" width="${tam}" height="${tam}" style="width:${tam}px;height:${tam}px">`
  :`<span class="nt-avatar nt-avatar-letras ${clase}" aria-hidden="true" style="width:${tam}px;height:${tam}px;font-size:${Math.round(tam*.38)}px">${esc(iniciales(p.nombre,correo))}</span>`;
}

async function reducir(archivo){
 if(!/^image\//.test(archivo.type))throw new Error('Elige una imagen (JPG, PNG o WebP).');
 if(archivo.size>15*1024*1024)throw new Error('La imagen pesa más de 15 MB. Prueba con otra.');
 let img;
 try{img=await createImageBitmap(archivo,{imageOrientation:'from-image'});}
 catch{img=await new Promise((ok,mal)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>mal(new Error('No se pudo leer la imagen. Prueba con otra.'));i.src=URL.createObjectURL(archivo);});}
 const w=img.width,h=img.height,lado=Math.min(w,h);
 const c=document.createElement('canvas');c.width=c.height=LADO;
 const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';
 ctx.drawImage(img,(w-lado)/2,(h-lado)/2,lado,lado,0,0,LADO,LADO);
 for(const q of [.86,.75,.6]){const url=c.toDataURL('image/jpeg',q);if(url.length<110000)return url;}
 throw new Error('No se pudo reducir la imagen. Prueba con otra.');
}

let dialogo=null,estado=null;
function crear(){
 dialogo=document.createElement('dialog');dialogo.className='nt-perfil';dialogo.setAttribute('aria-labelledby','nt-perfil-titulo');
 dialogo.innerHTML=`<form method="dialog" class="nt-perfil-form" novalidate>
 <div class="nt-perfil-cab"><h2 id="nt-perfil-titulo">Mi perfil</h2><button type="button" class="nt-perfil-cerrar" data-cerrar aria-label="Cerrar">${icon('x',{size:18})}</button></div>
 <div class="nt-perfil-foto">
  <div class="nt-perfil-vista"></div>
  <div class="nt-perfil-foto-acciones">
   <label class="nt-perfil-subir">${icon('upload',{size:16})}<span>Subir foto</span><input type="file" accept="image/*" class="sr-only"></label>
   <button type="button" class="nt-perfil-quitar" data-quitar>Quitar foto</button>
   <p class="nt-perfil-ayuda"></p>
  </div>
 </div>
 <div class="nt-perfil-campo"><label for="nt-perfil-nombre">Nombre visible</label><input id="nt-perfil-nombre" maxlength="80" autocomplete="name"></div>
 <div class="nt-perfil-campo" data-solo-pro><label for="nt-perfil-especialidad">Especialidad</label><input id="nt-perfil-especialidad" maxlength="80" placeholder="Ej.: Nutricionista deportiva"></div>
 <div class="nt-perfil-campo" data-solo-pro><label for="nt-perfil-bio">Presentación <small>(máximo 300 caracteres)</small></label><textarea id="nt-perfil-bio" maxlength="300" rows="3"></textarea></div>
 <label class="nt-perfil-conexion" data-solo-alumno><input type="checkbox" id="nt-perfil-conexion"><span><b>Mostrar cuándo estoy en línea</b><small>Tu profesional ve si estás usando la app o cuándo entraste por última vez. Nadie más lo ve.</small></span></label>
 <p class="nt-perfil-error" role="alert"></p>
 <div class="nt-perfil-pie"><button type="button" class="nt-perfil-secundario" data-cerrar>Cancelar</button><button type="submit" class="nt-perfil-guardar">Guardar perfil</button></div>
</form>`;
 document.body.append(dialogo);
 const $=s=>dialogo.querySelector(s),error=t=>{$('.nt-perfil-error').textContent=t||'';};
 dialogo.addEventListener('click',e=>{if(e.target===dialogo||e.target.closest('[data-cerrar]'))dialogo.close();
  if(e.target.closest('[data-quitar]')){estado.foto='';pintarFoto();}});
 $('input[type=file]').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;error('');
  $('.nt-perfil-ayuda').textContent='Preparando la foto…';
  try{estado.foto=await reducir(f);pintarFoto();}catch(err){error(err.message);pintarFoto();}});
 $('form').addEventListener('submit',async e=>{e.preventDefault();const b=$('.nt-perfil-guardar');b.disabled=true;error('');
  try{
   const cuerpo={nombre:$('#nt-perfil-nombre').value,foto:estado.foto,especialidad:$('#nt-perfil-especialidad').value,bio:$('#nt-perfil-bio').value,...(estado.rol==='alumno'?{mostrarConexion:$('#nt-perfil-conexion').checked}:{})};
   const r=await fetch('/api/perfil',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(cuerpo)}),d=await r.json().catch(()=>({}));
   if(!r.ok)throw new Error(d.error||'No se pudo guardar tu perfil.');
   if(window.ntCuenta)window.ntCuenta.perfil=d.perfil;
   document.dispatchEvent(new CustomEvent('nt-perfil-cambio',{detail:d.perfil}));
   dialogo.close();
  }catch(err){error(err.message);}finally{b.disabled=false;}
 });
}
function pintarFoto(){
 const $=s=>dialogo.querySelector(s);
 $('.nt-perfil-vista').innerHTML=avatar({foto:estado.foto,nombre:$('#nt-perfil-nombre').value},window.ntCuenta?.email,96);
 $('[data-quitar]').hidden=!estado.foto;
 $('.nt-perfil-subir span').textContent=estado.foto?'Cambiar foto':'Subir foto';
 $('.nt-perfil-ayuda').textContent=estado.rol==='alumno'?'La ve tu profesional.':'La ven tus clientes en su app.';
}

export async function abrirPerfil(){
 if(!dialogo)crear();
 const $=s=>dialogo.querySelector(s);
 const r=await fetch('/api/perfil'),d=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(d.error||'No se pudo abrir tu perfil.');
 const p=d.perfil||{};estado={rol:d.rol,foto:p.foto||''};
 $('#nt-perfil-nombre').value=p.nombre||'';$('#nt-perfil-especialidad').value=p.especialidad||'';$('#nt-perfil-bio').value=p.bio||'';
 for(const c of dialogo.querySelectorAll('[data-solo-pro]'))c.hidden=d.rol==='alumno';
 $('[data-solo-alumno]').hidden=d.rol!=='alumno';$('#nt-perfil-conexion').checked=p.mostrarConexion!==false;
 $('.nt-perfil-error').textContent='';pintarFoto();
 $('#nt-perfil-nombre').oninput=()=>{if(!estado.foto)pintarFoto();};
 dialogo.showModal();$('#nt-perfil-nombre').focus();
}
