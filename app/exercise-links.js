import {norm,youtube} from './program-model.js';
const word=c=>!!c&&/[\p{L}\p{M}\p{N}_]/u.test(c);
const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// A selected movement is a complete name, never a fragment of another movement.
export function exerciseLinkRanges(value,refs=[]){
 const text=String(value??''),matches=[];
 for(const ref of refs){
  const name=String(ref.name??'').trim();if(!name)continue;
  const pattern=new RegExp(name.split(/[\t ]+/).map(escapeRE).join('[\\t ]+'),'giu');
  for(const m of text.matchAll(pattern)){
   const start=m.index,end=start+m[0].length;
   if(word(m[0][0])&&word(text[start-1])||word(m[0].at(-1))&&word(text[end]))continue;
   matches.push({start,end,ref});
  }
 }
 // Longer names win when names overlap (Ring Row before Row).
 matches.sort((a,b)=>(b.end-b.start)-(a.end-a.start)||a.start-b.start);
 const selected=[];for(const m of matches)if(!selected.some(x=>m.start<x.end&&m.end>x.start))selected.push(m);
 return selected.sort((a,b)=>a.start-b.start);
}
// ¿El título escrito sigue hablando del ejercicio vinculado? Basta una palabra en común con su nombre,
// su nombre en inglés o sus alias ("Press banca" sigue siendo Bench Press; "Otro movimiento", no).
// Conectores, implementos y posiciones no cuentan: "Remo con barra" no es "Press de banca con barra".
const GENERICAS=new Set('con del los las una uno the and with from para sin por desde hacia barra barras mancuerna mancuernas kettlebell kettlebells polea maquina banda cable dumbbell dumbbells barbell machine band single arm leg mano pierna piernas brazo pie pies sentado sentada pie lado agarre grip alternado alternating'.split(' '));
const clave=t=>norm(t).split(' ').filter(w=>w.length>2&&!GENERICAS.has(w));
export function tituloRelacionado(titulo,e){
 if(!e)return false;const ws=clave([e.name,e.nameEn,e.aliases].filter(Boolean).join(' '));
 return clave(titulo).some(w=>ws.some(x=>x.startsWith(w)||w.startsWith(x)));
}
export function reconcileExerciseLinks(block,library=[],{autoTitle=false}={}){
 const title=norm(block.title),primary=block.exerciseId?library.find(e=>e.id===block.exerciseId):null;
 if(block.kind==='exercise'){
  // El título es del profesional (otro idioma, una variante): el vínculo se mantiene mientras el título siga
  // hablando del mismo ejercicio, y se quita al borrarlo, al escribir otro movimiento o con la ×.
  if(!title||primary&&!tituloRelacionado(block.title,primary)){block.exerciseId='';block.videoUrl='';block.imageUrl='';}
  if(autoTitle&&!block.exerciseId){
   const exact=title&&!String(block.title).includes('@')&&library.find(e=>e.active!==false&&(norm(e.name)===title||norm(e.nameEn||'')===title)&&(youtube(e.videoUrl)||e.imageUrl));
   block.exerciseId=exact?.id||'';block.videoUrl=exact?youtube(exact.videoUrl):'';block.imageUrl=exact?.imageUrl||'';
  }
 }
 const fields=['title','body','scaling'].map(k=>String(block[k]??''));
 const present=new Set(fields.flatMap(text=>exerciseLinkRanges(text,block.mentions||[])).map(m=>m.ref.id));
 const unique=new Set();block.mentions=(block.mentions||[]).filter(ref=>{
  if(ref.id===block.exerciseId||unique.has(ref.id)||!present.has(ref.id))return false;
  unique.add(ref.id);return true;
 });
 return block;
}
export function blockVideoRefs(block){
 return [...(block.exerciseId&&youtube(block.videoUrl)?[{id:block.exerciseId,name:block.title,videoUrl:youtube(block.videoUrl)}]:[]),...(block.mentions||[]).filter(m=>youtube(m.videoUrl))];
}

// Imagen de referencia: la que subió el profesional o, si no hay, un cuadro del video de YouTube.
export function exerciseImage(e){
 const propia=String(e?.imageUrl||'');if(/^https:\/\//.test(propia)||/^data:image\/(jpeg|png|webp);base64,/.test(propia))return propia;
 const id=(youtube(e?.videoUrl||'').match(/[?&]v=([\w-]{11})/)||[])[1];return id?`https://i.ytimg.com/vi/${id}/mqdefault.jpg`:'';
}
