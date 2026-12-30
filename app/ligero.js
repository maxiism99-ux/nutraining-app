// Pantallas más livianas: las acciones repetidas en filas y tarjetas pasan de palabra a ícono,
// con su nombre en un globo al pasar el cursor o al enfocarlas, y para lectores de pantalla.
// El texto del botón se conserva (oculto a la vista), así nada que busque el botón por su nombre se rompe.
import {icon} from './icons.js';

const ICONO={
 'Ficha':'contact','Planificar':'calendar-days','Nutrición':'apple','Quitar':'archive','Datos':'pencil','Historial':'history',
 'Editar':'pencil','Retirar':'archive','Actualizar':'refresh-cw','Papelera':'trash-2','Restaurar':'rotate-ccw',
 'Sumar entrenamiento':'plus','Sumar nutrición':'plus','Eliminar':'trash-2','Borrar':'trash-2','Borrar para siempre':'trash-2',
 'Duplicar':'copy','Descargar':'download','Imprimir':'printer','Ver video':'play','Abrir':'arrow-right','Ver':'eye','Añadir sesión':'plus'
};
// Dónde se compacta: acciones de filas, de tarjetas de lista y botones de herramientas.
const DONDE=[
 '.nt-table td button','#patients-table td button','.nt-exercise-card button','.nt-program-card .nt-actions button',
 '.nt-toolbar>button','.patient-toolbar>button','.database-heading button.quiet','.database-heading .nt-button.subtle',
 '.patient-lane button.quiet','.nt-alumnos-lista .nt-actions button','.nt-day .nt-add-day'
].join(',');

function compactar(b){
 if(b.querySelector(':scope>.nt-solo-icono-texto'))return;
 const n=b.textContent.replace(/\s+/g,' ').trim(),ic=ICONO[n];
 if(!ic){ // otro código le cambió el nombre a algo sin ícono: vuelve a ser botón con palabra
  if(b.dataset.ligero){b.classList.remove('nt-solo-icono');delete b.dataset.tip;delete b.dataset.ligero;if(b.dataset.ligeroAria){b.removeAttribute('aria-label');delete b.dataset.ligeroAria;}}
  return;}
 b.dataset.ligero=n;b.dataset.tip=n;
 if(!b.getAttribute('aria-label')||b.dataset.ligeroAria){b.setAttribute('aria-label',n);b.dataset.ligeroAria='1';}
 b.classList.add('nt-solo-icono');
 b.innerHTML=icon(ic,{size:16})+`<span class="nt-solo-icono-texto">${n.replace(/[<&]/g,c=>c==='<'?'&lt;':'&amp;')}</span>`;
}
// Barra de cuenta: los botones ya tienen ícono; su palabra se oculta y queda como globo.
function barra(){
 document.querySelectorAll('.nt-barra-cuenta .nt-alumnos-boton,.nt-barra-cuenta .nt-theme-switch').forEach(b=>{
  if(b.dataset.tip)return;
  const t=[...b.querySelectorAll('.nt-barra-texto')].map(x=>x.textContent.trim()).filter(Boolean)[0]||b.getAttribute('aria-label')||b.title;
  if(t){b.dataset.tip=t;if(b.title===''||b.title===t)b.removeAttribute('title');}
 });
}
function recorrer(raiz=document){
 raiz.querySelectorAll?.(DONDE).forEach(compactar);
 barra();
}

// Globo: uno solo para toda la página, en position:fixed para que ninguna tabla lo recorte.
const globo=document.createElement('div');globo.className='nt-globo';globo.setAttribute('role','tooltip');globo.hidden=true;
let espera=0,actual=null;
function mostrar(el){
 actual=el;clearTimeout(espera);
 espera=setTimeout(()=>{if(actual!==el||!el.isConnected)return;
  globo.textContent=el.dataset.tip;globo.hidden=false;if(!globo.isConnected)document.body.append(globo);
  const r=el.getBoundingClientRect(),g=globo.getBoundingClientRect();
  let x=r.left+r.width/2-g.width/2;x=Math.max(8,Math.min(x,innerWidth-g.width-8));
  const arriba=r.top-g.height-8;globo.style.left=x+'px';globo.style.top=(arriba>8?arriba:r.bottom+8)+'px';
 },260);
}
function ocultar(){actual=null;clearTimeout(espera);globo.hidden=true;}
document.addEventListener('pointerover',e=>{const el=e.target.closest?.('[data-tip]');if(el&&e.pointerType!=='touch')mostrar(el);else if(!el&&actual)ocultar();});
document.addEventListener('focusin',e=>{const el=e.target.closest?.('[data-tip]');if(el&&el.matches(':focus-visible'))mostrar(el);else ocultar();});
document.addEventListener('focusout',ocultar);
document.addEventListener('scroll',ocultar,true);
document.addEventListener('pointerdown',ocultar);
document.addEventListener('keydown',e=>{if(e.key==='Escape')ocultar();});

// Las vistas se vuelven a pintar seguido: se revisa solo lo que cambió, una vez por cuadro.
let nuevos=new Set();
new MutationObserver(ms=>{const habia=nuevos.size;for(const m of ms){if(m.target.nodeType===1)nuevos.add(m.target);}
 if(!habia&&nuevos.size)requestAnimationFrame(()=>{const l=[...nuevos];nuevos=new Set();for(const n of l){if(!n.isConnected)continue;const b=n.closest(DONDE);if(b)compactar(b);else if(!l.some(o=>o!==n&&o.contains(n)))n.querySelectorAll(DONDE).forEach(compactar);}barra();});})
 .observe(document.documentElement,{childList:true,subtree:true});
recorrer();
