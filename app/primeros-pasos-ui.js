// Primeros pasos en Inicio: bienvenida que se cierra, lista que se marca sola y paciente de ejemplo.
import {icon} from './icons.js';
const PASOS={
 marca:['Pon tu logo y tu color','Tus alumnos los ven en su app.',async()=>(await import('./app-alumno-ui.js')).abrirAppAlumnos('marca')],
 servicio:['Crea tu primer plan de servicio','Lo que ofreces en tu consulta y cada cuánto se renueva.',async()=>(await import('./consulta-ui.js')).abrirConsulta({vista:'planes'})],
 paciente:['Agrega a tu primer paciente','Con el nombre basta para empezar.','[data-nt="new-person"]'],
 evaluacion:['Registra una evaluación','Medidas y composición corporal, con el resultado al momento.','.office-rail [data-tab="patients"]'],
 pauta:['Crea una pauta','Desde el requerimiento hasta las comidas del día.','.office-rail [data-tab="planner"]'],
 sesion:['Publica una sesión','Tu alumno ve solo lo que publicas.','.office-rail [data-nt-page="calendar"]'],
 invitar:['Invita a un alumno','Le llega un correo con el botón para entrar a su plan.',async()=>(await import('./alumnos-ui.js')).abrirAlumnos()]
};
const API='/api/primeros-pasos';
let datos=null,cargando=false,pidio=0;
const pedir=async(ruta,method,body)=>{const r=await fetch(ruta,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo guardar. Intenta de nuevo.');return d;};
function pintar(){
 const slot=document.querySelector('[data-rapido-pasos]');if(!slot||!datos)return;
 const hechos=datos.pasos.filter(p=>p.hecho).length,total=datos.pasos.length,listo=hechos===total,lista=!datos.oculto&&!listo,corta=lista&&hechos>=total-3;
 const html=(lista&&!corta&&datos.bienvenida?`<div class="pp-bienvenida"><div><h2>Te damos la bienvenida a NuTraining</h2><p>Aquí evalúas, pautas y planificas el entrenamiento de cada paciente.${datos.ejemplo?' Te dejamos una paciente de ejemplo para que mires todo con datos.':''}</p></div><button type="button" class="nt-button icon" data-pp="bienvenida" aria-label="Cerrar la bienvenida">${icon('x',{size:18})}</button></div>`:'')
  +(lista?`<div class="pp-cab"><div><h2>${corta?(total-hechos===1?'Te falta un paso':`Te faltan ${total-hechos} pasos`):'Primeros pasos'}</h2>${corta?'':`<p>${hechos} de ${total} listos. Todos son opcionales: parte por el que quieras.</p>`}</div><button type="button" class="nt-button text" data-pp="ocultar">Ocultar</button></div>
  ${corta?'':`<div class="pp-barra" role="progressbar" aria-label="Primeros pasos" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${hechos}"><span style="width:${hechos/total*100}%"></span></div>`}
  <ol class="pp-lista">${datos.pasos.filter(p=>!corta||!p.hecho).map(p=>{const [t,d]=PASOS[p.id];return `<li class="${p.hecho?'es-hecho':''}"><button type="button" data-pp-ir="${p.id}"><span class="pp-marca" aria-hidden="true">${p.hecho?icon('check',{size:14}):''}</span><span class="pp-texto"><b>${t}${p.hecho?'<span class="sr-only"> (listo)</span>':''}</b><small>${d}</small></span>${icon('chevron-right',{size:16})}</button></li>`;}).join('')}</ol>`:'')
  +(datos.ejemplo?`<div class="pp-ejemplo"><p>«Ejemplo: Antonia Vidal» tiene datos inventados. Bórrala cuando ya no la necesites: también se van su pauta, su programa y sus sesiones.</p><button type="button" class="nt-button subtle" data-pp="ejemplo">${icon('trash-2',{size:16})}<span>Borrar el ejemplo</span></button></div>`:'')
  +'<p class="pp-aviso" role="status"></p>';
 if(slot.dataset.html===html)return;slot.dataset.html=html;slot.className=lista||datos.ejemplo?'pp'+(lista?'':' es-solo-ejemplo'):'';slot.innerHTML=lista||datos.ejemplo?html:'';
}
async function cargar(){if(cargando)return;cargando=true;pidio=Date.now();try{const r=await fetch(API);if(r.ok){datos=await r.json();pintar();presentar();}}catch{}finally{cargando=false;}}
// Cuenta nueva: el recorrido hace de bienvenida, una sola vez, y deja la lista de primeros pasos para después.
let presentado=false;
async function presentar(){
 if(presentado||!datos.bienvenida||datos.oculto)return;presentado=true;
 const m=await import('./recorrido.js');if(m.esDemo())return;
 m.recorrido('profesional',()=>{datos.bienvenida=false;pintar();pedir(API,'PUT',{bienvenida:false}).catch(()=>{});});
}
// Al volver a Inicio se vuelve a calcular qué está listo.
new MutationObserver(()=>{const s=document.querySelector('[data-rapido-pasos]');if(s&&!s.dataset.visto){s.dataset.visto='1';pintar();if(Date.now()-pidio>1500)cargar();}}).observe(document.querySelector('main'),{childList:true,subtree:true});
const inicial=document.querySelector('[data-rapido-pasos]');if(inicial)inicial.dataset.visto='1';cargar();
document.addEventListener('click',async e=>{
 const ir=e.target.closest('[data-pp-ir]');
 if(ir){const a=PASOS[ir.dataset.ppIr][2];if(typeof a==='function')await a();else document.querySelector(a)?.click();return;}
 const b=e.target.closest('[data-pp]');if(!b)return;const aviso=t=>{const p=document.querySelector('.pp-aviso');if(p)p.textContent=t;};
 if(b.dataset.pp==='ejemplo'){
  if(b.dataset.confirmar!=='1'){b.dataset.confirmar='1';b.querySelector('span').textContent='Confirmar: borrar el ejemplo';aviso('Pulsa de nuevo para borrarla. No pasa por la papelera.');return;}
  b.disabled=true;try{await window.nuTrainingFlush?.();await pedir(API+'/ejemplo','DELETE');location.reload();}catch(err){b.disabled=false;aviso(err.message);}return;}
 const antes={...datos};if(b.dataset.pp==='bienvenida')datos.bienvenida=false;else datos.oculto=true;pintar();
 try{await pedir(API,'PUT',b.dataset.pp==='bienvenida'?{bienvenida:false}:{oculto:true});}catch(err){datos=antes;pintar();aviso(err.message);}
});
