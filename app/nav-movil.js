// Celular: las secciones se eligen con el pulgar. Una barra fija abajo lleva a lo de todos los días y «Más»
// sube una hoja con el resto, por área. Los botones del menú lateral siguen siendo el motor (permisos,
// historial y sección activa): aquí solo se tocan. En Administración la misma barra muestra sus secciones.
import {icon} from './icons.js';
const raiz=document.documentElement,menu=document.querySelector('.office-rail nav'),quieta=matchMedia('(prefers-reduced-motion: reduce)');
const PRO=[['[data-nt-page=home]','Inicio','house'],['[data-nt-page=people]','Alumnos','users'],['[data-tab=planner]','Pauta','utensils'],['[data-nt-page=calendar]','Entreno','dumbbell']];
const ADMIN=[['[data-gs-vista=resumen]','Resumen','layout-grid'],['[data-gs-vista=profesionales]','Cuentas','users'],['[data-gs-vista=alumnos]','Alumnos','graduation-cap'],['[data-gs-vista=mensajes]','Mensajes','messages-square']];
const enAdmin=()=>raiz.dataset.ntHub==='admin',admin=()=>document.getElementById('nt-admin'),origen=()=>enAdmin()?admin():menu,fijas=()=>enAdmin()?ADMIN:PRO;
const nombre=b=>(b.querySelector('.nt-nav-txt')||b.querySelector('span')||b).textContent.trim();
// «Oculto» por permisos o por modo de trabajo, sin contar que en el celular el menú entero no se dibuja.
export const disponible=b=>!b.hidden&&getComputedStyle(b).display!=='none';
function activo(){
 if(enAdmin())return admin()?.querySelector('[data-gs-vista][aria-selected=true]');
 const h=raiz.dataset.ntHub;return h&&menu.querySelector(`[data-nt-hub="${h}"]`)||menu.querySelector('button.active')||menu.querySelector('button[aria-current]');
}
const barra=document.createElement('nav');barra.className='nm-barra';barra.setAttribute('aria-label','Secciones');
const titulo=document.createElement('span');titulo.className='nm-titulo';titulo.setAttribute('aria-hidden','true');
let dibujada='';
function dibujar(){
 const cual=enAdmin()?'admin':'pro';if(cual===dibujada)return;dibujada=cual;
 barra.innerHTML='<span class="nm-fondo" aria-hidden="true"></span>'+fijas().map(([s,t,i],n)=>`<button type="button" data-nm="${n}">${icon(i,{size:22})}<span>${t}</span><b class="nm-n" hidden></b></button>`).join('')+`<button type="button" data-nm="mas" aria-haspopup="dialog" aria-expanded="false">${icon('ellipsis',{size:22})}<span>Más</span><b class="nm-n" hidden></b></button>`;
}
let pedido=0;
function marcar(){
 pedido=0;dibujar();const a=activo(),f=fijas(),meals=a?.dataset.tab==='meals';
 let n=meals?2:f.findIndex(([s])=>a?.matches(s));if(n<0)n=4;
 barra.style.setProperty('--nm',n);
 barra.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('es-activa',i===n);if(i===n)b.setAttribute('aria-current',i===4?'true':'page');else b.removeAttribute('aria-current');});
 const t=a?nombre(a):'';titulo.textContent=t;barra.querySelector('[data-nm=mas]').setAttribute('aria-label',n===4&&t?`Más secciones. Estás en ${t}`:'Más secciones');
 // Avisos: en su botón si está en la barra; si no, en «Más».
 const cuenta=x=>{const c=x?.querySelector('.nt-nav-n,.gs-pestana-n');return c&&!c.hidden?Number(c.textContent)||0:0;};
 const pon=(b,v)=>{const c=b.querySelector('.nm-n');c.hidden=!v;c.textContent=v>99?'99+':v||'';};
 const dentro=f.map(([s])=>origen().querySelector(s));dentro.forEach((x,i)=>pon(barra.querySelector(`[data-nm="${i}"]`),cuenta(x)));
 pon(barra.querySelector('[data-nm=mas]'),resto().reduce((s,g)=>s+g.botones.reduce((q,b)=>q+cuenta(b),0),0));
}
const pedir=()=>{if(!pedido)pedido=requestAnimationFrame(marcar);};
// El resto de las secciones, agrupadas como en el menú del computador.
function resto(){
 if(enAdmin())return [{t:'Administración',c:'',botones:[...admin().querySelectorAll('[data-gs-vista]')].filter(b=>!ADMIN.some(([s])=>b.matches(s)))}];
 const g=[{t:'Consulta',c:'es-tierra',botones:[]}],cuenta={t:'Cuenta',c:'',botones:[]};
 for(const e of menu.children){
  if(e.matches('.nt-nav-caption')){const t=e.textContent.trim();g.push({t,c:t==='Nutrición'?'es-oliva':'es-azul',botones:[]});continue;}
  if(!e.matches('button')||PRO.some(([s])=>e.matches(s))||!disponible(e))continue;
  (e.matches('[data-nt-hub=config],[data-nt-hub=admin]')?cuenta:g.at(-1)).botones.push(e);
 }
 return [...g,cuenta].filter(x=>x.botones.length);
}
// ---------- hoja «Más» ----------
const hoja=document.createElement('dialog');hoja.className='nm-hoja';hoja.setAttribute('aria-labelledby','nm-hoja-t');hoja.tabIndex=-1;
let lista=[];
const oscuro=()=>raiz.dataset.theme==='dark';
function llenar(){
 lista=[];const a=activo(),cel=(ic,t,at,n='')=>`<button type="button" class="nm-celda" ${at}><i aria-hidden="true">${ic}</i><span>${t}</span>${n?`<b class="nm-n">${n}</b>`:''}</button>`;
 const extra=enAdmin()?cel(icon('undo-2',{size:22}),'Volver a mi consulta','data-nm-volver'):'';
 const tema=()=>cel(icon(oscuro()?'sun':'moon',{size:22}),oscuro()?'Modo claro':'Modo oscuro','data-nm-tema');
 const grupos=resto();
 hoja.innerHTML=`<div class="nm-hoja-cab"><span class="nm-asa" aria-hidden="true"></span><h2 id="nm-hoja-t">Secciones</h2><button type="button" class="nm-cerrar" aria-label="Cerrar">${icon('x',{size:20})}</button></div><div class="nm-hoja-cuerpo">
${enAdmin()?'':`<button type="button" class="nm-buscar">${icon('search',{size:20})}<span>Buscar alumno, pantalla o acción</span></button>`}
${grupos.map((g,i)=>`<section class="${g.c}"><h3>${g.t}</h3><div class="nm-celdas">${g.botones.map(b=>{const c=b.querySelector('.nt-nav-n,.gs-pestana-n');return cel(b.querySelector('svg')?.outerHTML||'',nombre(b),`data-nm-i="${lista.push(b)-1}"${b===a?' aria-current="page"':''}`,c&&!c.hidden?c.textContent:'');}).join('')}${i===grupos.length-1?extra+tema():''}</div></section>`).join('')}</div>`;
}
let saliendo=0;
function abrir(){
 if(hoja.open)return;llenar();hoja.classList.remove('nm-sale');hoja.style.removeProperty('--nm-y');hoja.showModal();hoja.focus({preventScroll:true});
 barra.querySelector('[data-nm=mas]').setAttribute('aria-expanded','true');
}
function cerrar(){
 if(!hoja.open||saliendo)return;if(quieta.matches){hoja.close();return;}
 hoja.classList.add('nm-sale');saliendo=setTimeout(()=>{saliendo=0;hoja.close();},240);
}
hoja.addEventListener('close',()=>{clearTimeout(saliendo);saliendo=0;hoja.classList.remove('nm-sale','nm-arrastra');barra.querySelector('[data-nm=mas]')?.setAttribute('aria-expanded','false');});
hoja.addEventListener('cancel',e=>{e.preventDefault();cerrar();});
hoja.addEventListener('click',async e=>{
 if(e.target===hoja||e.target.closest('.nm-cerrar'))return cerrar();
 const b=e.target.closest('button');if(!b)return;
 if('nmTema' in b.dataset){document.getElementById('nt-theme-switch')?.click();llenar();hoja.querySelector('[data-nm-tema]').focus({preventScroll:true});return;}
 if(b.matches('.nm-buscar')){hoja.close();(await import('./ir-a-ui.js')).abrirIrA();return;}
 cerrar();if('nmVolver' in b.dataset)menu.querySelector('[data-nt-page=home]').click();else if(b.dataset.nmI)ir(lista[b.dataset.nmI]);
});
// Deslizar hacia abajo desde la cabecera la cierra; si se suelta antes, vuelve a su lugar.
let y0=null,t0=0,dy=0;
hoja.addEventListener('pointerdown',e=>{if(!e.target.closest('.nm-hoja-cab')||e.target.closest('button'))return;y0=e.clientY;t0=e.timeStamp;dy=0;hoja.setPointerCapture(e.pointerId);hoja.classList.add('nm-arrastra');});
hoja.addEventListener('pointermove',e=>{if(y0===null)return;dy=Math.max(0,e.clientY-y0);hoja.style.setProperty('--nm-y',dy+'px');});
const soltar=e=>{if(y0===null)return;y0=null;hoja.classList.remove('nm-arrastra');if(e.type==='pointerup'&&(dy>90||dy>24&&dy/(e.timeStamp-t0)>.5))cerrar();else hoja.style.removeProperty('--nm-y');};
hoja.addEventListener('pointerup',soltar);hoja.addEventListener('pointercancel',soltar);
// ---------- barra ----------
function ir(b){
 // Tocar la sección en la que ya estás vuelve arriba, como en cualquier app.
 if(b===activo()){scrollTo({top:0,behavior:quieta.matches?'auto':'smooth'});return;}
 b?.click();scrollTo({top:0,behavior:'instant'});
}
barra.addEventListener('click',e=>{const b=e.target.closest('[data-nm]');if(!b)return;if(b.dataset.nm==='mas')abrir();else ir(origen().querySelector(fijas()[b.dataset.nm][0]));});
if(menu){
 document.body.append(barra,hoja);document.querySelector('.office-rail').append(titulo);
 new MutationObserver(pedir).observe(menu,{subtree:true,childList:true,attributes:true,attributeFilter:['class','aria-current','hidden']});
 new MutationObserver(pedir).observe(raiz,{attributes:true,attributeFilter:['data-nt-hub','data-sin-agenda']});
 document.addEventListener('nm-marcar',pedir);marcar();
 // Al bajar, la franja de arriba dice en qué sección estás.
 let bajo=false;addEventListener('scroll',()=>{const b=scrollY>90;if(b!==bajo){bajo=b;raiz.classList.toggle('nm-bajo',b);}},{passive:true});
 // Un menú «⋯» sin espacio sobre la barra se abre hacia arriba.
 document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('main details'))return;const l=[...d.children].find(x=>x.tagName!=='SUMMARY'&&getComputedStyle(x).position==='absolute');if(!l)return;l.classList.remove('nm-arriba');if(!d.open||!barra.getClientRects().length)return;
  const r=l.getBoundingClientRect(),s=d.querySelector('summary').getBoundingClientRect();if(r.bottom>barra.getBoundingClientRect().top-6&&s.top-r.height>70)l.classList.add('nm-arriba');},true);
 // Pasar a un ancho de computador con la hoja abierta la cierra.
 matchMedia('(max-width:760px)').addEventListener('change',e=>{if(!e.matches&&hoja.open)hoja.close();});
}
