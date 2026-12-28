// Pauta por tipo de día: moldes, reparto según el horario de entrenamiento, adecuación y suplementos.
// Solo cálculos y validación, sin IA. Todo queda editable: el profesional decide.
import {groups,distributeExchanges,defaultMealTimes} from './core.js';
import {tiposDia,suplementos} from './metricas-deportivas.js';

const fallo=t=>{throw new Error(t||'Revisa los tipos de día de la pauta. Hay un valor fuera de rango.');};
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const texto=(v,max)=>{if(v===undefined||v===null)return '';if(typeof v!=='string'||v.length>max)fallo();return v;};
const aMin=h=>Number(h.slice(0,2))*60+Number(h.slice(3)),aHora=m=>{const x=((Math.round(m)%1440)+1440)%1440;return String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');};
const conHora=h=>/^([01]\d|2[0-3]):[0-5]\d$/.test(h||'');

// ---------- Moldes ----------
export const MAX_MOLDES=8;
export const moldesVacios=()=>({porTipo:false,actual:'',lista:[],dias:Array(7).fill('')});
export const nuevoIdMolde=()=>'molde-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
/* Valida los moldes. «comidas» y «porciones» son las mismas reglas de la pauta (las entrega workspace-data). */
export function validarMoldes(raw,{comidas,porciones}){
 if(raw===undefined||raw===null)return moldesVacios();
 if(!obj(raw)||!Array.isArray(raw.lista)||raw.lista.length>MAX_MOLDES||!Array.isArray(raw.dias)||raw.dias.length!==7)fallo();
 const cifra=(v,max)=>{const n=Number(v);if(typeof v==='boolean'||!Number.isFinite(n)||n<0||n>max)fallo();return n;};
 const lista=raw.lista.map(m=>{if(!obj(m)||!/^[a-z0-9-]{1,40}$/.test(m.id||''))fallo();const nombre=texto(m.nombre,60).trim();if(!nombre)fallo('Ponle un nombre a cada tipo de día.');
  if(m.tipo&&!tiposDia.some(t=>t.id===m.tipo))fallo();
  const o=m.objetivo;if(o!==undefined&&o!==null&&!obj(o))fallo();
  return {id:m.id,nombre,tipo:m.tipo||'',alDia:m.alDia===true,counts:porciones(m.counts),meals:comidas(m.meals),objetivo:o?{k:cifra(o.k,20000),...Object.fromEntries(['c','p','f'].map(k=>[k,cifra(o[k],3000)])),...Object.fromEntries(['cho','pro','fat'].map(k=>[k,cifra(o[k],100)]))}:null};});
 const ids=new Set(lista.map(m=>m.id));if(ids.size!==lista.length)fallo();
 const dias=raw.dias.map(d=>ids.has(d)?d:lista[0]?.id||'');
 return {porTipo:raw.porTipo===true&&lista.length>0,actual:ids.has(raw.actual)?raw.actual:lista[0]?.id||'',lista,dias};
}
/* Primeros moldes a partir de la semana: uno por cada tipo de día presente. El más frecuente queda primero. */
export function moldesDeSemana(tipos,porDia){
 const orden=[...tipos].sort((a,b)=>porDia.filter(t=>t===b.id).length-porDia.filter(t=>t===a.id).length);
 const lista=orden.length?orden.map(t=>({id:nuevoIdMolde(),nombre:t.nombre,tipo:t.id})):[{id:nuevoIdMolde(),nombre:'Pauta base',tipo:''}];
 return {lista,dias:Array.from({length:7},(_,i)=>(lista.find(m=>m.tipo===porDia[i])||lista[0]).id)};
}
/* Día que se usa de referencia para los horarios: entre los asignados al molde, el que tiene más sesiones con hora. */
export function diaReferencia(dias){
 const con=dias.map(d=>({d,n:d.sesiones.filter(s=>!s.omitida&&conHora(s.hora)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
 return con[0]?.d||null;
}

// ---------- Prellenado según el horario ----------
const esColacion=n=>/colaci|snack|media mañana|media tarde|antes de entrenar|después de entrenar/i.test(n||'');
const sesionesMin=sesiones=>sesiones.filter(s=>conHora(s.hora)).map(s=>({ini:aMin(s.hora),fin:aMin(s.hora)+(Number(s.minutos)||60),titulo:s.titulo||'Sesión'})).sort((a,b)=>a.ini-b.ini);
/* Relación de una comida con las sesiones del día: durante, justo antes (hasta 1 h), previa (1 a 4 h), después (hasta 2 h) o libre. */
export function momentoComida(hora,sesiones){
 if(!conHora(hora))return 'libre';const t=aMin(hora);let r='libre';
 for(const s of sesionesMin(sesiones)){
  if(t>=s.ini&&t<s.fin)return 'durante';
  const antes=s.ini-t,despues=t-s.fin;
  if(antes>0&&antes<60)r='justo';else if(despues>=0&&despues<=120&&r!=='justo')r='despues';else if(antes>=60&&antes<=240&&r==='libre')r='previa';
 }
 return r;
}
// Cuánto pesa cada grupo según el momento. Antes de entrenar: más carbohidratos y menos grasa y fibra. Después: carbohidratos y proteína.
const PESOS={
 libre:{},
 previa:{cereal:1.5,fruit:1.4,oil:.6,lipid:.5,legume:.4,veg:.8},
 justo:{cereal:.5,fruit:2,protein:.2,dairy:.3,oil:0,lipid:0,legume:0,veg:0},
 despues:{cereal:1.5,fruit:1.2,protein:1.25,dairy:1.3},
 durante:Object.fromEntries(groups.map(g=>[g.id,0]))
};
const COMIDA={cereal:[2.5,.8],veg:[1,0],fruit:[.5,1],dairy:[.6,1],protein:[2.5,.5],legume:[1,0],oil:[1,0],lipid:[.4,1],extra:[0,1]};
/* Reparte las porciones del día en medias porciones. Con sesiones con hora, mueve los carbohidratos hacia antes y después
   de entrenar; sin ellas usa el reparto habitual. Nunca agrega ni quita porciones: la suma es siempre la del día. */
export function distribuirPorHorario(counts,choices,plantilla=defaultMealTimes(),sesiones=[]){
 const comidas=plantilla.length?plantilla:defaultMealTimes();
 if(!sesionesMin(sesiones).length||!comidas.some(m=>conHora(m.time)))return distributeExchanges(counts,choices,comidas);
 const salida=comidas.map(m=>({...m,rows:[]})),momentos=comidas.map(m=>momentoComida(m.time,sesiones)),desayuno=comidas.findIndex(m=>/desayuno/i.test(m.name));
 for(const g of groups){if(g.free)continue;const n=Math.max(0,Number(counts[g.id])||0);if(!n)continue;
  const base=comidas.map((m,i)=>{const col=esColacion(m.name);if(i===desayuno&&['veg','legume','oil'].includes(g.id))return 0;return (COMIDA[g.id]||[1,1])[col?1:0];});
  let pesos=base.map((w,i)=>w*(PESOS[momentos[i]][g.id]??1));
  // Si nada queda con peso, se reparte por comida evitando las que chocan con la sesión, y solo al final en cualquiera.
  const libre=momentos.map(x=>x==='durante'?0:1);
  for(const otra of [base.map((w,i)=>w*libre[i]),libre,comidas.map(()=>1)])if(!pesos.some(w=>w>0))pesos=otra;
  const suma=pesos.reduce((a,b)=>a+b,0),unidades=Math.floor(n*2+1e-8),exacto=pesos.map(w=>unidades*w/suma),dado=exacto.map(Math.floor);
  const orden=exacto.map((v,i)=>({i,r:v-dado[i]})).filter(x=>pesos[x.i]>0).sort((a,b)=>b.r-a.r||pesos[b.i]-pesos[a.i]||a.i-b.i);
  for(let i=0,resto=unidades-dado.reduce((a,b)=>a+b,0);i<resto;i++)dado[orden[i%orden.length].i]++;
  const porciones=dado.map(v=>v/2),sobra=+(n-unidades/2).toFixed(8);if(sobra)porciones[pesos.indexOf(Math.max(...pesos))]+=sobra;
  porciones.forEach((p,i)=>{if(p>0)salida[i].rows.push({food:choices[g.id],portions:p});});
 }
 return salida;
}
/* Lo que falta en los horarios para acompañar cada sesión. Cada aviso trae la comida que lo resuelve, si corresponde. */
export function avisosHorario(comidas,sesiones){
 const a=[],con=comidas.filter(m=>conHora(m.time)),ss=sesionesMin(sesiones);
 for(const m of con)if(momentoComida(m.time,sesiones)==='durante')a.push({texto:`${m.name} (${m.time}) coincide con una sesión. Cámbiala de hora.`,comida:null});
 for(const s of ss){
  const antes=con.map(m=>s.ini-aMin(m.time)).filter(d=>d>0),temprano=s.ini<8*60,tope=temprano?90:240;
  if(!antes.some(d=>d<=tope)){const t=temprano?s.ini-45:s.ini-120;a.push({texto:`No hay una comida antes de la sesión de las ${aHora(s.ini)}.`,comida:{name:'Antes de entrenar',time:aHora(t),end:aHora(t+15)}});}
  if(!con.some(m=>{const d=aMin(m.time)-s.fin;return d>=0&&d<=120;})&&!ss.some(x=>x.ini>s.ini&&x.ini-s.fin<60))a.push({texto:`No hay una comida en las 2 horas después de la sesión de las ${aHora(s.ini)}.`,comida:{name:'Después de entrenar',time:aHora(s.fin+30),end:aHora(s.fin+60)}});
 }
 return a;
}

// ---------- Adecuación en tiempo real ----------
export const TOLERANCIA={k:.05,c:.1,p:.1,f:.1};
export const nombreEstado={ok:'En rango',bajo:'Bajo',sobre:'Sobre'};
export function adecuacion(valor,objetivo,tolerancia=.05){
 if(!(Number(objetivo)>0)||!Number.isFinite(Number(valor)))return null;
 const r=valor/objetivo;return {pct:Math.round(r*100),dif:valor-objetivo,estado:Math.abs(r-1)<=tolerancia+1e-9?'ok':r<1?'bajo':'sobre'};
}
export function adecuacionPauta(t,req){return [['k','Energía','kcal',req.target],['c','Carbohidratos','g',req.c],['p','Proteínas','g',req.p],['f','Grasas','g',req.f]].map(([id,nombre,unidad,objetivo])=>({id,nombre,unidad,valor:t[id],objetivo,...(adecuacion(t[id],objetivo,TOLERANCIA[id])||{pct:null,dif:null,estado:null})}));}

// ---------- Comentarios prefijados ----------
export const comentariosPauta=[
 ['Agua','Toma agua durante el día y revisa el color de la orina: claro indica buena hidratación.'],
 ['Antes de entrenar','Antes de entrenar, elige preparaciones simples, con poca grasa y poca fibra.'],
 ['Después de entrenar','Después de entrenar, no te saltes la comida: incluye proteína y una porción de cereal o papa.'],
 ['Verduras','Las verduras de libre consumo son a gusto en almuerzo y cena.'],
 ['Pesar en cocido','Las medidas de arroz, fideos y papas corresponden al alimento ya cocido.'],
 ['Cambios del mismo grupo','Puedes cambiar un alimento por otro del mismo grupo, en la cantidad que indica la tabla.'],
 ['Fin de semana','Si comes fuera, prioriza una porción de proteína y verduras, y elige una sola preparación con masa o fritura.'],
 ['Sueño','Deja al menos una hora entre la cena y la hora de dormir.']
];

// ---------- Suplementos de la pauta ----------
export const MAX_SUPLEMENTOS=20;
export const suplementoNuevo=(s={})=>({id:'sup-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ref:s.id||'',nombre:s.nombre||'',marca:'',dosis:s.dosis||'',horario:'',nota:''});
export function validarSuplementos(raw){
 if(raw===undefined||raw===null)return [];
 if(!Array.isArray(raw)||raw.length>MAX_SUPLEMENTOS)fallo('Revisa los suplementos de la pauta.');
 const lista=raw.map(s=>{if(!obj(s)||!/^[a-z0-9-]{1,40}$/.test(s.id||''))fallo('Revisa los suplementos de la pauta.');
  return {id:s.id,ref:suplementos.some(x=>x.id===s.ref)?s.ref:'',nombre:texto(s.nombre,80),marca:texto(s.marca,80),dosis:texto(s.dosis,160),horario:texto(s.horario,80),nota:texto(s.nota,400)};});
 if(new Set(lista.map(s=>s.id)).size!==lista.length)fallo('Revisa los suplementos de la pauta.');
 return lista;
}
