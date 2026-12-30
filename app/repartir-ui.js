// Repartir porciones: la meta del día siempre a la vista y los grupos como fichas que se llevan a cada comida.
// Con mouse se arrastran; en el celular se tocan y se deslizan para quitar; con teclado se toma la ficha y se elige la comida.
import {icon} from './icons.js';
import {estadoMeta,historial} from './calzar.js';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=0)=>Number(n).toLocaleString('es-CL',{maximumFractionDigits:d}),r2=n=>Math.round(n*100)/100;
// 2,5 se lee «2½»; lo que no es media porción se muestra con coma.
export const enMedias=n=>{const v=r2(n),e=Math.floor(v),m=r2(v-e);return m===0?fmt(e):m===.5?(e?fmt(e):'')+'½':fmt(v,2);};
const porciones=n=>enMedias(n)+(n>1?' porciones':' porción');
const CIFRAS=[['k','Energía','kcal'],['p','Proteína','g'],['c','Carbohidratos','g'],['f','Grasa','g']];
export function initRepartir(op){
 const barra=$('#pauta-barra'),caja=$('#pauta-tablero');if(!barra||!caja)return {pintar(){},refrescar(){},recordar(){},vista:()=>'tabla'};
 let vista='tablero',tomada=null,abierta='',clave='';const pasos=historial();
 try{if(localStorage.getItem('nt-pauta-vista')==='tabla')vista='tabla';}catch{}
 const aviso=document.createElement('p');aviso.className='sr-only';aviso.setAttribute('aria-live','polite');barra.after(aviso);const decir=t=>{aviso.textContent=t;};
 const metas=$('#pauta-adecuacion'),deshacer=$('#pauta-deshacer'),resumen=$('#pauta-calce');
 metas.innerHTML=CIFRAS.map(([k,n])=>`<li data-cifra="${k}"><span class="rp-nombre">${n}</span><span class="rp-valor"><b></b><span></span></span><span class="rp-via" aria-hidden="true"><i></i></span><span class="rp-estado"></span></li>`).join('');
 const grupo=id=>op.grupos().find(g=>g.id===id),comida=id=>op.comidas().find(m=>String(m.id)===String(id));
 const asignado=id=>r2(op.comidas().reduce((n,m)=>n+op.porciones(m,id),0));

 // ---------- Meta del día ----------
 function pintarBarra(){
  if(clave!==op.clave()){clave=op.clave();pasos.vaciar();tomada=null;abierta='';}
  const meta=op.meta();barra.hidden=!op.comidas().length||!meta;if(barra.hidden)return;
  const t=op.total(),mal=[];
  for(const [k,n,u] of CIFRAS){const e=estadoMeta(t[k],meta[k]),li=metas.querySelector(`[data-cifra=${k}]`);li.className='es-'+e.id;if(e.id!=='calza'&&e.id!=='sin')mal.push(n.toLowerCase());
   li.querySelector('b').textContent=fmt(t[k]);li.querySelector('.rp-valor span').textContent=` de ${fmt(meta[k])} ${u}`;li.querySelector('i').style.transform=`scaleX(${Math.min(1,e.pct/125)})`;
   li.querySelector('.rp-estado').innerHTML=e.id==='calza'?icon('check',{size:15})+'Calza':e.id==='sin'?'Sin meta':`${e.id==='falta'?'Faltan':'Sobran'} ${fmt(Math.abs(e.dif))}<span>${u}</span>`;}
  barra.classList.toggle('calza',!mal.length);const nombre=op.dia();
  resumen.innerHTML=`<b>${mal.length?'Por ajustar: '+mal.join(', ').replace(/, ([^,]*)$/,' y $1'):'La pauta calza con la meta'}</b>${nombre?`<span>${esc(nombre)}</span>`:''}`;
  deshacer.disabled=!pasos.largo;
  // Solo hace falta cuando las porciones del día (paso 4) no son las que suman las comidas.
  $('#distribute').hidden=!op.grupos().some(g=>Math.abs(g.porciones-asignado(g.id))>.001);
 }

 // ---------- Tablero ----------
 const ficha=(m,g,n)=>`<div class="rp-ficha" data-g="${g.id}" role="group" aria-label="${esc(g.nombre)} en ${esc(m.name)}"><button type="button" class="rp-asa" data-rp-tomar aria-pressed="${tomada?.g===g.id&&String(tomada.de)===String(m.id)}" title="Mover a otra comida"><span class="exchange-dot exchange-${g.id}"></span>${esc(g.nombre)}</button><button type="button" class="rp-paso" data-rp-paso="-.5" aria-label="Quitar media porción de ${esc(g.nombre)}">${icon('minus',{size:16})}</button><output>${enMedias(n)}</output><button type="button" class="rp-paso" data-rp-paso=".5" aria-label="Sumar media porción de ${esc(g.nombre)}">${icon('plus',{size:16})}</button></div>`;
 function dentro(m){
  const gs=op.grupos(),con=gs.filter(g=>op.porciones(m,g.id)>0),sin=gs.filter(g=>!con.includes(g)&&g.activo),ab=String(abierta)===String(m.id);
  return con.map(g=>ficha(m,g,op.porciones(m,g.id))).join('')
  +(tomada?String(tomada.de)===String(m.id)?'':`<button type="button" class="rp-aqui" data-rp-aqui>${icon('plus',{size:16})}${tomada.de?'Mover aquí':'Poner aquí'}</button>`
   :sin.length?`<button type="button" class="rp-mas" data-rp-agregar aria-expanded="${ab}">${icon(ab?'x':'plus',{size:16})}${ab?'Listo':con.length?'Agregar':'Agregar grupos'}</button>`:'')
  +(ab&&!tomada?`<div class="rp-opciones" role="group" aria-label="Grupos para ${esc(m.name)}">${sin.map(g=>`<button type="button" data-rp-suma="${g.id}"><span class="exchange-dot exchange-${g.id}"></span>${esc(g.nombre)}</button>`).join('')}</div>`:'');
 }
 const kcal=m=>{const t=op.totalDe(m);return `<b>${fmt(t.k)}</b> kcal<span> · ${fmt(t.p)} g prot.</span>`;};
 const tarjeta=(m,i,n)=>`<article class="rp-comida" data-rp-comida="${m.id}"><div class="rp-cab"><input class="rp-titulo" aria-label="Nombre del tiempo de comida ${i+1}" data-meal-name="${m.id}" value="${esc(m.name)}" maxlength="80"><span class="rp-horas"><input aria-label="Hora de inicio de ${esc(m.name)}" data-meal-time="${m.id}" type="time" value="${esc(m.time)}"><span aria-hidden="true">–</span><input aria-label="Hora de fin de ${esc(m.name)}" data-meal-end="${m.id}" type="time" value="${esc(m.end||'')}"></span><span class="rp-kcal">${kcal(m)}</span><button type="button" class="rp-icono" data-delete-meal="${m.id}" aria-label="Eliminar ${esc(m.name)}" title="Eliminar">${icon('trash-2',{size:16})}</button></div><div class="rp-fichas">${dentro(m)}</div><textarea aria-label="Preparación de ${esc(m.name)}" rows="1" maxlength="4000" data-meal-example="${m.id}" placeholder="Qué comer: ejemplo o preparación">${esc(m.example||'')}</textarea></article>`;
 function paleta(){
  const gs=op.grupos().filter(g=>g.activo);
  return gs.map(g=>{const a=asignado(g.id),q=r2(g.porciones-a),quieta=!a&&q<=0;return `<button type="button" class="rp-grupo${q>0?' con-resto':''}${quieta?' sin-uso':''}" data-rp-grupo="${g.id}" aria-pressed="${tomada?.g===g.id&&!tomada.de}"><span class="exchange-dot exchange-${g.id}"></span><span>${esc(g.nombre)}</span><small>${q>0?`quedan ${enMedias(q)}`:a?enMedias(a):'0'}</small></button>`;}).join('');
 }
 const guia=()=>{const n=tomada?esc(grupo(tomada.g)?.nombre):'';return tomada?`<b>${n}</b> ${tomada.de?'se mueve a la comida que elijas.':'lista: elige la comida.'} <button type="button" class="rp-soltar" data-rp-soltar>Cancelar</button>${tomada.de?'<button type="button" class="rp-soltar" data-rp-quitar>Quitar de esta comida</button>':''}`:'<span class="rp-con-mouse">Arrastra un grupo a una comida, o tócalo y elige dónde va.</span><span class="rp-con-dedo">Toca un grupo y elige la comida. Desliza una ficha a la izquierda para quitarla.</span>';};
 function pintarPaleta(){const p=caja.querySelector('.rp-paleta'),q=caja.querySelector('.rp-guia');if(!p)return;p.innerHTML=paleta();q.innerHTML=guia();}
 function pintar(){
  for(const b of document.querySelectorAll('[data-pauta-vista]'))b.setAttribute('aria-pressed',b.dataset.pautaVista===vista);
  caja.hidden=vista!=='tablero'||!op.comidas().length;$('#pauta-vistas').hidden=!op.comidas().length;
  if(caja.hidden){caja.innerHTML='';pintarBarra();return;}
  pintarBarra();const ms=op.comidas();
  caja.innerHTML=`<div class="rp-grupos"><div class="rp-paleta" role="group" aria-label="Grupos para repartir">${paleta()}</div><p class="rp-guia">${guia()}</p></div><div class="rp-comidas">${ms.map((m,i)=>tarjeta(m,i,ms.length)).join('')}</div>`;
 }
 // Solo se redibuja la comida que cambió: con muchas comidas y grupos sigue siendo inmediato.
 function pintarComida(id){const m=comida(id),el=caja.querySelector(`[data-rp-comida="${id}"]`);if(!m||!el)return;el.querySelector('.rp-fichas').innerHTML=dentro(m);el.querySelector('.rp-kcal').innerHTML=kcal(m);}
 const pintarTodas=()=>{for(const m of op.comidas())pintarComida(m.id);pintarPaleta();};
 let espera=0;const cerrar=()=>{clearTimeout(espera);espera=setTimeout(()=>{espera=0;op.recalcular();},160);};
 function recordar(foto){pasos.guardar(foto||op.foto());deshacer.disabled=false;}
 // Las porciones del día siguen a las comidas: si ya estaban repartidas, siguen repartidas; si se pasa, el total sube.
 function poner(id,g,n,{callado=false}={}){
  const m=comida(id);if(!m)return;const antes=asignado(g),del=grupo(g).porciones,v=Math.min(100,Math.max(0,r2(n)));op.poner(m,g,v);
  const ahora=asignado(g);if(ahora>del||Math.abs(antes-del)<.001||antes>del)op.delDia(g,ahora);
  if(callado)return;pintarComida(id);pintarPaleta();pintarBarra();cerrar();op.guardar();
 }
 const nombre=g=>grupo(g)?.nombre||'';
 function sumar(id,g){const m=comida(id),q=r2(grupo(g).porciones-asignado(g)),n=q>0&&q<1?q:1;recordar();poner(id,g,op.porciones(m,g)+n);decir(`${nombre(g)}: ${porciones(op.porciones(m,g))} en ${m.name}.`);}
 function mover(de,a,g){if(String(de)===String(a))return;const o=comida(de),d=comida(a),n=op.porciones(o,g);if(!n||!d)return;recordar();op.poner(o,g,0);op.poner(d,g,Math.min(100,r2(op.porciones(d,g)+n)));pintarComida(de);pintarComida(a);pintarPaleta();pintarBarra();cerrar();op.guardar();decir(`${nombre(g)} pasó de ${o.name} a ${d.name}.`);}
 function quitar(id,g){const m=comida(id);recordar();poner(id,g,0);decir(`Quitaste ${nombre(g)} de ${m.name}. Puedes deshacer.`);}
 function soltar(){tomada=null;pintarTodas();}
 function volver(){const f=pasos.sacar();if(!f)return;tomada=null;op.volver(f);decir('Último cambio deshecho.');deshacer.disabled=!pasos.largo;}
 const enfocar=s=>caja.querySelector(s)?.focus({preventScroll:true}),deComida=id=>`[data-rp-comida="${id}"]`;

 barra.addEventListener('click',e=>{const b=e.target.closest('button');if(b===deshacer){volver();if(deshacer.disabled)$('#pauta-prellenar').focus();}});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-pauta-vista]');if(!b||b.dataset.pautaVista===vista)return;vista=b.dataset.pautaVista;try{localStorage.setItem('nt-pauta-vista',vista);}catch{}tomada=null;op.dibujar();});
 let arrastre=null,ignorar=0;
 caja.addEventListener('click',e=>{
  if(Date.now()<ignorar)return;const b=e.target.closest('button');if(!b)return;const id=b.closest('[data-rp-comida]')?.dataset.rpComida,g=b.closest('.rp-ficha')?.dataset.g,d=b.dataset;
  if(d.rpGrupo){const otra=!(tomada?.g===d.rpGrupo&&!tomada.de);tomada=otra?{g:d.rpGrupo,de:null}:null;abierta='';pintarTodas();enfocar(`[data-rp-grupo="${d.rpGrupo}"]`);if(tomada)decir(`${nombre(d.rpGrupo)} tomada. Elige la comida.`);}
  else if(d.rpTomar!==undefined){tomada=tomada?.g===g&&tomada.de===id?null:{g,de:id};abierta='';pintarTodas();enfocar(`${deComida(id)} [data-g="${g}"] .rp-asa`);if(tomada)decir(`${nombre(g)} tomada. Elige a qué comida va.`);}
  else if(d.rpAqui!==undefined){const t=tomada;tomada=null;if(t.de)mover(t.de,id,t.g);else sumar(id,t.g);pintarTodas();enfocar(`${deComida(id)} [data-g="${t.g}"] .rp-asa`);}
  else if(d.rpSoltar!==undefined)soltar();
  else if(d.rpQuitar!==undefined){const t=tomada;tomada=null;quitar(t.de,t.g);pintarTodas();enfocar(`${deComida(t.de)} [data-rp-agregar]`);}
  else if(d.rpPaso){const m=comida(id);recordar();const n=r2(Math.max(0,op.porciones(m,g)+Number(d.rpPaso)));poner(id,g,n);enfocar(n?`${deComida(id)} [data-g="${g}"] [data-rp-paso="${d.rpPaso}"]`:`${deComida(id)} [data-rp-agregar]`);decir(n?`${nombre(g)}: ${porciones(n)} en ${m.name}.`:`${nombre(g)} ya no está en ${m.name}.`);}
  else if(d.rpAgregar!==undefined){const era=abierta;abierta=String(abierta)===id?'':id;if(era&&era!==id)pintarComida(era);pintarComida(id);enfocar(`${deComida(id)} [data-rp-agregar]`);}
  else if(d.rpSuma){sumar(id,d.rpSuma);enfocar(`${deComida(id)} .rp-opciones button`)??0;}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(tomada||arrastre)){const t=tomada;fin();if(t){soltar();enfocar(t.de?`${deComida(t.de)} [data-g="${t.g}"] .rp-asa`:`[data-rp-grupo="${t.g}"]`);}}
  else if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&caja.offsetParent&&!e.target.closest('input,textarea,select')&&pasos.largo){e.preventDefault();volver();}});

 // ---------- Arrastrar con mouse o lápiz, deslizar con el dedo ----------
 function fin(){if(!arrastre)return;arrastre.sombra?.remove();arrastre.el.style.transform='';arrastre.el.classList.remove('rp-sale','rp-viaja');caja.querySelector('.rp-sobre')?.classList.remove('rp-sobre');document.body.classList.remove('rp-arrastrando');cancelAnimationFrame(arrastre.cuadro);arrastre=null;}
 caja.addEventListener('pointerdown',e=>{if(e.button||e.pointerType!=='touch'&&e.target.closest('.rp-paso'))return;const el=e.target.closest('.rp-ficha,.rp-grupo');if(!el)return;const id=el.closest('[data-rp-comida]')?.dataset.rpComida||null,dedo=e.pointerType==='touch';if(dedo&&!id)return;
  arrastre={el,id,g:el.dataset.g||el.dataset.rpGrupo,x:e.clientX,y:e.clientY,dedo,p:e.pointerId,activo:false};});
 addEventListener('pointermove',e=>{const a=arrastre;if(!a||e.pointerId!==a.p)return;const dx=e.clientX-a.x,dy=e.clientY-a.y;
  if(a.dedo){if(!a.activo&&(Math.abs(dx)<10||Math.abs(dy)>Math.abs(dx)))return;a.activo=true;a.dx=Math.min(0,dx);a.el.style.transform=`translateX(${a.dx}px)`;a.el.classList.toggle('rp-sale',a.dx<-70);return;}
  if(!a.activo){if(Math.hypot(dx,dy)<6)return;a.activo=true;const c=a.el.getBoundingClientRect();a.sombra=document.createElement('div');a.sombra.className='rp-sombra';a.sombra.innerHTML=`<span class="exchange-dot exchange-${a.g}"></span>${esc(nombre(a.g))}`;document.body.append(a.sombra);a.el.classList.add('rp-viaja');document.body.classList.add('rp-arrastrando');
   const correr=()=>{if(arrastre!==a)return;const v=a.py<150?-10:a.py>innerHeight-90?10:0;if(v)scrollBy(0,v);a.cuadro=requestAnimationFrame(correr);};correr();}
  a.py=e.clientY;a.sombra.style.transform=`translate(${e.clientX+12}px,${e.clientY+10}px)`;
  const sobre=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-rp-comida]'),ya=caja.querySelector('.rp-sobre');if(ya!==sobre){ya?.classList.remove('rp-sobre');if(sobre&&sobre.dataset.rpComida!==a.id)sobre.classList.add('rp-sobre');}
 },{passive:true});
 addEventListener('pointerup',e=>{const a=arrastre;if(!a||e.pointerId!==a.p)return;const {activo,dedo,dx,id,g}=a,dest=activo&&!dedo?document.elementFromPoint(e.clientX,e.clientY):null;fin();if(!activo)return;ignorar=Date.now()+80;
  if(dedo){if(dx<-70)quitar(id,g);return;}
  const a2=dest?.closest('[data-rp-comida]')?.dataset.rpComida;tomada=null;if(a2){id?mover(id,a2,g):sumar(a2,g);}else if(id&&dest?.closest('.rp-grupos'))quitar(id,g);});
 addEventListener('pointercancel',fin);
 return {pintar,refrescar(){pintarBarra();if(!caja.hidden&&!arrastre)pintarPaleta();},recordar,vista:()=>vista};
}
