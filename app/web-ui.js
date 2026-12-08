// Versión web: barra superior con la cuenta, respaldo, importación y cerrar sesión.
import {programPatient,saveProgram} from './program-ui.js';
import {saveFile} from './file-download.js';
async function flush(){if(window.nuTrainingProgramFlush)await window.nuTrainingProgramFlush();if(programPatient()||document.querySelector('[data-key="name"]')?.value.trim())await saveProgram({quiet:true});}
window.nuTrainingFlush=flush;
const notice=t=>{const n=document.querySelector('#notice');if(n)n.textContent=t;};
const bar=document.createElement('div');bar.className='desktop-bar';
bar.innerHTML='<span class="nt-web-cuenta" role="status"></span><div><button id="nt-alumnos-abrir" class="quiet">Alumnos</button><button id="desktop-backup" class="quiet">Crear respaldo</button><button id="desktop-import" class="quiet">Importar respaldo</button><button id="nt-salir" class="quiet">Cerrar sesión</button></div>';
document.querySelector('main').prepend(bar);
bar.querySelector('.nt-web-cuenta').textContent='NuTraining · '+(window.ntCuenta?.email||'');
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
document.querySelector('#nt-alumnos-abrir').addEventListener('click',async()=>{const {abrirAlumnos}=await import('./alumnos-ui.js');await abrirAlumnos();});
