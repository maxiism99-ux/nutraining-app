// Ajustes de la consulta que cambian cómo se trabaja: topes y alimentos por grupo, recomendaciones, agua, alimentos SOS,
// preguntas frecuentes, mensaje de los correos y enlace de reseñas. Sin ajustes guardados, todo funciona con los valores de siempre.
import {groups,foods} from './core.js';
import {GRUPOS_TEXTO,ALIMENTOS_TEXTO} from './alimentos-textos.js';
import {comentariosPauta} from './moldes.js';
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),mal=t=>{throw new Error(t);};
const base=structuredClone(foods),DE_BASE=new Set(base.map(f=>f.id));
export const CONTABLES=groups.filter(g=>!g.free);
export const AJUSTES_CONSULTA=()=>({correo:{mensaje:''},resenas:'',grupos:Object.fromEntries(CONTABLES.map(g=>[g.id,{tope:null,incluir:true}])),alimentos:{propios:[],ocultos:[]},textos:{propios:{},ocultos:[]},recomendaciones:comentariosPauta.map(([titulo,texto])=>({titulo,texto})),agua:{activa:false,mlKg:35,mlHora:500},sos:[],preguntas:[]});
// Ejemplos para partir. No se muestran a nadie hasta que el profesional los guarda.
export const EJEMPLOS={
 sos:[{titulo:'Antojo de algo dulce',texto:'Una fruta con yogur natural o canela.'},{titulo:'Antojo de algo salado',texto:'Palitos de zanahoria, apio o pepino con limón y sal.'},{titulo:'Llegas con mucha hambre',texto:'Un huevo duro o un yogur antes de cocinar, y un plato grande de verduras al sentarte.'},{titulo:'No alcanzaste a cocinar',texto:'Pan pita con atún al agua, tomate y lechuga.'}],
 preguntas:[{titulo:'¿Qué hago si me salto una comida?',texto:'Sigue con la siguiente a su hora. No necesitas juntar las dos.'},{titulo:'¿Puedo cambiar un alimento por otro?',texto:'Sí, por uno del mismo grupo y en la cantidad que indica tu tabla de equivalencias.'},{titulo:'¿Qué como si salgo a comer?',texto:'Elige una porción de proteína, verduras y una sola preparación con masa, arroz o papas.'}]};
const cifra=(v,a,b,t)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b?v:mal(t);
const pares=(v,max,que)=>{if(!Array.isArray(v)||v.length>max)mal(`Puedes guardar hasta ${max} ${que}.`);return v.map(x=>{const titulo=String(x?.titulo??'').trim(),texto=String(x?.texto??'').trim();if(!titulo||titulo.length>120||!texto||texto.length>600)mal(`Completa el título y el texto en ${que} (hasta 120 y 600 caracteres).`);return {titulo,texto};});};
// Proteína, carbohidratos y grasas son opcionales: con los tres, el alimento usa los suyos; sin ellos, se estiman según el grupo.
export function alimentoPropio(g,{id,name,grams,unit,k,macros=null}){const r=v=>g.k?+(v*k/g.k).toFixed(2):0;return {id:id||'propio-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),group:g.id,name,grams,unit,k,c:macros?macros.c:r(g.c),p:macros?macros.p:r(g.p),f:macros?macros.f:r(g.f),enabled:true,validated:!!macros,custom:true,note:'Agregado por ti'};}
export function validarAjustes(raw){
 if(!obj(raw))mal('Revisa los ajustes.');const b=AJUSTES_CONSULTA(),t=k=>raw[k]===undefined?b[k]:raw[k];
 const mensaje=String(t('correo')?.mensaje??'').trim();if(mensaje.length>2000)mal('El mensaje puede tener hasta 2.000 caracteres.');
 const resenas=String(t('resenas')||'').trim();if(resenas&&(resenas.length>400||!/^https:\/\/[^\s"'<>]+$/.test(resenas)))mal('El enlace de reseñas debe empezar con https://');
 const gr=t('grupos');if(!obj(gr))mal('Revisa los grupos.');
 const grupos=Object.fromEntries(CONTABLES.map(g=>{const x=gr[g.id]||{},tope=x.tope===null||x.tope===undefined||x.tope===''?null:cifra(x.tope,.5,g.max,`El tope de ${g.name.toLowerCase()} va de 0,5 a ${g.max}.`);return [g.id,{tope,incluir:x.incluir!==false}];}));
 if(!Object.values(grupos).some(g=>g.incluir))mal('Deja al menos un grupo para las pautas nuevas.');
 const a=t('alimentos');if(!obj(a)||!Array.isArray(a.propios)||!Array.isArray(a.ocultos)||a.propios.length>150)mal('Puedes guardar hasta 150 alimentos propios.');
 const ids=new Set(),propios=a.propios.map(f=>{const g=CONTABLES.find(x=>x.id===f?.group)||groups.find(x=>x.id===f?.group),name=String(f?.name||'').trim(),unit=String(f?.unit||'').trim();if(!g||!/^propio-[a-z0-9]{4,40}$/.test(f.id||'')||ids.has(f.id)||!name||name.length>100||!unit||unit.length>80)mal('Completa el nombre, el grupo y la medida de cada alimento.');ids.add(f.id);return alimentoPropio(g,{id:f.id,name,unit,grams:cifra(f.grams,1,10000,'Revisa los gramos de '+name+'.'),k:cifra(f.k,0,10000,'Revisa las kcal de '+name+'.'),macros:f.validated===true?Object.fromEntries(['p','c','f'].map(m=>[m,cifra(f[m],0,1000,'Revisa la proteína, los carbohidratos y las grasas de '+name+'.')])):null});});
 const x=t('textos');if(!obj(x)||!obj(x.propios)||!Array.isArray(x.ocultos))mal('Revisa los textos de los alimentos.');
 const conTexto=id=>Object.hasOwn(GRUPOS_TEXTO,id)||Object.hasOwn(ALIMENTOS_TEXTO,id)||ids.has(id),suyos={};
 for(const [id,v] of Object.entries(x.propios)){if(!conTexto(id))continue;const s=String(v??'').trim();if(s.length>600)mal('Cada texto puede tener hasta 600 caracteres.');if(s)suyos[id]=s;}
 const ag=t('agua');if(!obj(ag))mal('Revisa la meta de agua.');
 return {correo:{mensaje},resenas,grupos,alimentos:{propios,ocultos:[...new Set(a.ocultos.filter(x=>DE_BASE.has(x)))]},textos:{propios:suyos,ocultos:[...new Set(x.ocultos.filter(conTexto))]},
  recomendaciones:pares(t('recomendaciones'),30,'recomendaciones'),
  agua:{activa:ag.activa===true,mlKg:cifra(ag.mlKg,10,80,'El agua base va de 10 a 80 ml por kilo.'),mlHora:cifra(ag.mlHora,0,1500,'El agua por hora de entrenamiento va de 0 a 1.500 ml.')},sos:pares(t('sos'),20,'alimentos SOS'),preguntas:pares(t('preguntas'),30,'preguntas')};
}
export let ajustes=AJUSTES_CONSULTA();
export function aplicarAjustes(c){ajustes=c;if(typeof document!=='undefined')document.dispatchEvent(new CustomEvent('nt-ajustes'));}
export const topeDe=g=>ajustes.grupos[g.id]?.tope??g.max;
export const topes=()=>Object.fromEntries(CONTABLES.map(g=>[g.id,topeDe(g)]));
export const incluidos=()=>Object.fromEntries(groups.map(g=>[g.id,ajustes.grupos[g.id]?.incluir!==false]));
export const porcionesBase=()=>Object.fromEntries(groups.map(g=>[g.id,ajustes.grupos[g.id]?.incluir===false?0:Math.min(g.base,topeDe(g))]));
// Suma los alimentos propios de la consulta a una lista, sin repetir los que ya están.
export function conPropios(lista){const hay=new Set(lista.map(f=>f.group+'|'+f.name.toLocaleLowerCase('es')));return [...lista,...structuredClone(ajustes.alimentos.propios).filter(f=>!lista.some(x=>x.id===f.id)&&!hay.has(f.group+'|'+f.name.toLocaleLowerCase('es')))];}
export function alimentosBase(lista){const o=new Set(ajustes.alimentos.ocultos);return conPropios(structuredClone(lista).map(f=>o.has(f.id)?{...f,enabled:false}:f));}
export function eleccionesBase(elegidos,lista){const l=alimentosBase(lista);return Object.fromEntries(Object.entries(elegidos).map(([g,id])=>[g,l.find(f=>f.id===id)?.enabled?id:l.find(f=>f.group===g&&f.enabled)?.id||id]));}
export const aguaDiaria=(kg,a)=>kg>0?Math.round(kg*a.mlKg/50)*50:0;
