// «Ir a…»: un buscador para llegar a cualquier lugar con el teclado (⌘K o Ctrl+K, también «/»).
// Reúne las secciones del menú, cada paciente (su plan de nutrición o su entrenamiento) y las acciones
// frecuentes. Escribe un poco, aunque sea con errores, y Enter.
import {icon} from './icons.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const mac=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent);
let pacientes=[],cargados=false;
async function cargarPacientes(){if(cargados)return;cargados=true;try{const r=await fetch('/api/anthro/patients');if(r.ok){const d=await r.json();pacientes=(d.patients||d.pacientes||[]).filter(p=>p&&p.name&&p.status!=='deleted');}}catch{}}

function opciones(){
 const nav=[...document.querySelectorAll('.office-rail nav button')].filter(b=>b.offsetParent!==null||b.closest('.office-rail')).map(b=>({tipo:'Sección',texto:b.textContent.trim(),icono:b.querySelector('svg')?.outerHTML||icon('arrow-right',{size:16}),hacer:()=>b.click()})).filter(o=>o.texto);
 const acc=[
  {tipo:'Acción',texto:'Abrir mensajes',icono:icon('message-circle',{size:16}),hacer:()=>document.getElementById('nt-mensajes-abrir')?.click()},
  {tipo:'Acción',texto:'Dar acceso a un alumno',icono:icon('users',{size:16}),hacer:()=>document.getElementById('nt-alumnos-abrir')?.click()},
  {tipo:'Acción',texto:'Cambiar modo claro / oscuro',icono:icon('moon',{size:16}),hacer:()=>document.getElementById('nt-theme-switch')?.click()},
 ];
 const per=pacientes.flatMap(p=>[
  {tipo:'Paciente · nutrición',texto:p.name,icono:icon('utensils',{size:16}),hacer:()=>import('./alumnos-ui.js').then(m=>m.ir('nutricion',p.id))},
  {tipo:'Paciente · entrenamiento',texto:p.name,icono:icon('dumbbell',{size:16}),hacer:()=>import('./alumnos-ui.js').then(m=>m.ir('entrenamiento',p.id))},
 ]);
 return [...nav,...acc,...per];
}
// Coincidencia tolerante: cada palabra debe aparecer al inicio de alguna palabra, o con un error de tipeo.
function cerca(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}return d+(a.length-i)+(b.length-j)<=1;}
function puntaje(o,q){if(!q)return 1;const t=norm(o.texto+' '+o.tipo),ws=t.split(' ');let s=0;for(const w of q.split(' ')){let v=0;for(const x of ws){if(x===w)v=Math.max(v,3);else if(x.startsWith(w))v=Math.max(v,2);else if(w.length>=4&&(cerca(w,x)||cerca(w,x.slice(0,w.length))))v=Math.max(v,1);}if(!v)return 0;s+=v;}if(norm(o.texto).startsWith(q))s+=3;return s;}

const dlg=document.createElement('dialog');dlg.className='nt-ir-a';dlg.setAttribute('aria-label','Ir a');
dlg.innerHTML=`<div class="nt-ir-a-caja"><label class="nt-ir-a-campo">${icon('search',{size:18})}<input type="text" role="combobox" aria-expanded="true" aria-controls="nt-ir-a-lista" aria-autocomplete="list" placeholder="Ir a una sección, paciente o acción…" autocomplete="off" spellcheck="false"></label><ul id="nt-ir-a-lista" role="listbox"></ul><p class="nt-ir-a-pie"><span><kbd>↑</kbd><kbd>↓</kbd> elegir</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> cerrar</span></p></div>`;
document.body.append(dlg);
const campo=dlg.querySelector('input'),lista=dlg.querySelector('ul');let vistas=[],sel=0;
function pintar(){const q=norm(campo.value);vistas=opciones().map(o=>({o,s:puntaje(o,q)})).filter(x=>x.s).sort((a,b)=>b.s-a.s).slice(0,12).map(x=>x.o);sel=Math.min(sel,Math.max(0,vistas.length-1));
 lista.innerHTML=vistas.length?vistas.map((o,i)=>`<li id="nt-ir-a-${i}" role="option" aria-selected="${i===sel}" data-i="${i}">${o.icono}<span>${esc(o.texto)}</span><small>${esc(o.tipo)}</small></li>`).join(''):'<li class="nt-ir-a-vacio" role="option" aria-disabled="true">Nada con ese nombre. Prueba con otra palabra.</li>';
 campo.setAttribute('aria-activedescendant',vistas.length?'nt-ir-a-'+sel:'');lista.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'});}
function usar(i){const o=vistas[i];if(!o)return;dlg.close();o.hacer();}
export async function abrirIrA(){if(dlg.open)return;campo.value='';sel=0;pintar();dlg.showModal();campo.focus();await cargarPacientes();pintar();}
campo.addEventListener('input',()=>{sel=0;pintar();});
campo.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(vistas.length-1,sel+1);pintar();}else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1);pintar();}else if(e.key==='Enter'){e.preventDefault();usar(sel);}});
lista.addEventListener('click',e=>{const li=e.target.closest('[data-i]');if(li)usar(Number(li.dataset.i));});
lista.addEventListener('mousemove',e=>{const li=e.target.closest('[data-i]');if(li&&Number(li.dataset.i)!==sel){sel=Number(li.dataset.i);lista.querySelectorAll('[aria-selected]').forEach(x=>x.setAttribute('aria-selected',x===li));campo.setAttribute('aria-activedescendant',li.id);}});
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
document.addEventListener('keydown',e=>{
 const escribiendo=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable;
 if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();dlg.open?dlg.close():abrirIrA();}
 else if(e.key==='/'&&!escribiendo&&!e.metaKey&&!e.ctrlKey&&!document.querySelector('dialog[open]')){e.preventDefault();abrirIrA();}
});
// Botón en la barra de arriba, antes de Mensajes.
const barra=document.querySelector('.nt-barra-cuenta');
if(barra){const b=document.createElement('button');b.type='button';b.id='nt-ir-a-abrir';b.className='nt-alumnos-boton nt-ir-a-boton';b.setAttribute('aria-keyshortcuts',mac?'Meta+K':'Control+K');b.innerHTML=`${icon('search',{size:16})}<span class="nt-barra-texto">Ir a…</span><kbd class="nt-barra-texto">${mac?'⌘K':'Ctrl K'}</kbd>`;b.addEventListener('click',abrirIrA);barra.prepend(b);}
