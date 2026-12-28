// «Configuración» (versión web, solo el profesional): una sección por tema. Lo que ya tenía su propia pantalla
// (perfil, marca, anamnesis, conexiones) se abre desde aquí; el resto se edita y guarda en esta misma sección.
import {icon} from './icons.js';
import {foods,exchangeLabels} from './core.js';
import {CONTABLES,EJEMPLOS,AJUSTES_CONSULTA,ajustes,aplicarAjustes,alimentoPropio,aguaDiaria} from './consulta-config.js';
import {NOVEDADES} from './novedades.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=(n,d=1)=>Number(n).toLocaleString('es-CL',{maximumFractionDigits:d});
const CORREO='hola@nutraining.cl',WHATSAPP='56981435633';// Número de soporte en formato 569XXXXXXXX. Vacío: el botón no se muestra.
const base=structuredClone(foods),reducido=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const pedir=async(method='GET',body)=>{let r;try{r=await fetch('/api/configuracion',{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});}catch{throw new Error('No hay conexión. Intenta de nuevo.');}const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo guardar. Intenta de nuevo.');return d;};
const SECCIONES=[
 ['Tu cuenta',[['datos','Perfil y consulta','user-round'],['clave','Contraseña','key-round'],['apariencia','Apariencia','moon'],['suscripcion','Suscripción','layers']]],
 ['Tu consulta',[['marca','Marca','image'],['mensajes','Correo y reseñas','send'],['anamnesis','Anamnesis','clipboard-list'],['conexiones','Conexiones','arrow-right-left']]],
 ['Tus pautas',[['grupos','Grupos y alimentos','apple'],['recomendaciones','Recomendaciones','list-checks'],['agua','Agua','droplet'],['sos','Alimentos SOS','cookie'],['preguntas','Preguntas frecuentes','message-circle-question']]],
 ['Ayuda',[['ayuda','Ayuda y novedades','info']]]];
const TODAS=SECCIONES.flatMap(s=>s[1]);
const hub=document.createElement('section');hub.id='nt-config';hub.className='nt-hub nt-config';hub.hidden=true;hub.setAttribute('aria-labelledby','nt-config-titulo');
hub.innerHTML=`<div class="nt-hub-cab"><div><h1 id="nt-config-titulo">Configuración</h1><p class="nt-alumnos-sub">Deja tu consulta lista una vez y cada pauta nueva parte con tu forma de trabajar.</p></div></div>
<div class="cf-cuerpo"><nav class="cf-nav" aria-label="Secciones de configuración">${SECCIONES.map(([t,l])=>`<div><h2>${t}</h2>${l.map(([v,n,i])=>`<button type="button" data-cf-vista="${v}">${icon(i,{size:18})}<span>${n}</span></button>`).join('')}</div>`).join('')}</nav>
<label class="cf-elegir">Sección<select data-cf-elegir>${SECCIONES.map(([t,l])=>`<optgroup label="${t}">${l.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</optgroup>`).join('')}</select></label>
<div class="cf-panel nt-hub-panel" tabindex="-1"><p class="ap-vacio" role="status">Cargando tu configuración…</p></div></div>`;
const $=s=>hub.querySelector(s),panel=$('.cf-panel');
let datos=null,vista='datos',boton=null,sucio=false,borrador=null;
const copia=()=>structuredClone(ajustes);
const cab=(t,p='')=>`<div class="cf-cab"><h2>${t}</h2>${p?`<p>${p}</p>`:''}</div>`,pie=(t='Guardar cambios')=>`<div class="cf-pie"><button type="submit" class="nt-button accent">${t}</button><p role="status" data-cf-estado></p></div>`;
const abrir=(accion,t,i='chevron-right')=>`<button type="button" class="nt-button subtle" data-cf-abrir="${accion}">${t}${icon(i,{size:16})}</button>`;
const decir=(t,error=false)=>{const p=panel.querySelector('[data-cf-estado]');if(p){p.textContent=t;p.classList.toggle('es-error',error);}};
const EJ={recomendaciones:['Recomendaciones','Aparecen como botones al armar la pauta. Con un toque se suman a las indicaciones del plan.','Título','Texto que se agrega','Agregar recomendación'],sos:['Alimentos SOS','Ideas para cuando tu alumno tiene hambre o un antojo fuera de sus comidas. Las ve en su pauta.','Situación','Qué puede comer','Agregar alimento SOS'],preguntas:['Preguntas frecuentes del plan','Responde una vez lo que siempre te preguntan. Tus alumnos lo ven al final de su pauta.','Pregunta','Respuesta','Agregar pregunta']};
const fila=(k,x,i)=>`<li class="cf-par"><div><label>${EJ[k][2]}<input data-cf-titulo maxlength="120" required value="${esc(x.titulo)}"></label><label>${EJ[k][3]}<textarea data-cf-texto maxlength="600" rows="3" required>${esc(x.texto)}</textarea></label></div><button type="button" class="nt-button icon" data-cf-quitar="${i}" aria-label="Quitar ${esc(x.titulo||'esta fila')}">${icon('trash-2',{size:18})}</button></li>`;
const pares=k=>{const [t,p,,,mas]=EJ[k],l=borrador[k];return `<form data-cf-form="${k}" novalidate>${cab(t,p)}${l.length?`<ol class="cf-pares">${l.map((x,i)=>fila(k,x,i)).join('')}</ol>`:`<p class="ap-vacio">Aún no agregas ninguno.</p>`}<div class="cf-mas"><button type="button" class="nt-button subtle" data-cf-mas>${icon('plus',{size:16})}${mas}</button>${!l.length&&k!=='recomendaciones'?'<button type="button" class="nt-button text" data-cf-ejemplos>Partir con ejemplos</button>':''}</div>${pie()}</form>`;};
const alimentosDe=g=>{const o=new Set(borrador.alimentos.ocultos),propios=borrador.alimentos.propios.filter(f=>f.group===g.id);
 return `<ul class="cf-alimentos">${base.filter(f=>f.group===g.id).map(f=>`<li><label><input type="checkbox" data-cf-alimento="${f.id}" ${o.has(f.id)?'':'checked'}><span>${esc(f.name)}<small>${esc(f.unit)} · ${num(f.grams)} g</small></span></label></li>`).join('')}${propios.map(f=>`<li class="es-propio"><span>${esc(f.name)}<small>${esc(f.unit)} · ${num(f.grams)} g · ${num(f.k,0)} kcal · tuyo</small></span><button type="button" class="nt-button icon" data-cf-borrar-alimento="${f.id}" aria-label="Quitar ${esc(f.name)}">${icon('trash-2',{size:16})}</button></li>`).join('')}</ul>
 <fieldset class="cf-nuevo" data-cf-nuevo="${g.id}"><legend>Agregar un alimento a ${esc(g.name.toLowerCase())}</legend><div class="cf-campos"><label>Nombre<input data-n="name" maxlength="100"></label><label>Medida casera<input data-n="unit" maxlength="80" placeholder="Ej.: 1 taza"></label><label>Gramos de 1 porción<input data-n="grams" type="number" inputmode="decimal" min="1" max="10000" step="any"></label><label>kcal de 1 porción<input data-n="k" type="number" inputmode="decimal" min="0" max="10000" step="any" value="${g.k}"></label></div><button type="button" class="nt-button subtle" data-cf-agregar="${g.id}">${icon('plus',{size:16})}Agregar</button></fieldset>`;};
const VISTAS={
 datos:()=>cab('Perfil y consulta','Tu nombre, foto y especialidad se ven en la app de tus alumnos, en tus informes y en tu página de reserva.')+`<div class="cf-filas"><div><span><strong>Perfil</strong><small>${esc([window.ntCuenta?.perfil?.nombre,window.ntCuenta?.perfil?.especialidad].filter(Boolean).join(' · ')||'Aún sin completar')}</small></span>${abrir('perfil','Editar perfil')}</div><div><span><strong>Correo de la cuenta</strong><small>${esc(window.ntCuenta?.email||'')}</small></span></div></div><form data-cf-form="consulta" novalidate><label>Nombre de tu consulta<input name="nombre" maxlength="80" autocomplete="organization" placeholder="Ej.: Nutrición y Movimiento" value="${esc(document.querySelector('#nt-consulta-nombre')?.value||'')}"></label>${pie('Guardar nombre')}</form>`,
 clave:()=>`<form data-cf-form="clave" novalidate>${cab('Contraseña','Usa 8 caracteres o más. Si entras con Google o con un enlace por correo, quizá aún no tienes una.')}<input type="email" autocomplete="username" value="${esc(window.ntCuenta?.email||'')}" hidden><div class="cf-campos es-angosto"><label>Contraseña actual<input name="actual" type="password" autocomplete="current-password" required></label><label>Contraseña nueva<input name="nueva" type="password" minlength="8" autocomplete="new-password" required></label><label>Repite la contraseña nueva<input name="repite" type="password" minlength="8" autocomplete="new-password" required></label></div>${pie('Cambiar contraseña')}<button type="button" class="nt-button text" data-cf-olvido>No la recuerdo o no tengo: envíame un enlace</button></form>`,
 apariencia:()=>{const o=document.documentElement.dataset.theme==='dark';return cab('Apariencia','Se guarda en este dispositivo. El color de la app de tus alumnos se elige en Marca.')+`<div class="nd-modo cf-tema" role="group" aria-label="Tema"><button type="button" data-cf-tema="light" aria-pressed="${!o}">${icon('sun',{size:18})}Claro</button><button type="button" data-cf-tema="dark" aria-pressed="${o}">${icon('moon',{size:18})}Oscuro</button></div>`;},
 suscripcion:()=>{const s=datos.suscripcion;return cab('Suscripción',`Tu plan es <b>${esc(s.plan)}</b>. Pacientes, pautas, entrenamiento e informes vienen en todos los planes.`)+`<ul class="cf-funciones">${s.funciones.map(f=>`<li><span><strong>${esc(f.nombre)}</strong><small>${esc(f.detalle)}</small></span><span class="cf-estado${f.permitido?' es-ok':''}">${icon(f.permitido?'circle-check':'lock',{size:16})}${f.permitido?'Incluida'+(f.limite&&f.id.startsWith('ia-')?` · ${f.usadas} de ${f.limite} este mes`:''):'No incluida'}</span></li>`).join('')}</ul><p class="nd-nota">Si necesitas cambiar tu plan, escríbenos a <a href="mailto:${CORREO}">${CORREO}</a>.</p>`;},
 marca:()=>cab('Marca','Tu logo y un color de acento, entre seis, para la app de tus alumnos y tus informes.')+`<div class="cf-filas"><div><span><strong>Logo y color</strong><small>Se aplican al guardar</small></span>${abrir('marca','Editar marca')}</div><div><span><strong>Avisos y recursos</strong><small>Lo que publicas para tus alumnos en su app</small></span>${abrir('recursos','Abrir')}</div></div>`,
 mensajes:()=>`<form data-cf-form="mensajes" novalidate>${cab('Correo y reseñas')}<label>Mensaje para enviar informes<textarea name="mensaje" maxlength="2000" rows="6" placeholder="Hola {nombre}, te envío el informe de tu control.">${esc(ajustes.correo.mensaje)}</textarea><small>Escribe {nombre} donde quieras que aparezca el nombre del paciente. Puedes cambiar el texto antes de cada envío.</small></label><label>Enlace a tu página de reseñas<input name="resenas" type="url" inputmode="url" maxlength="400" placeholder="https://" value="${esc(ajustes.resenas)}"><small>Por ejemplo, tu ficha de Google. Lo mostramos después de que un paciente deja su reseña verificada en NuTraining.</small></label>${pie()}</form>`,
 anamnesis:()=>cab('Anamnesis','Elige las preguntas de tu ficha, su orden y cuáles son obligatorias. Las de datos sensibles piden autorización al paciente.')+`<div class="cf-filas"><div><span><strong>Preguntas de la ficha</strong><small>Se aplican a todos tus pacientes</small></span>${abrir('anamnesis','Editar preguntas')}</div></div>`,
 conexiones:()=>cab('Conexiones','Conecta tus cuentas para cobrar al reservar y mantener tu calendario al día.')+`<div class="cf-filas"><div><span><strong>Mercado Pago y Google Calendar</strong><small>Se conectan y desconectan desde la agenda</small></span>${abrir('conexiones','Abrir conexiones')}</div><div><span><strong>Servicios y horario</strong><small>Lo que ofreces y cuándo atiendes</small></span>${abrir('servicios','Abrir servicios')}</div></div>`,
 grupos:()=>`<form data-cf-form="grupos" novalidate>${cab('Grupos y alimentos','El tope limita las porciones al día cuando calculas o ajustas una pauta. Desmarca los alimentos que no usas: los cambios valen para las pautas nuevas.')}<div class="cf-grupos">${CONTABLES.map(g=>{const x=borrador.grupos[g.id],n=borrador.alimentos.propios.filter(f=>f.group===g.id).length;return `<section data-cf-grupo="${g.id}"><div class="cf-grupo"><strong><span class="exchange-dot exchange-${g.id}"></span>${esc(g.name)}</strong><label class="pr-marca"><input type="checkbox" data-cf-incluir ${x.incluir?'checked':''}>Usar en pautas nuevas</label><label class="cf-tope">Tope al día<input type="number" inputmode="decimal" data-cf-tope min="0.5" max="${g.max}" step="0.5" placeholder="${g.max}" value="${x.tope??''}"></label></div><details><summary>Alimentos${n?` · ${n} ${n===1?'tuyo':'tuyos'}`:''}${icon('chevron-down',{size:16})}</summary>${alimentosDe(g)}</details></section>`;}).join('')}</div>${pie()}</form>`,
 recomendaciones:()=>pares('recomendaciones'),sos:()=>pares('sos'),preguntas:()=>pares('preguntas'),
 agua:()=>{const a=ajustes.agua;return `<form data-cf-form="agua" novalidate>${cab('Agua','Calcula una meta diaria con el último peso registrado. Tus alumnos la ven en su pauta.')}<label class="pr-marca"><input type="checkbox" name="activa" ${a.activa?'checked':''}>Mostrar la meta de agua a mis alumnos</label><div class="cf-campos es-angosto"><label>ml por kilo de peso<input name="mlKg" type="number" inputmode="numeric" min="10" max="80" step="1" value="${a.mlKg}"></label><label>ml extra por hora de entrenamiento<input name="mlHora" type="number" inputmode="numeric" min="0" max="1500" step="50" value="${a.mlHora}"></label></div><p class="nd-nota" data-cf-agua></p>${pie()}</form>`;},
 ayuda:()=>cab('Ayuda y novedades')+`<div class="cf-filas"><div><span><strong>Guías cortas y tabla de porciones</strong><small>Pasos para evaluar, armar la pauta, planificar y dar acceso</small></span><a class="nt-button subtle" href="/recursos/" target="_blank" rel="noopener">Ver recursos${icon('chevron-right',{size:16})}</a></div><div><span><strong>Escríbenos</strong><small>${CORREO}</small></span><span class="in-acciones"><a class="nt-button subtle" href="mailto:${CORREO}?subject=Ayuda%20con%20NuTraining">Enviar correo</a>${WHATSAPP?`<a class="nt-button subtle" href="https://wa.me/${WHATSAPP}?text=Hola%2C%20necesito%20ayuda%20con%20NuTraining" target="_blank" rel="noopener">WhatsApp</a>`:''}</span></div></div><h3>Lo último</h3><ul class="cf-novedades">${NOVEDADES.slice(0,3).map(n=>`<li><strong>${esc(n.titulo)}</strong><small>${esc(n.mes)}</small><p>${esc(n.puntos[0])}</p></li>`).join('')}</ul><a class="nt-button text" href="/novedades/" target="_blank" rel="noopener">Ver todas las novedades</a>`
};
const calcularAgua=()=>{const f=panel.querySelector('[data-cf-form=agua]');if(f)f.querySelector('[data-cf-agua]').textContent=`Ejemplo: con 70 kg, ${num(aguaDiaria(70,{mlKg:Number(f.mlKg.value)||0})/1000)} litros al día, más ${num(Number(f.mlHora.value)||0,0)} ml por cada hora de entrenamiento.`;};
function pintar(foco=false){
 panel.innerHTML=VISTAS[vista]();hub.querySelectorAll('[data-cf-vista]').forEach(b=>b.dataset.cfVista===vista?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));$('[data-cf-elegir]').value=vista;calcularAgua();if(foco)panel.focus({preventScroll:true});
 if(vista==='ayuda')verNovedades();
}
// Pasa lo escrito en pantalla al borrador antes de volver a pintar una lista.
function leer(){
 if(EJ[vista])borrador[vista]=[...panel.querySelectorAll('.cf-par')].map(l=>({titulo:l.querySelector('[data-cf-titulo]').value,texto:l.querySelector('[data-cf-texto]').value}));
 if(vista==='grupos'){for(const s of panel.querySelectorAll('[data-cf-grupo]')){const t=s.querySelector('[data-cf-tope]').value;borrador.grupos[s.dataset.cfGrupo]={tope:t===''?null:Number(t),incluir:s.querySelector('[data-cf-incluir]').checked};}borrador.alimentos.ocultos=[...panel.querySelectorAll('[data-cf-alimento]:not(:checked)')].map(x=>x.dataset.cfAlimento);}
}
function mostrar(v,foco){if(sucio&&v!==vista&&!confirm('Tienes cambios sin guardar en esta sección. ¿Salir sin guardarlos?')){$('[data-cf-elegir]').value=vista;return;}vista=TODAS.some(t=>t[0]===v)?v:'datos';sucio=false;borrador=copia();pintar(foco);}
function repintarGrupos(id,foco){const abiertos=[...panel.querySelectorAll('details[open]')].map(d=>d.closest('[data-cf-grupo]').dataset.cfGrupo);pintar();for(const g of new Set([...abiertos,id]))panel.querySelector(`[data-cf-grupo="${g}"] details`).open=true;panel.querySelector(foco)?.focus();}
async function guardar(cambio,ok='Guardado.'){const d=await pedir('PUT',{config:{...copia(),...cambio}});aplicarAjustes(d.config);borrador=copia();sucio=false;pintar();decir(ok);}
async function abrirOtra(que){
 if(que==='perfil'){await (await import('./perfil-ui.js')).abrirPerfil();document.querySelector('dialog.nt-perfil')?.addEventListener('close',()=>{if(!hub.hidden&&vista==='datos')pintar();},{once:true});}
 else if(que==='marca'||que==='recursos')await (await import('./app-alumno-ui.js')).abrirAppAlumnos(que);
 else if(que==='anamnesis')await (await import('./ficha-ui.js')).configurarAnamnesis(()=>{});
 else await (await import('./agenda-ui.js')).abrirAgenda({vista:que});
}
hub.addEventListener('input',e=>{if(e.target.closest('form')&&!e.target.closest('.cf-nuevo'))sucio=true;calcularAgua();});
hub.addEventListener('change',e=>{if(e.target.matches('[data-cf-elegir]'))mostrar(e.target.value);});
hub.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.cf-nuevo input')){e.preventDefault();e.target.closest('.cf-nuevo').querySelector('[data-cf-agregar]').click();}});
hub.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.cfVista)return mostrar(d.cfVista,true);
 if(d.cfAbrir){b.disabled=true;try{await abrirOtra(d.cfAbrir);}catch(err){console.error(err);}b.disabled=false;return;}
 if(d.cfTema){if((document.documentElement.dataset.theme==='dark')!==(d.cfTema==='dark'))document.querySelector('#nt-theme-switch')?.click();pintar();panel.querySelector(`[data-cf-tema="${d.cfTema}"]`).focus();return;}
 if(d.cfMas!==undefined){leer();borrador[vista].push({titulo:'',texto:''});sucio=true;pintar();[...panel.querySelectorAll('[data-cf-titulo]')].at(-1).focus();return;}
 if(d.cfEjemplos!==undefined){borrador[vista]=structuredClone(EJEMPLOS[vista]);sucio=true;pintar();decir('Revisa los ejemplos y guarda. Aún no los ve nadie.');panel.querySelector('[data-cf-titulo]').focus();return;}
 if(d.cfQuitar!==undefined){leer();borrador[vista].splice(Number(d.cfQuitar),1);sucio=true;pintar();decir('Guarda para aplicar el cambio.');panel.querySelector('[data-cf-mas]').focus();return;}
 if(d.cfBorrarAlimento){const id=b.closest('[data-cf-grupo]').dataset.cfGrupo;leer();borrador.alimentos.propios=borrador.alimentos.propios.filter(f=>f.id!==d.cfBorrarAlimento);sucio=true;repintarGrupos(id,`[data-cf-nuevo="${id}"] input`);decir('Guarda para aplicar el cambio.');return;}
 if(d.cfAgregar){const f=b.closest('.cf-nuevo'),v=k=>f.querySelector(`[data-n=${k}]`).value.trim(),g=CONTABLES.find(x=>x.id===d.cfAgregar),grams=Number(v('grams')),k=Number(v('k'));
  if(!v('name')||!v('unit')||!(grams>=1&&grams<=10000)||v('k')===''||!(k>=0&&k<=10000)){decir(`Completa el nombre, la medida, los gramos y las kcal del alimento de ${exchangeLabels[g.id].toLowerCase()}.`,true);f.querySelector([...f.querySelectorAll('input')].find(i=>!i.value.trim())?`[data-n=${[...f.querySelectorAll('input')].find(i=>!i.value.trim()).dataset.n}]`:'[data-n=grams]').focus();return;}
  leer();borrador.alimentos.propios.push(alimentoPropio(g,{name:v('name'),unit:v('unit'),grams,k}));sucio=true;repintarGrupos(g.id,`[data-cf-nuevo="${g.id}"] input`);decir(`${v('name')||'Alimento'} agregado. Guarda para aplicar el cambio.`);return;}
 if(d.cfOlvido!==undefined){b.disabled=true;try{const {error}=await window.ntSupabase.auth.resetPasswordForEmail(window.ntCuenta.email,{redirectTo:location.origin+location.pathname});if(error)throw error;decir('Te enviamos un enlace a '+window.ntCuenta.email+'.');}catch{decir('No se pudo enviar el enlace. Espera un minuto e intenta de nuevo.',true);}b.disabled=false;}
});
hub.addEventListener('submit',async e=>{
 const f=e.target.closest('[data-cf-form]');if(!f)return;e.preventDefault();const b=f.querySelector('[type=submit]'),k=f.dataset.cfForm;b.disabled=true;decir('Guardando…');
 try{
  if(k==='consulta'){const o=document.querySelector('.nt-consulta-nombre');o.querySelector('input').value=f.nombre.value;const s=o.querySelector('.nt-consulta-aviso');s.textContent='';o.requestSubmit();for(let i=0;i<60&&!s.textContent;i++)await new Promise(r=>setTimeout(r,100));sucio=false;decir(s.textContent||'No se pudo guardar. Intenta de nuevo.',!s.textContent);}
  else if(k==='clave'){const auth=window.ntSupabase.auth,n=f.nueva.value;if(n.length<8)throw new Error('La contraseña nueva necesita 8 caracteres o más.');if(n!==f.repite.value)throw new Error('Las contraseñas nuevas no coinciden.');
   const r=await auth.signInWithPassword({email:window.ntCuenta.email,password:f.actual.value});if(r.error)throw new Error(/rate|too many/i.test(r.error.message)?'Demasiados intentos. Espera unos minutos.':'La contraseña actual no coincide.');
   const {error}=await auth.updateUser({password:n});if(error)throw new Error(/different/i.test(error.message)?'La contraseña nueva debe ser distinta de la actual.':'No se pudo cambiar. Intenta de nuevo.');sucio=false;f.reset();decir('Contraseña cambiada.');}
  else if(k==='mensajes')await guardar({correo:{mensaje:f.mensaje.value},resenas:f.resenas.value});
  else if(k==='agua')await guardar({agua:{activa:f.activa.checked,mlKg:f.mlKg.value===''?null:Number(f.mlKg.value),mlHora:f.mlHora.value===''?null:Number(f.mlHora.value)}});
  else if(k==='grupos'){leer();await guardar({grupos:borrador.grupos,alimentos:borrador.alimentos});}
  else{leer();await guardar({[k]:borrador[k]});}
 }catch(err){decir(err.message,true);}
 b.disabled=false;
});
function montar(){
 if(hub.isConnected)return;document.querySelector('main').append(hub);
 const nav=document.querySelector('.office-rail nav');boton=document.createElement('button');boton.type='button';boton.dataset.ntHub='config';boton.innerHTML=`${icon('sliders-horizontal',{size:20})}Configuración`;nav?.append(boton);
 boton.addEventListener('click',()=>abrirConfiguracion());
 nav?.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b!==boton)cerrar();},true);document.querySelector('#nt-alumnos-abrir')?.addEventListener('click',cerrar,true);
 for(const ev of ['nt-abrir-consulta','nt-abrir-agenda'])document.addEventListener(ev,cerrar,true);
 if(nav)new MutationObserver(()=>{if(hub.hidden)return;nav.querySelectorAll('button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.dataset.ntAntes='1';}});}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
}
new MutationObserver(()=>{if(hub.hidden)limpiar();}).observe(hub,{attributes:true,attributeFilter:['hidden']});
function limpiar(){if(document.documentElement.dataset.ntHub==='config')delete document.documentElement.dataset.ntHub;boton?.classList.remove('active');boton?.removeAttribute('aria-current');}
function cerrar(){if(hub.hidden)return;hub.hidden=true;limpiar();document.querySelectorAll('.office-rail nav button[data-nt-antes]').forEach(b=>{b.classList.add('active');delete b.dataset.ntAntes;});}
export async function abrirConfiguracion(v){
 montar();
 if(hub.hidden){
  for(const s of document.querySelectorAll('main>.nt-hub'))if(s!==hub)s.hidden=true;
  const m=()=>{document.querySelectorAll('.office-rail nav button.active').forEach(b=>{if(b!==boton){b.classList.remove('active');b.removeAttribute('aria-current');if(!b.dataset.ntHub)b.dataset.ntAntes='1';}});boton.classList.add('active');boton.setAttribute('aria-current','page');document.documentElement.dataset.ntHub='config';hub.hidden=false;scrollTo({top:0});};
  if(document.startViewTransition&&!reducido())document.startViewTransition(m);else m();boton.scrollIntoView({inline:'center',block:'nearest'});
 }
 if(sucio&&!v)return;
 try{if(!datos)await cargar();mostrar(v||vista);}catch(e){panel.innerHTML=`<p class="ap-vacio" role="alert">${esc(e.message)}</p>`;}
}
async function cargar(){datos=await pedir();aplicarAjustes(datos.config);}
document.addEventListener('nt-abrir-config',e=>abrirConfiguracion(e.detail?.vista));
// ---------- aviso de novedades ----------
const VISTA='nt-novedad-vista',verNovedades=()=>{try{localStorage.setItem(VISTA,NOVEDADES[0].id);}catch{}document.querySelector('.nt-novedad')?.remove();};
function avisarNovedad(){let v='';try{v=localStorage.getItem(VISTA)||'';}catch{return;}if(v===NOVEDADES[0].id||document.querySelector('.nt-novedad'))return;
 const p=document.createElement('div');p.className='nt-novedad';p.setAttribute('role','note');p.innerHTML=`${icon('sparkles',{size:18})}<p><strong>Novedad:</strong> ${esc(NOVEDADES[0].titulo)}</p><button type="button" class="nt-button subtle" data-nov="ver">Ver novedades</button><button type="button" class="nt-button icon" data-nov="cerrar" aria-label="Cerrar el aviso">${icon('x',{size:18})}</button>`;
 p.addEventListener('click',e=>{const b=e.target.closest('[data-nov]');if(!b)return;verNovedades();if(b.dataset.nov==='ver')abrirConfiguracion('ayuda');});document.querySelector('.nt-barra-cuenta,#nt-barra')?.after(p);}
montar();avisarNovedad();cargar().catch(e=>console.warn('Configuración:',e.message));
