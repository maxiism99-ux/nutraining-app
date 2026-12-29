// Plan de NuTraining: las tarjetas de precio de Configuración y la pantalla «Elige tu plan» al terminar la prueba.
import {icon} from './icons.js';
import {PLANES_NT,INCLUYE,pesosNT as pesos,planNT} from './planes-nt.js';
const WHATSAPP='56981435633',dia=iso=>new Date(iso).toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Santiago'});
export const recordado=()=>{try{const v=localStorage.getItem('nt-plan')||'';return planNT(v)?v:'';}catch{return '';}};
export const recordar=v=>{if(planNT(v))try{localStorage.setItem('nt-plan',v);}catch{}};
export function textoEstado(s){
 const p=planNT(s.plan)?.nombre.toLowerCase();
 if(s.estado==='cortesia')return ['Tienes acceso completo','Tu acceso no vence. No necesitas elegir un plan.'];
 if(s.estado==='prueba')return s.dias>0?[s.dias===1?'Te queda 1 día de prueba':`Te quedan ${s.dias} días de prueba`,`Tienes todo incluido hasta el ${dia(s.hasta)}.`]:['Tu prueba terminó','Elige un plan para seguir. Tus datos están guardados.'];
 if(s.estado==='activa')return s.acceso?[`Plan ${p||''} activo`,s.cancelable?`Se renueva cerca del ${dia(s.hasta)}.`:`Pagado hasta el ${dia(s.hasta)}.`]:['Tu plan venció','Renueva para seguir. Tus datos están guardados.'];
 return s.dias>0?['Plan cancelado',`Puedes usar NuTraining hasta el ${dia(s.hasta)}.`]:['Tu plan terminó','Elige un plan para volver. Tus datos están guardados.'];
}
export function tarjetasPlanes(s){
 const elegido=s.plan||recordado()||'trimestral',cerrado=s.estado==='cortesia'||s.cancelable;
 return `<ul class="pl-planes">${PLANES_NT.map(p=>`<li class="${p.id==='trimestral'?'es-destacado':''}${p.id===elegido?' es-elegido':''}"><h3>${p.nombre}${p.destacado?`<span>${p.destacado}</span>`:''}</h3><p class="pl-precio"><b>${pesos(p.porMes)}</b> al mes</p><p>${p.meses===1?p.cobro:`${pesos(p.total)} ${p.cada}`}</p><p class="pl-ahorro">${p.ahorro?`Ahorras ${p.ahorro}%`:'Cambias cuando quieras'}</p>${p.extra?`<p class="pl-extra">${icon('video',{size:16})}${p.extra}</p>`:''}${cerrado?'':`<button type="button" class="nt-button ${p.id==='trimestral'?'accent':'subtle'}" data-pl-elegir="${p.id}">Elegir ${p.nombre.toLowerCase()}</button>`}</li>`).join('')}</ul><p class="pl-aviso" role="status"></p>`;
}
export const incluidos=()=>`<ul class="pl-incluye">${INCLUYE.map(g=>`<li>${icon(g.icono,{size:18})}<span><b>${g.titulo}</b>${g.puntos.join('. ')}.</span></li>`).join('')}</ul>`;
// Con cobro en línea abre Mercado Pago; sin él, guarda la elección y ofrece terminar por WhatsApp.
export async function elegirPlan(id,aviso,boton){
 boton.disabled=true;aviso.textContent='Un momento…';aviso.classList.remove('es-error');
 try{const r=await fetch('/api/suscripcion/elegir',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({plan:id})}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo guardar tu elección. Intenta de nuevo.');
  if(d.url){location.href=d.url;return;}
  const p=planNT(id);aviso.innerHTML=`<b>Elegiste el plan ${p.nombre.toLowerCase()}, de ${pesos(p.total)}.</b> Por ahora lo activamos contigo: escríbenos y te enviamos los datos de pago.<a class="nt-button accent" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola, quiero activar el plan ${p.nombre.toLowerCase()} de NuTraining. Mi cuenta es ${window.ntCuenta?.email||''}.`)}" target="_blank" rel="noopener">${icon('message-circle',{size:18})}Activar por WhatsApp</a>`;
 }catch(e){aviso.textContent=e.message;aviso.classList.add('es-error');}
 boton.disabled=false;
}
// Pantalla completa cuando terminó la prueba o el plan.
export function pantallaPlan(caja,s,{salir,respaldo}){
 const [t,sub]=textoEstado(s);
 caja.innerHTML=`<main class="pl-pantalla"><div class="pl-cab"><h1>${t}</h1><p>${sub} Tus alumnos siguen viendo su plan mientras tanto.</p></div>${tarjetasPlanes(s)}<p class="pl-nota">Precios en pesos chilenos, con IVA incluido. Pacientes y alumnos sin límite.</p>${incluidos()}<div class="pl-pie"><button type="button" class="nt-button subtle" data-pl-revisar>${icon('refresh-cw',{size:18})}Ya pagué, revisar</button><button type="button" class="nt-button subtle" data-pl-respaldo>${icon('download',{size:18})}Descargar mi respaldo</button><button type="button" class="nt-button text" data-pl-salir>Salir</button></div></main>`;
 const aviso=caja.querySelector('.pl-aviso');
 caja.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.plElegir)return elegirPlan(b.dataset.plElegir,aviso,b);if('plSalir' in b.dataset)return salir();
  b.disabled=true;aviso.classList.remove('es-error');
  try{if('plRespaldo' in b.dataset){aviso.textContent='Preparando tu respaldo…';await respaldo();aviso.textContent='Tu respaldo se descargó.';}
   else{const r=await fetch('/api/suscripcion/verificar',{method:'POST'}),d=await r.json();if(d.suscripcion?.acceso){location.replace(location.pathname);return;}aviso.textContent='Aún no vemos el pago. Puede tardar unos minutos.';}}
  catch(x){aviso.textContent='No se pudo completar. Intenta de nuevo.';aviso.classList.add('es-error');}b.disabled=false;};
}
