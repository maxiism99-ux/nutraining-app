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
export function reconcileExerciseLinks(block,library=[],{autoTitle=false}={}){
 const title=norm(block.title),primary=block.exerciseId?library.find(e=>e.id===block.exerciseId):null;
 if(block.kind==='exercise'){
  if(!title||primary&&norm(primary.name)!==title){block.exerciseId='';block.videoUrl='';}
  if(autoTitle){
   const exact=title&&!String(block.title).includes('@')&&library.find(e=>e.active!==false&&norm(e.name)===title&&youtube(e.videoUrl));
   block.exerciseId=exact?.id||'';block.videoUrl=exact?youtube(exact.videoUrl):'';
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
