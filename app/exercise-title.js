// Nombre que se muestra de un ejercicio dentro de un programa.
// Manda lo que escribió el profesional (en español, en inglés o mezclado). Solo las líneas antiguas,
// que guardaron el nombre automático de la biblioteca (el original en inglés o una traducción anterior),
// pasan al nombre vigente de la biblioteca. El vínculo con el ejercicio (video, grupo) va por exerciseId.
import {NOMBRES_ES} from './exercise-es.js';
import {NOMBRES_ES_ANTES} from './exercise-es-antes.js';
import {OPEX_LIBRARY} from './exercise-library.js';
const plano=t=>String(t??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
let EN=null;
export function nombreAutomatico(exerciseId,titulo){
 if(!exerciseId||!NOMBRES_ES[exerciseId])return false;
 EN??=new Map(OPEX_LIBRARY.map(e=>[e.id,plano(e.name)]));
 const t=plano(titulo);return !!t&&(t===EN.get(exerciseId)||t===plano(NOMBRES_ES_ANTES[exerciseId]));
}
export function tituloEjercicio(b,nombreVigente){
 const t=String(b?.title||'');
 if(b?.ownTitle||(b?.kind||'exercise')!=='exercise'||!nombreAutomatico(b?.exerciseId,t))return t;
 return nombreVigente||NOMBRES_ES[b.exerciseId]||t;
}
