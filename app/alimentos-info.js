// Une, para cada alimento de las equivalencias, lo que aporta la porción y por qué está en la pauta.
// Son dos cifras distintas: el intercambio (promedio del grupo, con el que se arma la pauta) y la composición propia del alimento.
import {NUTRIENTES} from './alimentos-nutrientes.js';
import {GRUPOS_TEXTO,ALIMENTOS_TEXTO} from './alimentos-textos.js';
// [nombre, unidad, decimales, va dentro de otro]
export const CAMPOS=[['Energía','kcal',0],['Proteína','g',1],['Carbohidratos','g',1],['Azúcares','g',1,true],['Fibra','g',1,true],['Grasas','g',1],['Saturadas','g',1,true],['Sodio','mg',0],['Potasio','mg',0],['Calcio','mg',0],['Hierro','mg',1],['Magnesio','mg',0]];
export const PRINCIPALES=[0,1,2,5];
export const FUENTE='USDA FoodData Central, SR Legacy';
export const textoBase=id=>GRUPOS_TEXTO[id]?GRUPOS_TEXTO[id].texto+' '+GRUPOS_TEXTO[id].cuando:ALIMENTOS_TEXTO[id]||'';
export const textoDe=(id,textos)=>textos?.ocultos?.includes(id)?'':textos?.propios?.[id]||textoBase(id);
export function infoAlimento(f,textos){
 const n=NUTRIENTES[f.id],g=Number(f.grams)||0,texto=textoDe(f.id,textos),grupo=textoDe(f.group,textos);let v=null,origen='';
 if(f.validated||f.custom||f.source){v=CAMPOS.map(()=>null);v[0]=f.k;if(!f.custom||f.validated){v[1]=f.p;v[2]=f.c;v[5]=f.f;}origen=f.validated?'Composición validada por tu profesional.':f.custom?'Energía ingresada por tu profesional.':'Datos de la ficha del producto o de la pauta original.';}
 else if(n&&g){v=n.v.map((x,i)=>x===null?null:+(x*g/100).toFixed(CAMPOS[i][2]+1));origen=`${FUENTE}, ${n.fdc.length>1?'códigos':'código'} ${n.fdc.join(', ')}${n.fdc.length>1?' (promedio)':''}.`;}
 return {v,texto,grupo,origen,estado:!f.validated&&!f.custom&&n?.estado||''};
}
export const cifra=(v,i)=>v===null||v===undefined?'':Number(v).toLocaleString('es-CL',{maximumFractionDigits:CAMPOS[i][2]});
