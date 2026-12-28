import {youtube,monday,shift,sessionProblems} from './program-model.js';
import {PROGRAM_LOGO_PNG} from './program-brand.js';
import {tituloEjercicio} from './exercise-title.js';
export const PDF_DESIGN='midnight-union-v1';
const clean=v=>String(v??'').replace(/[–—]/g,'-').replace(/\t/g,'  ').replace(/[^\x20-\x7E\xA0-\xFF\n]/g,'');
const date=(s,options={day:'numeric',month:'long'})=>new Date(s+'T12:00:00').toLocaleDateString('es-CL',options);
const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function linkedText(value,mentions=[]){
 const refs=mentions.filter(m=>clean(m.name)&&youtube(m.videoUrl)).sort((a,b)=>b.name.length-a.name.length),text=clean(value);
 if(!refs.length)return [{text,url:''}];
 const pattern=new RegExp(refs.map(m=>escapeRE(clean(m.name))).join('|'),'gi'),runs=[];let previous=0;
 for(const match of text.matchAll(pattern)){
  if(match.index>previous)runs.push({text:text.slice(previous,match.index),url:''});
  const ref=refs.find(m=>clean(m.name).toLocaleLowerCase()===match[0].toLocaleLowerCase());
  runs.push({text:match[0],url:youtube(ref.videoUrl)});previous=match.index+match[0].length;
 }
 if(previous<text.length)runs.push({text:text.slice(previous),url:''});
 return runs.length?runs:[{text,url:''}];
}
export async function createWeeklyPDF({patient,week,sessions,goal='',programName='',PDFLib=globalThis.PDFLib,informe=null}){
 const start=monday(week),end=shift(start,6),selected=sessions.filter(s=>s.patientId===patient.id&&s.date>=start&&s.date<=end&&s.status!=='cancelled').sort((a,b)=>a.date.localeCompare(b.date)||String(a.id).localeCompare(String(b.id)));
 if(!selected.length)throw new Error('No hay sesiones guardadas para esta persona y semana.');
 for(const s of selected)if(sessionProblems(s).length)throw new Error(s.title+': '+sessionProblems(s).join('. '));
 const {PDFDocument,StandardFonts,rgb,PDFName,PDFString}=PDFLib,doc=await PDFDocument.create();
 const regular=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold),u=informe?.logo||'',marca=!informe?null:await (async()=>{try{const b=Uint8Array.from(atob(u.split(',')[1]),c=>c.charCodeAt(0));return /^data:image\/png/.test(u)?await doc.embedPng(b):await doc.embedJpg(b);}catch{return null;}})(),logo=informe?marca:await doc.embedPng(PROGRAM_LOGO_PNG),nombre=informe?.consulta||'NuTraining';
 const hex=s=>rgb(...s.match(/\w\w/g).map(n=>parseInt(n,16)/255));
 const color={bg:hex('172a3d'),card:hex('162437'),circuit:hex('1c303b'),line:hex('30445c'),ink:hex('f3efe6'),muted:hex('9eb3c9'),blue:hex('b6d5f4'),mint:hex('b2d0c5')};
 // Como informe del profesional: fondo blanco, su logo y su color.
 if(informe)Object.assign(color,{bg:hex('ffffff'),card:hex('f5f4ef'),circuit:hex('eef1ea'),line:hex('d6d8d0'),ink:hex('252724'),muted:hex('5c6158'),blue:hex(informe.acento),mint:hex('48553a')});
 const W=420,H=700,M=28,WIDTH=W-M*2,BOTTOM=55;let page,y,activeSession;
 const draw=(text,x,y,size=11,font=regular,tint=color.ink)=>page.drawText(clean(text),{x,y,size,font,color:tint});
 const rule=(x,y,width=WIDTH)=>page.drawLine({start:{x,y},end:{x:x+width,y},thickness:.6,color:color.line});
 const background=()=>{page=doc.addPage([W,H]);page.drawRectangle({x:0,y:0,width:W,height:H,color:color.bg});return page;};
 const label=(text,x,y,tint=color.muted)=>draw(text,x,y,7.5,bold,tint);
 function lineWrap(runs,width,size=11,font=regular){
  const lines=[];let line=[],used=0;
  const flush=()=>{while(line.length&&/^\s+$/.test(line.at(-1).text))line.pop();lines.push(line);line=[];used=0;};
  for(const run of runs){for(const token of run.text.match(/\n|[^\S\n]+|[^\s]+/g)||[]){
   if(token==='\n'){flush();continue;}
   const selectedFont=run.url?bold:font;let value=token;
   if(!used&&/^\s+$/.test(value))continue;
   const length=selectedFont.widthOfTextAtSize(value,size);
   if(used&&used+length>width){flush();if(/^\s+$/.test(value))continue;}
   while(selectedFont.widthOfTextAtSize(value,size)>width){
    let count=1;while(count<value.length&&selectedFont.widthOfTextAtSize(value.slice(0,count+1),size)<=width)count++;
    line.push({...run,text:value.slice(0,count),font:selectedFont});flush();value=value.slice(count);
   }
   if(value){const previous=line.at(-1);if(previous&&previous.url===run.url&&previous.font===selectedFont)previous.text+=value;else line.push({...run,text:value,font:selectedFont});used+=selectedFont.widthOfTextAtSize(value,size);}
  }}
  if(line.length)flush();return lines.length?lines:[[]];
 }
 function annotation(url,x,y,width,size){
  const ref=doc.context.register(doc.context.obj({Type:PDFName.of('Annot'),Subtype:PDFName.of('Link'),Rect:[x-1,y-4,x+width+1,y+size+3],Border:[0,0,0],A:{Type:PDFName.of('Action'),S:PDFName.of('URI'),URI:PDFString.of(url)}}));page.node.addAnnot(ref);
 }
 function richLine(runs,x,y,size,font,tint){
  for(const r of runs){const f=r.font||font,length=f.widthOfTextAtSize(r.text,size);draw(r.text,x,y,size,f,r.url?color.blue:tint);if(r.url&&r.text.trim()){
    page.drawLine({start:{x,y:y-2},end:{x:x+length,y:y-2},thickness:.55,color:color.blue});annotation(r.url,x,y,length,size);
   }x+=length;
  }
 }
 function sessionPage(s,continuation=false){
  background();activeSession=s;draw(clean(nombre).slice(0,34),M,H-39,informe?12:15,regular,color.ink);label(informe?'ENTRENAMIENTO':'PROGRAM',W-(informe?100:91),H-37,color.blue);rule(M,H-57);
  label(date(s.date,{weekday:'long',day:'numeric',month:'long'}).toLocaleUpperCase()+(continuation?' / CONTINUACIÓN':''),M,H-81,color.blue);
  const size=continuation?17:25,lines=lineWrap([{text:clean(s.title),url:''}],WIDTH,size,bold);y=H-113;
  for(const line of lines){richLine(line,M,y,size,bold,color.ink);y-=size+6;}
  label(s.duration+' MINUTOS',M,y-3);y-=28;
  if(!continuation&&s.goal){flowText(s.goal,{size:10.5,tint:color.muted});y-=12;}
 }
 function ensure(height){if(y-height<BOTTOM)sessionPage(activeSession,true);}
 function flowText(value,{size=11,font=regular,tint=color.ink,mentions=[]}={}){
  for(const line of lineWrap(linkedText(value,mentions),WIDTH,size,font)){ensure(size+7);richLine(line,M,y,size,font,tint);y-=size+7;}
 }
 function blockLines(b,index){
  const lines=[];
  const add=(value,{size=11,font=regular,tint=color.ink,mentions=[],gap=4,heading=false}={})=>{
   if(!clean(value).trim())return;
   const rows=lineWrap(linkedText(value,mentions),WIDTH-32,size,font);
   rows.forEach((runs,i)=>lines.push({runs,size,font,tint,height:size+6+(i===rows.length-1?gap:0),heading}));
  };
  const kind={exercise:'EJERCICIO',circuit:'CIRCUITO LIBRE',table:'TABLA',list:'INDICACIONES',text:'INDICACIONES'}[b.kind]||'BLOQUE';
  add(String(index+1).padStart(2,'0')+' / '+kind,{size:7.5,font:bold,tint:b.kind==='circuit'?color.mint:color.blue,gap:7,heading:true});
  const titulo=tituloEjercicio(b),titleRef=youtube(b.videoUrl)?[{name:titulo,videoUrl:b.videoUrl}]:[];
  add(titulo,{size:17,font:bold,mentions:titleRef,gap:10,heading:true});
  if(b.kind==='exercise'){
   add([b.reps,b.rest&&'Descanso: '+b.rest].filter(Boolean).join(' · '),{size:12,gap:8});
   add([b.sets&&b.sets+' series',b.load&&'Carga: '+b.load,b.tempo&&'Tempo: '+b.tempo,b.rpe&&'Esfuerzo: '+b.rpe].filter(Boolean).join(' · '),{size:10,tint:color.muted,gap:7});
  }
  if(b.kind==='circuit')add([b.format!=='Libre'&&b.format,b.rounds&&b.rounds+' rondas/minutos',b.work&&b.work+' s trabajo',b.interval&&b.interval+' s por intervalo',b.rest].filter(Boolean).join(' · '),{size:10,tint:color.muted,gap:8});
  if(b.body)add(b.kind==='list'?b.body.split('\n').map(x=>'- '+x).join('\n'):b.body,{size:11.5,mentions:b.mentions,gap:9});
  if(b.scaling)add(b.scaling,{size:10.5,tint:color.muted,mentions:b.mentions,gap:7});
  const shown=clean(b.body+' '+b.scaling).toLocaleLowerCase();
  const remaining=(b.mentions||[]).filter(m=>youtube(m.videoUrl)&&!shown.includes(clean(m.name).toLocaleLowerCase()));
  if(remaining.length){add('VIDEOS VINCULADOS',{size:7.5,font:bold,tint:color.muted,gap:2,heading:true});remaining.forEach(m=>add(m.name,{size:11,mentions:[m],gap:5}));}
  return lines;
 }
 function card(b,index){
  const rows=blockLines(b,index);let offset=0;
  while(offset<rows.length){
   let available=y-BOTTOM-30;
   if(available<90){sessionPage(activeSession,true);available=y-BOTTOM-30;}
   const full=rows.slice(offset).reduce((n,l)=>n+l.height,0);
   if(full>available&&full<450&&offset===0&&y<H-180){sessionPage(activeSession,true);available=y-BOTTOM-30;}
   let count=0,height=0;
   for(let i=offset;i<rows.length;i++){if(height+rows[i].height>available)break;height+=rows[i].height;count++;}
   while(count>1&&offset+count<rows.length&&rows[offset+count-1].heading){count--;height-=rows[offset+count].height;}
   if(!count){sessionPage(activeSession,true);continue;}
   const top=y+7,boxHeight=height+27;
   page.drawRectangle({x:M,y:top-boxHeight,width:WIDTH,height:boxHeight,color:b.kind==='circuit'?color.circuit:color.card});
   let baseline=top-20;
   for(const line of rows.slice(offset,offset+count)){richLine(line.runs,M+16,baseline,line.size,line.font,line.tint);baseline-=line.height;}
   y=top-boxHeight-15;offset+=count;
   if(offset<rows.length)sessionPage(activeSession,true);
  }
 }
 background();draw(clean(nombre).slice(0,28),M,655,informe?15:20,regular);label('PLAN SEMANAL',W-112,658,color.blue);rule(M,631);
 label((date(start)+' - '+date(end)+' '+start.slice(0,4)).toLocaleUpperCase(),M,598,color.blue);
 draw(informe?'Programa de':'NuTraining',M,546,informe?34:41,bold);draw(informe?'entrenamiento':'Program',M,499,informe?36:43,regular,color.blue);
 draw(informe?'Tu semana, sesión por sesión':'Planificación semanal de entrenamiento',M,469,12,regular,color.muted);
 const logoSize=logo?.scaleToFit(190,190);if(logo)page.drawImage(logo,{x:204+(190-logoSize.width)/2,y:260+(190-logoSize.height)/2,...logoSize});
 label('CONTENIDO',M,408);draw(selected.length+' '+(selected.length===1?'sesión':'sesiones'),M,379,22,regular);
 draw('Ejercicios y circuitos',M,356,10,regular,color.muted);draw('Videos de ejecución',M,339,10,regular,color.muted);
 if(programName){label('PROGRAMA',M,308);const rows=lineWrap([{text:clean(programName),url:''}],155,10,regular);rows.slice(0,3).forEach((l,i)=>richLine(l,M,289-i*14,10,regular,color.muted));}
 let nameSize=19,nameLines=lineWrap([{text:clean(patient.name),url:''}],WIDTH,nameSize,bold);
 while(nameLines.length>3&&nameSize>10){nameSize--;nameLines=lineWrap([{text:clean(patient.name),url:''}],WIDTH,nameSize,bold);}
 nameLines.forEach((l,i)=>richLine(l,M,232-i*(nameSize+4),nameSize,bold,color.ink));
 const dates=[...new Set(selected.map(s=>s.date))],columns=Math.min(4,dates.length),columnWidth=WIDTH/columns;
 dates.forEach((d,i)=>{const x=M+(i%columns)*columnWidth,top=154-Math.floor(i/columns)*53;rule(x,top,columnWidth-12);label(date(d,{weekday:'short'}).toLocaleUpperCase(),x,top-16,color.blue);draw(date(d,{day:'numeric',month:'short'}),x,top-34,11,bold,color.ink);});
 const hintY=dates.length>4?42:78;draw('Toca el nombre subrayado para abrir el video en YouTube.',M,hintY,8.2,regular,color.muted);
 if(dates.length<=4)draw('Los videos requieren internet.',M,hintY-13,8.2,regular,color.muted);
 for(const s of selected){sessionPage(s);s.blocks.forEach(card);}
 const pages=doc.getPages();pages.forEach((p,i)=>{page=p;rule(M,33);draw(informe?clean(informe.pie||nombre+' · '+patient.name).slice(0,90):'NUTRAINING PROGRAM / '+start,M,19,6.5,regular,color.muted);draw((i+1)+' / '+pages.length,W-61,19,7.5,regular,color.muted);});
 doc.setTitle('NuTraining Program - '+clean(patient.name)+' - '+start);doc.setAuthor('NuTraining');doc.setSubject('Planificación semanal de entrenamiento · Midnight / Unión');
 return {pages:pages.length,bytes:await doc.save(),filename:'NuTraining_entrenamiento_'+clean(patient.name).replace(/[^a-zA-Z0-9]+/g,'_')+'_'+start+'.pdf',design:PDF_DESIGN};
}
