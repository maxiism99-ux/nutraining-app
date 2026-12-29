// «Ir a…»: un buscador para llegar a cualquier lugar con el teclado (⌘K o Ctrl+K, también «/»).
// Reúne las secciones del menú, cada paciente (su ficha rápida, su nutrición, su entrenamiento y una sesión
// nueva para él), las acciones frecuentes y la búsqueda en la biblioteca de ejercicios. Escribe un poco,
// aunque sea con errores o sin tildes, y Enter. Con el campo vacío muestra lo último que usaste.
import {sinAgenda} from './modo-agenda.js';
import {icon} from './icons.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const mac=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent);
const espera=ms=>new Promise(r=>setTimeout(r,ms));
let pacientes=[],cargados=false;
async function cargarPacientes(){if(cargados)return;cargados=true;try{const r=await fetch('/api/anthro/patients');if(r.ok){const d=await r.json();pacientes=(d.patients||d.pacientes||[]).filter(p=>p&&p.name&&p.status!=='deleted');}}catch{cargados=false;}}
// Pacientes que se abrieron hace poco: los usa también el Inicio.
export function recordarPaciente(id){if(!id)return;try{const l=JSON.parse(localStorage.getItem('nt-rapido-recientes'))||[];localStorage.setItem('nt-rapido-recientes',JSON.stringify([id,...l.filter(x=>x!==id)].slice(0,8)));}catch{}}
const RECIENTES='nt-ir-a-recientes';
const usados=()=>{try{return JSON.parse(localStorage.getItem(RECIENTES))||[];}catch{return [];}};
const clave=o=>o.tipo+'|'+o.texto;
function anotar(o){if(o.sinRecordar)return;try{localStorage.setItem(RECIENTES,JSON.stringify([clave(o),...usados().filter(x=>x!==clave(o))].slice(0,6)));}catch{}}
const tocar=sel=>document.querySelector(sel)?.click();
async function enPlanificacion(id){const m=await import('./alumnos-ui.js');await m.ir('entrenamiento',id);}
async function nuevaSesion(id){await enPlanificacion(id);for(let i=0;i<30;i++){const b=document.querySelector('main [data-nt="new-session"]');if(b){b.click();return;}await espera(100);}}
async function nuevaSesionAqui(desde=null){await cargarPacientes();if(pacientes.length===1){nuevaSesion(pacientes[0].id);return;}abrirIrA(desde,'nueva sesion para ');}
async function buscarEjercicio(q){tocar('.office-rail [data-nt-page="library"]');for(let i=0;i<30;i++){const c=document.querySelector('main #nt-search');if(c){c.value=q;c.dispatchEvent(new Event('input',{bubbles:true}));c.focus();return;}await espera(100);}}

function opciones(q){
 const nav=[...document.querySelectorAll('.office-rail nav button')].filter(b=>b.offsetParent!==null).map(b=>({tipo:'Pantalla',texto:b.textContent.trim(),icono:b.querySelector('svg')?.outerHTML||icon('arrow-right',{size:16}),hacer:()=>b.click()})).filter(o=>o.texto);
 const acc=[
  {tipo:'Acción',texto:'Nuevo paciente',icono:icon('plus',{size:16}),hacer:async()=>{tocar('.office-rail [data-nt-page="people"]');for(let i=0;i<30;i++){const b=document.querySelector('main [data-nt="new-person"]');if(b){b.click();return;}await espera(100);}}},
  {tipo:'Acción',texto:'Nueva sesión',icono:icon('calendar-days',{size:16}),hacer:()=>nuevaSesionAqui()},
  {tipo:'Acción',texto:'Nueva pauta',icono:icon('utensils',{size:16}),hacer:()=>tocar('.office-rail [data-tab="planner"]')},
  {tipo:'Acción',texto:'Abrir mensajes',icono:icon('message-circle',{size:16}),hacer:()=>tocar('#nt-mensajes-abrir')},
  {tipo:'Acción',texto:'Dar acceso a un alumno',icono:icon('graduation-cap',{size:16}),hacer:()=>tocar('#nt-alumnos-abrir')},
  ...sinAgenda()?[]:[{tipo:'Acción',texto:'Nueva cita',icono:icon('calendar-days',{size:16}),hacer:()=>document.dispatchEvent(new CustomEvent('nt-abrir-agenda',{detail:{nueva:true}}))}],
  {tipo:'Acción',texto:'Configuración',icono:icon('sliders-horizontal',{size:16}),hacer:()=>document.dispatchEvent(new CustomEvent('nt-abrir-config'))},
  {tipo:'Acción',texto:'Ayuda y novedades',icono:icon('info',{size:16}),hacer:()=>document.dispatchEvent(new CustomEvent('nt-abrir-config',{detail:{vista:'ayuda'}}))},
  {tipo:'Acción',texto:'Cobros y pagos',icono:icon('wallet',{size:16}),hacer:()=>tocar('.office-rail [data-nt-hub="consulta"]')},
  {tipo:'Acción',texto:'Cambiar modo claro / oscuro',icono:icon('moon',{size:16}),hacer:()=>tocar('#nt-theme-switch')},
  {tipo:'Acción',texto:'Descargar respaldo',icono:icon('download',{size:16}),hacer:()=>tocar('#desktop-backup')},
 ];
 const per=pacientes.flatMap(p=>[
  {tipo:'Paciente',texto:p.name,icono:icon('user-round',{size:16}),hacer:async()=>{recordarPaciente(p.id);(await import('./vista-rapida-ui.js')).abrirVistaRapida(p.id,p.name);}},
  {tipo:'Paciente · nutrición',texto:p.name,icono:icon('utensils',{size:16}),hacer:()=>{recordarPaciente(p.id);import('./alumnos-ui.js').then(m=>m.ir('nutricion',p.id));}},
  {tipo:'Paciente · entrenamiento',texto:p.name,icono:icon('dumbbell',{size:16}),hacer:()=>{recordarPaciente(p.id);enPlanificacion(p.id);}},
  {tipo:'Acción',texto:'Nueva sesión para '+p.name,icono:icon('plus',{size:16}),hacer:()=>{recordarPaciente(p.id);nuevaSesion(p.id);}},
 ]);
 const ej=q.length>=3?[{tipo:'Ejercicios',texto:`Buscar «${q}» en ejercicios`,icono:icon('dumbbell',{size:16}),hacer:()=>buscarEjercicio(q),sinRecordar:true,siempre:true}]:[];
 return [...nav,...acc,...per,...ej];
}
// Coincidencia tolerante: cada palabra debe aparecer al inicio de alguna palabra, o con un error de tipeo.
function cerca(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}return d+(a.length-i)+(b.length-j)<=1;}
function puntaje(o,q){if(o.siempre)return .5;if(!q)return 1;const t=norm(o.texto+' '+o.tipo),ws=t.split(' ');let s=0;for(const w of q.split(' ')){let v=0;for(const x of ws){if(x===w)v=Math.max(v,3);else if(x.startsWith(w))v=Math.max(v,2);else if(w.length>=4&&(cerca(w,x)||cerca(w,x.slice(0,w.length))))v=Math.max(v,1);}if(!v)return 0;s+=v;}if(norm(o.texto).startsWith(q))s+=3;return s;}

const dlg=document.createElement('dialog');dlg.className='nt-ir-a';dlg.setAttribute('aria-label','Ir a');
dlg.innerHTML=`<div class="nt-ir-a-caja"><label class="nt-ir-a-campo">${icon('search',{size:18})}<input type="text" role="combobox" aria-expanded="true" aria-controls="nt-ir-a-lista" aria-autocomplete="list" aria-label="Buscar paciente, pantalla o acción" placeholder="Buscar paciente, pantalla o acción…" autocomplete="off" spellcheck="false"></label><ul id="nt-ir-a-lista" role="listbox" aria-label="Resultados"></ul><p class="nt-ir-a-pie"><span><kbd>↑</kbd><kbd>↓</kbd> elegir</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> cerrar</span></p></div>`;
document.body.append(dlg);
const campo=dlg.querySelector('input'),lista=dlg.querySelector('ul');let vistas=[],sel=0,titulo='';
function pintar(){const texto=campo.value.trim(),q=norm(texto),todas=opciones(texto);
 if(!q){const u=usados(),rec=u.map(k=>todas.find(o=>clave(o)===k)).filter(Boolean);vistas=[...rec,...todas.filter(o=>!rec.includes(o)&&o.tipo!=='Paciente · nutrición'&&o.tipo!=='Paciente · entrenamiento'&&!o.texto.startsWith('Nueva sesión para'))].slice(0,12);titulo=rec.length?rec.length:0;}
 else{vistas=todas.map(o=>({o,s:puntaje(o,q)})).filter(x=>x.s).sort((a,b)=>b.s-a.s).slice(0,12).map(x=>x.o);titulo=0;}
 sel=Math.min(sel,Math.max(0,vistas.length-1));
 lista.innerHTML=vistas.length?vistas.map((o,i)=>`${i===0&&titulo?'<li class="nt-ir-a-grupo" role="presentation">Recientes</li>':''}${i===titulo&&titulo?'<li class="nt-ir-a-grupo" role="presentation">Todo</li>':''}<li id="nt-ir-a-${i}" role="option" aria-selected="${i===sel}" data-i="${i}">${o.icono}<span>${esc(o.texto)}</span><small>${esc(o.tipo)}</small></li>`).join(''):'<li class="nt-ir-a-vacio" role="option" aria-disabled="true">Nada con ese nombre. Prueba con otra palabra.</li>';
 campo.setAttribute('aria-activedescendant',vistas.length?'nt-ir-a-'+sel:'');lista.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'});}
function usar(i){const o=vistas[i];if(!o)return;anotar(o);dlg.close();o.hacer();}
// «desde»: el elemento que lo abrió; la ventana crece desde ahí.
export async function abrirIrA(desde=null,texto=''){if(dlg.open)return;campo.value=texto;sel=0;pintar();dlg.classList.remove('nt-ir-a-crece');dlg.showModal();
 if(desde&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const o=desde.getBoundingClientRect(),c=dlg.querySelector('.nt-ir-a-caja').getBoundingClientRect();dlg.style.setProperty('--nt-origen',`${Math.round(o.left+o.width/2-c.left)}px ${Math.round(o.top+o.height/2-c.top)}px`);void dlg.offsetWidth;dlg.classList.add('nt-ir-a-crece');}
 campo.focus();await cargarPacientes();pintar();}
campo.addEventListener('input',()=>{sel=0;pintar();});
campo.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(vistas.length-1,sel+1);pintar();}else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1);pintar();}else if(e.key==='Enter'){e.preventDefault();usar(sel);}});
lista.addEventListener('click',e=>{const li=e.target.closest('[data-i]');if(li)usar(Number(li.dataset.i));});
lista.addEventListener('mousemove',e=>{const li=e.target.closest('[data-i]');if(li&&Number(li.dataset.i)!==sel){sel=Number(li.dataset.i);lista.querySelectorAll('[aria-selected]').forEach(x=>x.setAttribute('aria-selected',x===li));campo.setAttribute('aria-activedescendant',li.id);}});
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
document.addEventListener('keydown',e=>{
 const escribiendo=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable;
 if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();dlg.open?dlg.close():abrirIrA(document.querySelector('.nt-rapido-buscar'));}
 else if(e.key==='/'&&!escribiendo&&!e.metaKey&&!e.ctrlKey&&!document.querySelector('dialog[open]')){e.preventDefault();abrirIrA(document.querySelector('.nt-rapido-buscar'));}
});
// Botón en la barra de arriba, antes de Mensajes.
const barra=document.querySelector('.nt-barra-cuenta');
if(barra){const b=document.createElement('button');b.type='button';b.id='nt-ir-a-abrir';b.className='nt-alumnos-boton nt-ir-a-boton';b.setAttribute('aria-keyshortcuts',mac?'Meta+K':'Control+K');b.innerHTML=`${icon('search',{size:16})}<span class="nt-barra-texto">Ir a…</span><kbd class="nt-barra-texto">${mac?'⌘K':'Ctrl K'}</kbd>`;b.addEventListener('click',()=>abrirIrA(b));barra.prepend(b);}

// Inicio (panel de acceso rápido): buscar, navegar, fijar favoritos y abrir pacientes recientes.
const destino=ir=>{const [t,v]=ir.split(':');return t==='page'?`.office-rail [data-nt-page="${v}"]`:t==='hub'?`.office-rail [data-nt-hub="${v}"]`:t==='tab'?`.office-rail [data-tab="${v}"]`:t==='btn'?'#'+v:null;};
document.addEventListener('click',async e=>{
 const r=e.target.closest('.nt-rapido');if(!r)return;
 const ir=e.target.closest('[data-ir]');
 if(ir){if(ir.dataset.ir==='buscar'){abrirIrA(ir);return;}if(ir.dataset.ir==='nueva-sesion'){nuevaSesionAqui(ir);return;}const s=destino(ir.dataset.ir);if(s)tocar(s);return;}
 const fijar=e.target.closest('[data-fijar]');
 if(fijar){let l;try{l=JSON.parse(localStorage.getItem('nt-rapido-fijos'));}catch{}if(!Array.isArray(l))l=['page:calendar','tab:planner','page:library','hub:consulta'];const k=fijar.dataset.fijar;
  if(l.includes(k))l=l.filter(x=>x!==k);else{if(l.length>=6){fijar.closest('li').querySelector('.nt-rapido-fila').setAttribute('data-aviso','Ya tienes 6 fijados');setTimeout(()=>document.querySelector('[data-aviso]')?.removeAttribute('data-aviso'),1800);return;}l=[...l,k];}
  try{localStorage.setItem('nt-rapido-fijos',JSON.stringify(l));}catch{}document.querySelector('.office-rail [data-nt-page="home"]')?.click();requestAnimationFrame(()=>document.querySelector(`.nt-rapido [data-fijar="${CSS.escape(k)}"]`)?.focus());return;}
 const f=e.target.closest('[data-ficha]');if(f){recordarPaciente(f.dataset.ficha);(await import('./vista-rapida-ui.js')).abrirVistaRapida(f.dataset.ficha,f.dataset.nombre);return;}
 const pl=e.target.closest('[data-planificar]');if(pl){recordarPaciente(pl.dataset.planificar);enPlanificacion(pl.dataset.planificar);return;}
 const nu=e.target.closest('[data-nutricion]');if(nu){recordarPaciente(nu.dataset.nutricion);(await import('./alumnos-ui.js')).ir('nutricion',nu.dataset.nutricion);}
});
