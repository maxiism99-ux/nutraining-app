// Recorrido de entrada: tarjetas cortas que señalan cada zona. En la consulta de ejemplo sale una vez por navegador
// (ahí no se guardan cambios); en una cuenta nueva reemplaza la bienvenida y se recuerda en la cuenta.
import {icon} from './icons.js';
const PASOS={
 profesional:[
  ['[data-nt-page=home]','layout-grid','Inicio','Aquí ves tu día: las citas, los mensajes, los pagos vencidos y las pautas por vencer.'],
  ['[data-nt-page=people]','users','Alumnos','Todas tus personas en un lugar. Entra a una para ver su ficha completa.'],
  ['[data-nt-hub=alumnos]','key-round','Accesos','Invita a tus alumnos a la app y revisa quién ya entró.'],
  ['[data-tab=planner]','utensils','Evaluación y pauta','Registra las medidas, calcula y arma una pauta distinta para cada tipo de día.'],
  ['[data-nt-page=calendar]','calendar-days','Planificación','Organiza la semana de entrenamiento. Cada alumno ve solo lo que publicas.'],
  ['[data-nt-hub=agenda]','clock','Agenda','Tus horas, tus servicios y una página para que reserven solos.'],
  ['[data-nt-hub=consulta]','wallet','Mi consulta','Tus planes y cobros: quién está al día y quién tiene un pago pendiente.']
 ].map(([s,...r])=>['.office-rail nav '+s,...r]),
 // En el celular las secciones están en la barra de abajo.
 movil:[
  ['0','house','Inicio','Aquí ves tu día: las citas, los mensajes, los pagos vencidos y las pautas por vencer.'],
  ['1','users','Alumnos','Todas tus personas en un lugar. Entra a una para ver su ficha completa.'],
  ['2','utensils','Pauta','Registra las medidas, calcula y arma una pauta distinta para cada tipo de día.'],
  ['3','dumbbell','Entreno','Organiza la semana de entrenamiento. Cada alumno ve solo lo que publicas.'],
  ['mas','ellipsis','Más','Tu agenda, tus cobros, los accesos a la app y las demás secciones.']
 ].map(([s,...r])=>[`.nm-barra [data-nm="${s}"]`,...r]),
 alumno:[
  ['#al-tab-inicio','house','Tu día','La sesión, la pauta y la próxima cita, apenas entras.'],
  ['#al-tab-entreno','dumbbell','Tu entrenamiento','La semana completa, con videos. Al terminar, cuentas cómo te fue.'],
  ['#al-tab-nutricion','utensils','Tu pauta','Tus porciones según el día. Marca lo que comes y mira qué aporta cada alimento.'],
  ['#al-tab-controles','chart-line','Tu progreso','Tus controles y cómo cambian tus medidas con el tiempo.'],
  ['#al-tab-mensajes','message-circle','Mensajes','Escríbele a tu profesional sin salir de aquí.']
 ]};
const espera=ms=>new Promise(r=>setTimeout(r,ms)),visible=s=>{const e=document.querySelector(s);return e&&e.getClientRects().length?e:null;};
let abierto=false;
export async function recorrido(rol,alEmpezar){
 if(abierto)return;abierto=true;if(rol==='profesional'&&innerWidth<=760)rol='movil';
 // Espera a que la pantalla esté lista y a que no haya otra ventana abierta.
 for(let i=0;i<240&&(document.documentElement.classList.contains('nt-booting')||document.querySelector('dialog[open]')||!visible(PASOS[rol][0][0]));i++)await espera(500);
 // Algunas secciones del menú se agregan un poco después que el resto.
 for(let i=0;i<20&&PASOS[rol].some(p=>!visible(p[0]));i++)await espera(250);
 const pasos=PASOS[rol].filter(p=>visible(p[0]));if(pasos.length<2){abierto=false;return;}
 const d=document.createElement('dialog'),antes=document.activeElement;d.className='rc';d.setAttribute('aria-labelledby','rc-titulo');
 d.innerHTML='<span class="rc-foco" aria-hidden="true"></span><section class="rc-carta"></section>';document.body.append(d);
 const foco=d.firstChild,carta=d.lastChild;let n=0;
 const ubicar=()=>{const e=visible(pasos[n][0]);if(!e){foco.hidden=true;return;}foco.hidden=false;const r=e.getBoundingClientRect(),m=5;
  foco.style.cssText=`left:${Math.max(4,r.left-m)}px;top:${r.top-m}px;width:${Math.min(innerWidth-4,r.right+m)-Math.max(4,r.left-m)}px;height:${r.height+2*m}px`;
  const c=carta.getBoundingClientRect(),W=innerWidth,H=innerHeight,lado=rol==='profesional'&&r.right+24+c.width<W&&W>760;
  carta.style.left=(lado?r.right+24:Math.max(16,Math.min(W-c.width-16,r.left+r.width/2-c.width/2)))+'px';
  carta.style.top=Math.max(16,Math.min(H-c.height-16,lado?r.top+r.height/2-c.height/2:r.bottom+18+c.height<H?r.bottom+18:r.top-c.height-18))+'px';};
 const pintar=f=>{const [s,i,t,x]=pasos[n],fin=n===pasos.length-1;visible(s)?.scrollIntoView({block:'nearest',inline:'center'});
  carta.innerHTML=`<div class="rc-cab"><span class="rc-icono es-${n%3}">${icon(i,{size:22})}</span><p>${n+1} de ${pasos.length}</p><button type="button" data-rc="saltar">Saltar</button></div><div aria-live="polite"><h2 id="rc-titulo">${t}</h2><p>${x}</p></div><div class="rc-pie"><button type="button" class="nt-button subtle" data-rc="atras" ${n?'':'hidden'}>Atrás</button><button type="button" class="nt-button accent" data-rc="sigue">${fin?'Empezar':'Siguiente'}</button></div>`;
  ubicar();carta.querySelector(`[data-rc=${f}]:not([hidden])`)?.focus();if(!carta.contains(document.activeElement))carta.querySelector('[data-rc=sigue]').focus();};
 d.addEventListener('click',e=>{const q=e.target.closest('[data-rc]')?.dataset.rc;if(!q)return;if(q==='saltar'||q==='sigue'&&n===pasos.length-1)return d.close();n+=q==='sigue'?1:-1;pintar(q);});
 d.addEventListener('close',()=>{removeEventListener('resize',ubicar);removeEventListener('scroll',ubicar,true);d.remove();abierto=false;if(antes?.isConnected)antes.focus({preventScroll:true});});
 addEventListener('resize',ubicar);addEventListener('scroll',ubicar,true);d.showModal();pintar('sigue');
 // Se da por visto apenas aparece: recargar a la mitad no lo repite.
 alEmpezar?.();
}
export function recorridoDemo(rol){const k='nt-recorrido-demo-'+rol;try{if(localStorage.getItem(k))return;}catch{return;}return recorrido(rol,()=>{try{localStorage.setItem(k,'1');}catch{}});}
export const esDemo=()=>!!window.ntMirando||window.ntCuenta?.email==='demo@ejemplo.cl'||(document.documentElement.classList.contains('nt-alumno')&&/@ejemplo\.cl$/.test(window.ntCuenta?.email||''));
