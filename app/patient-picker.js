// Selector rápido de paciente para la parte de nutrición (Evaluación y plan, Horarios y pauta, Equivalencias).
// Muestra a las personas de nutrición como botones; un clic abre su ficha sin pasar por Pacientes.
import {openProgram,programPatient} from './program-ui.js';
import {icon} from './icons.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials=n=>esc(String(n).split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase());
const SEARCH_FROM=9,EN_BARRA=20;
let people=[],query='',busy=false;
const context=document.querySelector('.program-context');
const bar=document.createElement('div');
bar.id='nt-patient-picker';bar.className='nt-quickpick';bar.setAttribute('role','group');bar.setAttribute('aria-label','Elegir alumno');
context.before(bar);
async function get(url){const r=await fetch(url,{credentials:'same-origin'});if(!r.ok)throw new Error('No se pudo cargar la lista de alumnos.');return r.json();}
async function load(){
 try{
  const [list,training]=await Promise.all([get('/api/anthro/patients?area=nutrition'),get('/api/anthro/training?solo=perfiles').catch(()=>null)]);
  const service=new Map((training?.data?.profiles||[]).map(p=>[p.id,p.service]));
  // Quien solo entrena (por ejemplo un grupo) no aparece aquí, salvo que ya tenga datos de nutrición.
  people=list.patients.filter(p=>service.get(p.id)!=='training'||p.controlCount||p.programUpdated);
 }catch{people=[];}
 render();
}
function render(){
 const current=programPatient()?.id,q=query.trim().toLowerCase();
 let shown=people.filter(p=>!q||p.name.toLowerCase().includes(q)||(p.code||'').toLowerCase().includes(q));
 // Con muchos alumnos, los primeros y el que está abierto; el buscador encuentra a los demás.
 if(shown.length>EN_BARRA){const yo=shown.find(p=>p.id===current);shown=[...(yo?[yo]:[]),...shown.filter(p=>p!==yo).slice(0,EN_BARRA-!!yo)];}
 bar.hidden=!people.length;
 bar.innerHTML=`<span class="nt-quickpick-label">Alumno</span>${people.length>=SEARCH_FROM?`<input type="search" class="nt-quickpick-search" placeholder="Buscar…" aria-label="Buscar alumno" value="${esc(query)}">`:''}${shown.map(p=>`<button type="button" class="nt-pick" data-pick-patient="${esc(p.id)}" aria-pressed="${p.id===current}" ${busy?'disabled':''}><span class="nt-pick-avatar" aria-hidden="true">${initials(p.name)}</span>${esc(p.name)}</button>`).join('')}<button type="button" class="nt-pick nt-pick-new" id="nt-pick-new" ${busy?'disabled':''}>${icon('plus',{size:16})}Nuevo</button>`;
}
bar.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 if(b.id==='nt-pick-new'){document.querySelector('#program-new')?.click();return;}
 const id=b.dataset.pickPatient;if(!id||id===programPatient()?.id)return;
 const before=document.body.dataset.view;busy=true;render();
 try{const ok=await openProgram(id);if(ok!==false&&['meals','catalog'].includes(before))document.querySelector(`[data-tab="${before}"]`)?.click();}
 finally{busy=false;render();}
});
bar.addEventListener('input',e=>{if(!e.target.matches('.nt-quickpick-search'))return;query=e.target.value;const pos=e.target.selectionStart;render();const s=bar.querySelector('.nt-quickpick-search');s.focus();s.setSelectionRange(pos,pos);});
// Mantener resaltado al paciente abierto, venga de donde venga.
new MutationObserver(()=>render()).observe(document.querySelector('#program-patient-title'),{childList:true,characterData:true,subtree:true});
document.addEventListener('patients-updated',load);
load();
