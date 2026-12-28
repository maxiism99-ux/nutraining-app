// Requerimientos y prescripción: recordatorio de 24 horas por porciones, diagnóstico y macros por tipo de día.
// Solo cálculos y validación. Todo es orientativo y editable: el profesional decide.
import {groups} from './core.js';
import {tiposDia,energiaDisponible} from './metricas-deportivas.js';

const fallo=t=>{throw new Error(t||'Revisa la prescripción. Hay un valor fuera de rango.');};
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;
const numero=(v,min,max)=>{if(v===''||v===null||typeof v==='boolean'||!Number.isFinite(Number(v))||Number(v)<min||Number(v)>max)fallo();return Number(v);};
const texto=(v,max)=>{if(v===undefined||v===null)return '';if(typeof v!=='string'||v.length>max)fallo();return v;};
const hora=v=>{if(v&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))fallo();return v||'';};

// ---------- Recordatorio de 24 horas ----------
export const comidasRecordatorio=()=>[['Desayuno','08:00'],['Almuerzo','13:30'],['Once o cena','20:00']].map(([nombre,h])=>({nombre,hora:h,detalle:'',porciones:{}}));
export const recordatorioVacio=()=>({comidas:[],comentarios:''});
export function validarRecordatorio(raw){
 if(raw===undefined||raw===null)return recordatorioVacio();
 if(!obj(raw)||!Array.isArray(raw.comidas)||raw.comidas.length>15)fallo('Revisa el recordatorio de 24 horas.');
 return {comentarios:texto(raw.comentarios,2000),comidas:raw.comidas.map(c=>{if(!obj(c)||!obj(c.porciones))fallo('Revisa el recordatorio de 24 horas.');
  return {nombre:texto(c.nombre,80),hora:hora(c.hora),detalle:texto(c.detalle,1000),porciones:Object.fromEntries(groups.filter(g=>c.porciones[g.id]!==undefined).map(g=>[g.id,numero(c.porciones[g.id],0,30)]).filter(([,n])=>n>0))};})};
}
// Aporte según el promedio de cada grupo. Las verduras de libre consumo se registran, pero no suman, igual que en la pauta.
export function aporteComida(c){const t={k:0,c:0,p:0,f:0};for(const g of groups){const n=g.free?0:Number(c.porciones[g.id])||0;for(const m of ['k','c','p','f'])t[m]+=g[m]*n;}return t;}
export function totalRecordatorio(r){return r.comidas.map(aporteComida).reduce((t,x)=>({k:t.k+x.k,c:t.c+x.c,p:t.p+x.p,f:t.f+x.f}),{k:0,c:0,p:0,f:0});}
// Grupos que no aparecen en ninguna comida: sirve para preguntar antes de cerrar la entrevista.
export const noMencionados=r=>r.comidas.some(c=>Object.keys(c.porciones).length)?groups.filter(g=>g.id!=='extra'&&!r.comidas.some(c=>c.porciones[g.id]>0)):[];

// ---------- Prescripción por tipo de día ----------
export const macrosPrescripcion=[['cho','Carbohidratos',4,15],['pro','Proteínas',4,5],['fat','Grasas',9,5]];
// Sin gasto por día se prescribe lo mismo para toda la semana, con este único tipo.
export const TODOS='todos';
const idsTipo=[...tiposDia.map(t=>t.id),TODOS];
export const prescripcionVacia=()=>({activa:false,tipos:{}});
// De partida, proteína y grasas quedan fijas y los carbohidratos completan la energía del día.
export const tipoInicial=(ajuste=0)=>({ajuste,cho:4,pro:1.8,fat:1,candados:{cho:false,pro:true,fat:true}});
export function validarPrescripcion(raw){
 if(raw===undefined||raw===null)return prescripcionVacia();
 if(!obj(raw)||raw.tipos!==undefined&&!obj(raw.tipos))fallo();
 const p={activa:raw.activa===true,tipos:{}};
 for(const id of idsTipo){const v=raw.tipos?.[id];if(!v)continue;if(!obj(v)||!obj(v.candados))fallo();
  p.tipos[id]={ajuste:numero(v.ajuste,-50,50),...Object.fromEntries(macrosPrescripcion.map(([k,,,max])=>[k,numero(v[k],0,max)])),candados:Object.fromEntries(macrosPrescripcion.map(([k])=>[k,v.candados[k]===true]))};}
 return p;
}
/* Resuelve un tipo de día. Los macros con candado conservan sus g/kg; los demás se reparten la energía que queda,
   en la misma proporción que tenían. Si todos están fijos, «desvio» dice cuántas kcal sobran o faltan. */
export function resolverTipo(v,gasto,peso){
 const kg=Number(peso);if(!(kg>0)||!(gasto>0))return null;
 const objetivo=gasto*(1+v.ajuste/100),kcal=k=>macrosPrescripcion.find(m=>m[0]===k)[2],libres=macrosPrescripcion.map(m=>m[0]).filter(k=>!v.candados[k]);
 const fijas=macrosPrescripcion.reduce((n,[k,,f])=>n+(v.candados[k]?v[k]*f:0),0),queda=Math.max(0,objetivo/kg-fijas),previo=libres.reduce((n,k)=>n+v[k]*kcal(k),0);
 const gkg={};for(const [k,,f] of macrosPrescripcion)gkg[k]=v.candados[k]?v[k]:previo>0?v[k]*queda/previo:queda/libres.length/f;
 const energia=macrosPrescripcion.reduce((n,[k,,f])=>n+gkg[k]*kg*f,0);
 return {gasto:Math.round(gasto),objetivo:Math.round(objetivo),energia:Math.round(energia),desvio:Math.round(energia-objetivo),ajuste:v.ajuste,
  gkg:Object.fromEntries(Object.entries(gkg).map(([k,n])=>[k,r2(n)])),g:Object.fromEntries(Object.entries(gkg).map(([k,n])=>[k,Math.round(n*kg)])),
  pct:Object.fromEntries(macrosPrescripcion.map(([k,,f])=>[k,energia?r1(gkg[k]*kg*f/energia*100):0]))};
}
/* Promedio de la semana, con lo que ya usan la pauta, el PDF y la app: un objetivo y porcentajes que suman 100. */
export function promedioPrescripcion(filas){
 const dias=filas.reduce((n,f)=>n+f.dias,0);if(!dias)return null;
 const media=fn=>filas.reduce((n,f)=>n+fn(f.r)*f.dias,0)/dias,g=Object.fromEntries(macrosPrescripcion.map(([k])=>[k,media(r=>r.g[k])])),energia=macrosPrescripcion.reduce((n,[k,,f])=>n+g[k]*f,0),gasto=media(r=>r.gasto);
 if(!(energia>0))return null;
 const pro=r2(g.pro*4/energia*100),fat=r2(g.fat*9/energia*100);
 return {objetivo:Math.round(energia),gasto:Math.round(gasto),ajuste:Math.round((energia/gasto-1)*1e6)/1e4,g,pro,fat,cho:r2(100-pro-fat)};
}
// Avisos suaves: explican el motivo y no impiden guardar.
export function avisosTipo(r,{cho,basal=0,ejercicio=0,mlg=0}={}){
 const a=[],add=(titulo,porque)=>a.push({titulo,porque});
 if(r.gkg.pro>3)add('Proteína sobre 3 g/kg','Por sobre ese nivel no se espera un beneficio adicional y suele desplazar carbohidratos. Con enfermedad renal, revísalo con su médico.');
 else if(r.gkg.pro<1.2)add('Proteína bajo 1,2 g/kg','Queda bajo el rango habitual para quien entrena, de 1,2 a 2 g/kg. Con déficit, cuesta más conservar la masa muscular.');
 if(r.gkg.fat<.5)add('Grasas bajo 0,5 g/kg','Se hace difícil cubrir los ácidos grasos esenciales y absorber bien las vitaminas A, D, E y K.');
 else if(r.pct.fat>40)add('Grasas sobre 40 % de la energía','Deja menos espacio para los carbohidratos, el principal combustible del trabajo intenso.');
 if(cho&&r.gkg.cho<cho[0]-.05)add(`Carbohidratos bajo ${String(cho[0]).replace('.',',')} g/kg`,'Quedan bajo el rango que definiste para este tipo de día. Puede costar sostener la intensidad y recuperarse.');
 if(r.ajuste<-25)add('Déficit mayor a 25 %','Un déficit tan amplio aumenta la pérdida de masa muscular y la fatiga. Si lo mantienes, acorta el plazo y controla más seguido.');
 if(basal&&r.objetivo<basal)add('Energía bajo el gasto en reposo','El objetivo no alcanza a cubrir la energía que usa en reposo.');
 const ea=energiaDisponible(r.energia,ejercicio,mlg);
 if(ea?.nivel==='baja')add('Energía disponible baja',`Quedan ${String(ea.valor).replace('.',',')} kcal por kg de masa libre de grasa después de entrenar. Bajo 30 aumenta el riesgo de REDs.`);
 return a;
}
export const validarDiagnostico=v=>texto(v,4000);
