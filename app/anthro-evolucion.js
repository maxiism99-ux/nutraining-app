// Evolución entre controles: resumen por indicador (valor, cambio y tendencia), gráfico de la métrica
// elegida, composición del peso (masa grasa + masa libre de grasa) por control, tabla de controles y
// tabla de pliegues por sitio. Solo une controles comparables (mismo protocolo y método).
// Colores de series validados (claro y oscuro) en anthro-evolucion.css: --ev-s1 azul, --ev-s2 naranja.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=1)=>Number.isFinite(n)?n.toLocaleString('es-CL',{maximumFractionDigits:d,minimumFractionDigits:0}):'—';
const MESES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const fechaCorta=(d,anio=false)=>{const [y,m,dd]=String(d).split('-');return `${Number(dd)} ${MESES[Number(m)-1]}${anio?' '+y.slice(2):''}`;};
const fechaLarga=d=>{const [y,m,dd]=String(d).split('-');return `${Number(dd)} ${MESES[Number(m)-1]} ${y}`;};
const unidadDelta=u=>u==='%'?'pp':u;
function delta(n,u,d=1){if(n===null||!Number.isFinite(n))return '<span class="ev-delta es-nada">—</span>';const r=Math.round(n*10**d)/10**d;
 if(r===0)return `<span class="ev-delta es-igual">= sin cambio</span>`;
 return `<span class="ev-delta ${r>0?'sube':'baja'}"><span aria-hidden="true">${r>0?'▲':'▼'}</span> ${r>0?'+':'−'}${fmt(Math.abs(r),d)} ${esc(unidadDelta(u))}</span>`;}
// Marcas de eje "redondas" (1, 2, 2,5, 5 × 10^n).
function marcas(lo,hi,n=4){const paso0=(hi-lo)/n||1,p=10**Math.floor(Math.log10(paso0)),paso=[1,2,2.5,5,10].map(k=>k*p).find(k=>k>=paso0);
 const a=Math.floor(lo/paso)*paso,b=Math.ceil(hi/paso)*paso,out=[];for(let v=a;v<=b+paso/2;v+=paso)out.push(Math.round(v*1e6)/1e6);return out;}
const tiempo=c=>Date.parse(c.date+'T12:00:00Z');

const RESUMEN=[['weight','Peso','kg',1],['fatPct','Grasa corporal','%',1],['musclePct','Músculo / peso','%',1],['ffm','Masa libre de grasa','kg',1],['sum8','Σ8 pliegues','mm',1],['waist','Cintura','cm',1],['ibFatPct','Grasa · bioimpedancia','%',1],['ibSmm','Músculo · bioimpedancia','kg',1]];

function chispa(serie){
 if(serie.length<2)return '<svg class="ev-chispa" viewBox="0 0 120 32" aria-hidden="true"></svg>';
 const vs=serie.map(s=>s.v),lo=Math.min(...vs),hi=Math.max(...vs),r=hi-lo||1,t0=serie[0].t,t1=serie.at(-1).t;
 const pt=s=>[4+(s.t-t0)/((t1-t0)||1)*112,4+(hi-s.v)/r*24];const ps=serie.map(pt);
 return `<svg class="ev-chispa" viewBox="0 0 120 32" aria-hidden="true"><polyline points="${ps.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')}"/><circle cx="${ps.at(-1)[0].toFixed(1)}" cy="${ps.at(-1)[1].toFixed(1)}" r="3.5"/></svg>`;
}

function resumen(controles,comparable,modo,elegida){
 const ult=controles.at(-1);
 const tiles=RESUMEN.filter(([k])=>controles.some(c=>Number.isFinite(c.result?.[k]))).slice(0,6).map(([k,l,u,d])=>{
  const con=controles.filter(c=>Number.isFinite(c.result?.[k])),actual=con.at(-1);
  // Tendencia: solo el tramo final de controles comparables entre sí.
  let tramo=[actual];for(let i=con.length-2;i>=0;i--){if(comparable(con[i],tramo[0],k))tramo.unshift(con[i]);else break;}
  const ref=modo==='first'?tramo[0]:tramo.at(-2),cambio=ref&&ref!==actual?actual.result[k]-ref.result[k]:null;
  const viejo=actual!==ult;
  return `<button type="button" class="ev-dato${k===elegida?' es-elegida':''}" data-ev-metrica="${k}" aria-pressed="${k===elegida}">
   <span class="ev-dato-nombre">${esc(l)}</span>
   <span class="ev-dato-valor">${fmt(actual.result[k],d)}<small>${esc(u)}</small></span>
   ${delta(cambio,u,d)}
   <span class="ev-dato-ref">${ref&&ref!==actual?(modo==='first'?'desde el primer control, ':'desde el control del ')+fechaCorta(ref.date):'Sin control comparable'}${viejo?' · medido el '+fechaCorta(actual.date):''}</span>
   ${chispa(tramo.map(c=>({t:tiempo(c),v:c.result[k]})))}
  </button>`;}).join('');
 return tiles?`<div class="ev-resumen" role="group" aria-label="Indicadores: toca uno para verlo en el gráfico">${tiles}</div>`:'';
}

function grafico(controles,metrica,comparable,ancho,modo){
 const [k,l,u]=metrica,data=controles.filter(c=>Number.isFinite(c.result?.[k]));
 if(!data.length)return `<div class="chart-empty">El gráfico aparecerá al guardar medidas de ${esc(l.toLowerCase())}.</div>`;
 const w=Math.max(320,ancho||860),h=230,izq=40,der=24,arr=14,abj=34,vs=data.map(c=>c.result[k]),min=Math.min(...vs),max=Math.max(...vs),pad=Math.max((max-min)*.25,u==='%'?1:u==='kg'?1:2);
 const ticks=marcas(Math.max(0,min-pad),max+pad,3),lo=ticks[0],hi=ticks.at(-1),t0=tiempo(data[0]),t1=tiempo(data.at(-1)),varios=data.length>1;
 const x=c=>varios?izq+(tiempo(c)-t0)/((t1-t0)||1)*(w-izq-der):izq+(w-izq-der)/2,y=v=>arr+(hi-v)/((hi-lo)||1)*(h-arr-abj);
 const anios=new Set(data.map(c=>c.date.slice(0,4))).size>1;
 const rejilla=ticks.map((v,i)=>`<line class="ev-rejilla${i===0?' es-base':''}" x1="${izq}" x2="${w-der}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="ev-eje" x="${izq-8}" y="${(y(v)+4).toFixed(1)}" text-anchor="end">${fmt(v,2)}</text>`).join('');
 const tramos=[];let actual=[data[0]];for(let i=1;i<data.length;i++){if(comparable(data[i-1],data[i],k))actual.push(data[i]);else{tramos.push(actual);actual=[data[i]];}}tramos.push(actual);
 const base=y(lo),gid='ev-grad-'+k;
 const lineas=tramos.filter(t=>t.length>1).map(t=>{const p=t.map(c=>`${x(c).toFixed(1)},${y(c.result[k]).toFixed(1)}`);
  return `<path class="ev-area" fill="url(#${gid})" d="M${x(t[0]).toFixed(1)},${base} L${p.join(' L')} L${x(t.at(-1)).toFixed(1)},${base} Z"/><polyline class="ev-linea" points="${p.join(' ')}"/>`;}).join('');
 const paso=Math.max(1,Math.ceil(data.length/(w<520?3:7)));
 const ejeX=data.map((c,i)=>(i%paso===0&&data.length-1-i>=paso)||i===data.length-1?`<text class="ev-eje" x="${x(c).toFixed(1)}" y="${h-10}" text-anchor="${i===0&&varios?'start':i===data.length-1&&varios?'end':'middle'}">${esc(fechaCorta(c.date,anios))}</text>`:'').join('');
 const puntos=data.map((c,i)=>`<circle class="ev-punto${i===data.length-1?' es-ultimo':''}" cx="${x(c).toFixed(1)}" cy="${y(c.result[k]).toFixed(1)}" r="${i===data.length-1?5:3.5}"/>`).join('');
 const info=data.map(c=>({x:+x(c).toFixed(1),y:+y(c.result[k]).toFixed(1),f:fechaLarga(c.date),v:fmt(c.result[k],2)+' '+u}));
 // Cabecera: el valor actual grande y su cambio total en el tramo comparable.
 const fin=data.at(-1);let tramo=[fin];for(let i=data.length-2;i>=0;i--){if(comparable(data[i],tramo[0],k))tramo.unshift(data[i]);else break;}
 const ref=modo==='first'?tramo[0]:tramo.at(-2),cambio=ref&&ref!==fin?fin.result[k]-ref.result[k]:null;
 return `<div class="ev-titular"><span class="ev-titular-valor">${fmt(fin.result[k],1)}<small>${esc(u)}</small></span>${delta(cambio,u,1)}<span class="ev-titular-ref">${ref&&ref!==fin?(modo==='first'?'desde el primer control, ':'desde el ')+fechaLarga(ref.date):'un solo control comparable'}</span></div>
 <div class="ev-lienzo" data-ev-puntos='${esc(JSON.stringify(info))}'>
  <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Evolución de ${esc(l)} en ${esc(u)}: ${data.map(c=>fechaLarga(c.date)+' '+fmt(c.result[k],1)).join('; ')}"><defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="ev-grad-a"/><stop offset="1" class="ev-grad-b"/></linearGradient></defs>${rejilla}${lineas}<line class="ev-guia" x1="0" x2="0" y1="${arr}" y2="${h-abj}" visibility="hidden"/>${puntos}${ejeX}<rect class="ev-captura" x="${izq}" y="0" width="${w-izq-der}" height="${h}"/></svg>
  <div class="ev-tip" role="presentation" hidden></div></div>`;
}

function composicion(controles){
 const data=controles.filter(c=>Number.isFinite(c.result?.fatMass)&&Number.isFinite(c.result?.ffm)).slice(-8).reverse();
 if(!data.length)return '';
 const tope=Math.max(...data.map(c=>c.result.fatMass+c.result.ffm)),anios=new Set(data.map(c=>c.date.slice(0,4))).size>1;
 const filas=data.map((c,i)=>{const g=c.result.fatMass,l=c.result.ffm,p=g+l,pg=g/p*100,pl=100-pg;
  return `<li class="ev-comp-fila${i===0?' es-ultimo':''}" tabindex="0" aria-label="${esc(fechaLarga(c.date))}: peso ${fmt(p,1)} kg, masa libre de grasa ${fmt(l,1)} kg (${fmt(pl,1)} %), masa grasa ${fmt(g,1)} kg (${fmt(pg,1)} %)">
   <span class="ev-comp-fecha">${esc(fechaCorta(c.date,anios))}</span>
   <span class="ev-comp-pista"><span class="ev-comp-barra" style="width:${(p/tope*100).toFixed(2)}%">
    <span class="ev-seg ev-s1" style="flex:${pl.toFixed(2)}"><span>${fmt(l,1)} kg</span></span><span class="ev-seg ev-s2" style="flex:${pg.toFixed(2)}"><span>${fmt(pg,1)} %</span></span>
   </span></span>
   <span class="ev-comp-peso">${fmt(p,1)} <small>kg</small></span>
  </li>`;}).join('');
 return `<section class="ev-bloque" aria-labelledby="ev-comp-titulo">
  <div class="ev-bloque-cab"><div><h3 id="ev-comp-titulo">Composición del peso</h3><p>Cada barra es un control, del más reciente al más antiguo. El largo es el peso; las partes, de qué está hecho.</p></div>
  <ul class="ev-leyenda"><li><span class="ev-llave ev-s1"></span>Masa libre de grasa (kg)</li><li><span class="ev-llave ev-s2"></span>Masa grasa (% del peso)</li></ul></div>
  <ol class="ev-comp">${filas}</ol>
 </section>`;
}

function tablaControles(controles,comparable,modo){
 const cols=[['weight','Peso','kg',1],['waist','Cintura','cm',1],['sum8','Σ8','mm',1],['fatPct','Grasa','%',1],['fatMass','Masa grasa','kg',1],['ffm','Libre de grasa','kg',1],['musclePct','Músculo','%',1],['muscle','Músculo','kg',1]]
  .filter(([k])=>controles.some(c=>Number.isFinite(c.result?.[k])));
 const filas=controles.map((c,i)=>{const ref=modo==='first'?controles[0]:controles[i-1];
  return `<tr${i===controles.length-1?' class="es-ultimo"':''}><th scope="row"><button class="history-edit" data-control-edit="${esc(c.id)}">${esc(fechaLarga(c.date))}</button>${c.measurements?.evaluator?`<small>${esc(c.measurements.evaluator)}</small>`:''}</th>`+
   cols.map(([k,,u,d])=>{const v=c.result?.[k],ok=i>0&&ref&&ref!==c&&comparable(c,ref,k)&&Number.isFinite(v)&&Number.isFinite(ref.result?.[k]);
    return `<td><span class="ev-num">${fmt(v,d)}</span>${i>0?delta(ok?v-ref.result[k]:null,u,d):''}</td>`;}).join('')+`</tr>`;}).join('');
 return `<section class="ev-bloque" aria-labelledby="ev-tabla-titulo">
  <div class="ev-bloque-cab"><div><h3 id="ev-tabla-titulo">Tabla de controles</h3><p>Valor de cada control y, debajo, el cambio ${modo==='first'?'desde el primer control':'desde el control anterior'}. Toca una fecha para abrir ese control.</p></div>
  <button type="button" class="quiet ev-csv" data-ev-csv>Descargar tabla (CSV)</button></div>
  <div class="table-scroll ev-tabla-marco"><table id="anthro-history" class="ev-tabla"><thead><tr><th scope="col">Control</th>${cols.map(([,l,u])=>`<th scope="col">${esc(l)} <small>${esc(u)}</small></th>`).join('')}</tr></thead><tbody>${filas}</tbody></table></div>
 </section>`;
}

function tablaPliegues(controles,sitios,mediaDe){
 const ult=controles.slice(-5),filas=sitios.map(([k,l])=>[k,l,ult.map(c=>mediaDe(c,k))]).filter(([,,vs])=>vs.some(Number.isFinite));
 if(!filas.length||!ult.length)return '';
 const cuerpo=filas.map(([k,l,vs])=>{const a=vs.find(Number.isFinite),b=[...vs].reverse().find(Number.isFinite),cambio=vs.filter(Number.isFinite).length>1?b-a:null;
  return `<tr><th scope="row">${esc(l.replace(/\s*\((ISAK|JP)\)/,''))}</th>${vs.map(v=>`<td><span class="ev-num">${fmt(v,1)}</span></td>`).join('')}<td>${delta(cambio,'mm',1)}</td></tr>`;}).join('');
 const sumas=ult.map(c=>filas.every(([k])=>Number.isFinite(mediaDe(c,k)))?filas.reduce((n,[k])=>n+mediaDe(c,k),0):null);
 return `<section class="ev-bloque" aria-labelledby="ev-pliegues-titulo">
  <div class="ev-bloque-cab"><div><h3 id="ev-pliegues-titulo">Pliegues por sitio</h3><p>Media de las tomas de cada sitio, en milímetros${ult.length<controles.length?', últimos '+ult.length+' controles':''}.</p></div></div>
  <div class="table-scroll ev-tabla-marco"><table class="ev-tabla ev-tabla-pliegues"><thead><tr><th scope="col">Sitio</th>${ult.map(c=>`<th scope="col">${esc(fechaCorta(c.date,true))}</th>`).join('')}<th scope="col">Cambio</th></tr></thead>
  <tbody>${cuerpo}</tbody><tfoot><tr><th scope="row">Suma</th>${sumas.map(s=>`<td><span class="ev-num">${fmt(s,1)}</span></td>`).join('')}<td>${delta(sumas.filter(Number.isFinite).length>1?[...sumas].reverse().find(Number.isFinite)-sumas.find(Number.isFinite):null,'mm',1)}</td></tr></tfoot></table></div>
 </section>`;
}

export function evolucionHTML({controles,metrica,metricas,modo,comparable,sitios,mediaDe,ancho}){
 if(!controles.length)return `<div class="ev-vacio"><p><b>Aún no hay controles.</b> Guarda el primer control de este paciente y aquí verás su evolución: indicadores, gráficos y tablas.</p></div>`;
 const m=metricas.find(x=>x[0]===metrica)||metricas[0];
 return `${resumen(controles,comparable,modo,metrica)}
 <section class="ev-bloque" aria-labelledby="ev-graf-titulo"><div class="ev-bloque-cab"><div><h3 id="ev-graf-titulo">${esc(m[1])}${m[2]?` <small>${esc(m[2])}</small>`:''}</h3><p>Cada punto es un control; pasa el mouse para ver su fecha y valor. Solo se unen controles medidos con el mismo método.</p></div></div>${grafico(controles,m,comparable,ancho,modo)}</section>
 ${composicion(controles)}
 ${tablaControles(controles,comparable,modo)}
 ${tablaPliegues(controles,sitios,mediaDe)}`;
}

// CSV de todos los controles con todas las métricas (para Excel o para compartir con otro profesional).
export function csvControles(controles,metricas){
 const c=v=>{const s=String(v??'');return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
 const num=v=>Number.isFinite(v)?String(Math.round(v*100)/100).replace('.',','):'';
 const filas=[['Fecha','Evaluador',...metricas.map(([,l,u])=>u?`${l} (${u})`:l)]].concat(controles.map(x=>[x.date,x.measurements?.evaluator||'',...metricas.map(([k])=>num(x.result?.[k]))]));
 return '﻿'+filas.map(f=>f.map(c).join(';')).join('\r\n');
}

// Tooltip y cruz al pasar el mouse o el dedo (una sola vez por documento).
let activo=false;
export function activarEvolucion(){
 if(activo)return;activo=true;
 const mostrar=(tip,html,px,py,caja)=>{tip.innerHTML=html;tip.hidden=false;const tw=tip.offsetWidth,th=tip.offsetHeight;
  let l=px+14,t=py-th-12;if(l+tw>caja.width-4)l=px-tw-14;if(t<4)t=py+14;tip.style.left=Math.max(4,l)+'px';tip.style.top=t+'px';};
 const mover=e=>{
  const lienzo=e.target.closest?.('.ev-lienzo');if(!lienzo)return;
  const svg=lienzo.querySelector('svg'),tip=lienzo.querySelector('.ev-tip'),caja=lienzo.getBoundingClientRect(),esc2=caja.width/Number(svg.viewBox.baseVal.width||caja.width);
  const col=e.target.closest('.ev-col');
  lienzo.querySelectorAll('.ev-col.es-foco').forEach(g=>g!==col&&g.classList.remove('es-foco'));
  if(col){const d=JSON.parse(col.dataset.evCol);col.classList.add('es-foco');
   mostrar(tip,`<b>${esc(d.f)}</b><span class="ev-tip-fila"><i class="ev-llave ev-s2"></i>Masa grasa <b>${d.g} kg</b> · ${d.gp} %</span><span class="ev-tip-fila"><i class="ev-llave ev-s1"></i>Libre de grasa <b>${d.l} kg</b></span><span class="ev-tip-fila">Peso <b>${d.p} kg</b></span>`,d.x*esc2,d.y*esc2,caja);return;}
  if(!lienzo.dataset.evPuntos)return;
  const pts=JSON.parse(lienzo.dataset.evPuntos),mx=(e.clientX-caja.left)/esc2;let p=pts[0];for(const q of pts)if(Math.abs(q.x-mx)<Math.abs(p.x-mx))p=q;
  const g=svg.querySelector('.ev-guia');g.setAttribute('x1',p.x);g.setAttribute('x2',p.x);g.setAttribute('visibility','visible');
  svg.querySelectorAll('.ev-punto').forEach(c=>c.classList.toggle('es-foco',Number(c.getAttribute('cx'))===p.x));
  mostrar(tip,`<b>${esc(p.f)}</b><span class="ev-tip-fila">${esc(p.v)}</span>`,p.x*esc2,p.y*esc2,caja);
 };
 const salir=e=>{const lienzo=e.target.closest?.('.ev-lienzo');if(!lienzo||lienzo.contains(e.relatedTarget))return;
  lienzo.querySelector('.ev-tip').hidden=true;lienzo.querySelector('.ev-guia')?.setAttribute('visibility','hidden');
  lienzo.querySelectorAll('.es-foco').forEach(x=>x.classList.remove('es-foco'));};
 document.addEventListener('pointermove',mover);document.addEventListener('pointerdown',mover);document.addEventListener('pointerout',salir);
}
