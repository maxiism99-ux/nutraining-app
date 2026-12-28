// Propuestas de pauta con IA (solo si el plan lo permite). Se revisan antes de aplicar y nunca se guardan sin confirmar.
import * as pauta from './pauta-ui.js';
import {icon} from './icons.js';
import {exchangeLabels} from './core.js';
import {aporteComida} from './prescripcion.js';
import {adecuacionPauta,nombreEstado,MAX_MOLDES} from './moldes.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=0)=>Number(v).toLocaleString('es-CL',{maximumFractionDigits:d});
const iconoEstado={ok:'circle-check',bajo:'trending-down',sobre:'trending-up'};
let estado=null,ocupado=false,error='';
const caja=()=>document.getElementById('pauta-ia');
const dlg=document.createElement('dialog');dlg.className='pr-dialogo pi-dialogo';dlg.setAttribute('aria-labelledby','pi-titulo');document.body.append(dlg);

function pintar(){
 const c=caja(),op=pauta.puente;if(!c||!op)return;
 if(!estado?.permitido||!estado.disponible){c.innerHTML='';return;}
 const antes=c.querySelector('[data-pi-indicacion]')?.value||'',varios=op.moldes().porTipo&&op.moldes().lista.length>1,quedan=Math.max(0,estado.limite-estado.usadas);
 c.innerHTML=`<section class="card pi"><div class="card-heading"><div><h2>Propuesta con IA</h2><p class="small">Reparte las porciones y escribe un ejemplo de menú por comida. Tú la revisas antes de aplicarla.</p></div></div>
 <label>Indicación para esta propuesta<textarea rows="2" maxlength="600" data-pi-indicacion placeholder="Ej.: almuerza en el trabajo, sin refrigerador" ${ocupado?'disabled':''}>${esc(antes)}</textarea></label>
 <div class="pm-acciones"><button type="button" class="nt-button accent" data-pi="todo" ${ocupado||!quedan?'disabled':''}>${varios?'Generar todos los días':'Generar pauta'}</button><button type="button" class="nt-button subtle" data-pi="variante" ${ocupado||!quedan?'disabled':''}>${icon('copy-plus',{size:16})}Generar variante</button></div>
 <p class="nd-nota" role="status">${ocupado?'Creando la propuesta. Puede tardar un minuto.':quedan?`Te quedan ${fmt(quedan)} de ${fmt(estado.limite)} propuestas este mes.`:'Llegaste al tope de propuestas de este mes.'}</p>${error?`<p class="nd-aviso" role="alert">${icon('circle-alert',{size:16})}<span>${esc(error)}</span></p>`:''}
 <p class="nd-nota">Se envían a Claude, de Anthropic, la edad, el sexo, el peso, los objetivos, los horarios y lo que escribiste sobre alergias, preferencias e indicaciones. El nombre del paciente no se envía: evita escribirlo en esos textos.</p></section>`;
}
function pedido(modo,indicacion){
 const op=pauta.puente,ms=op.moldes(),s=op.estado(),q=op.encuesta(),uno=op.molde();
 const lista=modo==='todo'&&ms.porTipo?ms.lista:[uno];
 const moldes=lista.map(m=>({id:m?.id||'',nombre:m?.nombre||'Pauta diaria',objetivo:op.objetivo(m||undefined),sesiones:m?op.sesionesDe(m).sesiones.map(x=>({hora:x.hora,minutos:Number(x.minutos)||60,titulo:x.titulo})):[],comidas:(m?op.comidasDe(m):op.comidas()).map(c=>({nombre:c.name,hora:c.time,fin:c.end}))}));
 return {moldes,cuerpo:{modo,indicacion,moldes:moldes.map(({id,...m})=>m),grupos:op.grupos().filter(g=>g.activo).map(g=>g.id),persona:{edad:Number(s.age),peso:Number(s.weight),sexo:s.sex},evitar:q.allergies||'',preferencias:q.preferences||''}};
}
async function generar(modo,indicacion){
 const op=pauta.puente,paciente=op.paciente(),{moldes,cuerpo}=pedido(modo,indicacion);error='';
 if(moldes.some(m=>!m.objetivo)){error='Completa el paso «Actividad y objetivo» para calcular el objetivo.';return pintar();}
 if(moldes.some(m=>!m.comidas.length)){error='Agrega los tiempos de comida, o usa «Prellenar», antes de pedir una propuesta.';return pintar();}
 ocupado=true;pintar();
 try{const r=await fetch('/api/ia/pauta',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(cuerpo)}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo crear la propuesta.');
  // Si mientras tanto se abrió otra ficha, la propuesta ya no corresponde.
  if(op.paciente()!==paciente)error='Cambiaste de paciente mientras se creaba la propuesta, así que se descartó.';
  else revisar(modo,moldes.map((m,i)=>({...m,...d.moldes[i],comidas:d.moldes[i].comidas.map((c,j)=>({...c,fin:m.comidas[j].fin}))})));}
 catch(e){error=e.message;}
 ocupado=false;await leerEstado();pintar();
}
const sumar=comidas=>comidas.map(aporteComida).reduce((a,t)=>({k:a.k+t.k,c:a.c+t.c,p:a.p+t.p,f:a.f+t.f}),{k:0,c:0,p:0,f:0});
function revisar(modo,moldes){
 const op=pauta.puente,porTipo=op.moldes().porTipo,nueva=modo==='variante'&&porTipo&&op.moldes().lista.length<MAX_MOLDES;
 dlg.innerHTML=`<form method="dialog"><h2 id="pi-titulo">Revisa la propuesta</h2><p class="nd-nota">${nueva?'Al aplicarla se agrega como un tipo de día nuevo.':'Al aplicarla se reemplazan las porciones y los ejemplos de menú de estas comidas.'} Después puedes editar todo.</p>
 ${moldes.map(m=>{const o=m.objetivo,filas=adecuacionPauta(sumar(m.comidas),{target:o.k,c:o.c,p:o.p,f:o.f});return `<section class="pi-molde"><h3>${esc(m.nombre)}</h3><ul class="pa pi-pa">${filas.map(x=>`<li class="es-${x.estado||'nada'}"><span class="pa-nombre">${x.nombre}</span><span class="pa-valor"><b>${fmt(x.valor)}</b> de ${fmt(x.objetivo)} ${x.unidad}</span><span class="pa-estado">${x.estado?icon(iconoEstado[x.estado],{size:16})+nombreEstado[x.estado]:'—'}${x.estado&&x.estado!=='ok'?` · ${x.dif>0?'sobran':'faltan'} ${fmt(Math.abs(x.dif))} ${x.unidad}`:''}</span></li>`).join('')}</ul>
  ${m.explicacion?`<p>${esc(m.explicacion)}</p>`:''}<ul class="pi-comidas">${m.comidas.map(c=>`<li><b>${esc(c.hora)} ${esc(c.nombre)}</b><span>${Object.entries(c.porciones).map(([g,n])=>`${fmt(n,1)} P ${exchangeLabels[g].toLowerCase()}`).join(' + ')||'Sin porciones'}</span>${c.ejemplo?`<small>${esc(c.ejemplo)}</small>`:''}</li>`).join('')}</ul></section>`;}).join('')}
 <p class="nd-aviso">${icon('triangle-alert',{size:16})}<span>Comprueba las alergias y los alimentos que evita tu paciente antes de aplicar.</span></p>
 <div class="pm-acciones"><button type="button" class="nt-button accent" data-pi-aplicar>Aplicar propuesta</button><button type="submit" class="nt-button subtle">Descartar</button></div></form>`;
 dlg.querySelector('[data-pi-aplicar]').addEventListener('click',()=>{dlg.close();
  if(nueva){const m=op.nuevo(moldes[0].id,`${moldes[0].nombre} · variante IA`.slice(0,60));if(!m)return;op.aplicarPropuesta(m.id,moldes[0]);}
  else for(const m of moldes)op.aplicarPropuesta(m.id,m);
  op.refrescar();op.avisar('Propuesta aplicada. Revisa las porciones y edita lo que necesites.');});
 dlg.showModal();
}
async function leerEstado(){try{const r=await fetch('/api/ia/estado');estado=r.ok?(await r.json()).pauta:null;}catch{estado=null;}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pi]');if(b&&!ocupado)generar(b.dataset.pi,caja().querySelector('[data-pi-indicacion]').value);});
// Se consulta al abrir «Horarios y pauta»: así un cambio de plan se nota sin recargar.
const abrir=async()=>{if(document.body.dataset.view!=='meals'||ocupado)return;await leerEstado();pintar();};
new MutationObserver(abrir).observe(document.body,{attributes:true,attributeFilter:['data-view']});abrir();
