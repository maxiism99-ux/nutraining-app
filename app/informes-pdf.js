// Informes en PDF con la marca del profesional: siempre fondo blanco, su logo, su color y su pie de página.
import {cifra,FUENTE} from './alimentos-info.js';
import {metrics,girthSites,inbodyFields,isakKeys,skinSites,siteMean,normalizeMeasurements,comparable,filasComparacion,imcAdulto,cinturaTalla,lecturaAdulto,contextura} from './anthropometry.js';
export {filasComparacion};
import {ACENTOS} from './progreso-alumno.js';
import {TIPOS_INFORME,conBase} from './informes.js';
const W=595.28,H=841.89,M=44,ANCHO=W-2*M,PISO=62;
const num=(v,d=1)=>Number(v).toLocaleString('es-CL',{maximumFractionDigits:d}),DIAS=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
export const fechaLarga=f=>f?new Date(f+'T12:00:00Z').toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):'';
const fechaCorta=f=>new Date(f+'T12:00:00Z').toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'2-digit',timeZone:'UTC'}).replace(/\./g,'').replaceAll('-',' ');
// Helvetica solo tiene los caracteres de Windows-1252: el resto se traduce o se quita.
const limpio=s=>String(s??'').normalize('NFC').replace(/[‐‑‒–—−]/g,'-').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/Σ/g,'Suma ').replace(/⅓/g,'1/3').replace(/⅔/g,'2/3').replace(/⅛/g,'1/8').replace(/⅜/g,'3/8').replace(/⅝/g,'5/8').replace(/⅞/g,'7/8').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/…/g,'...').replace(/\t/g,' ').replace(/[^\x20-\x7e\xa0-\xff•\n]/g,'');
export const tituloInforme=tipo=>TIPOS_INFORME.find(t=>t[0]===tipo)?.[1]||'Informe';
const bytes=u=>Uint8Array.from(atob(u.split(',')[1]),c=>c.charCodeAt(0));

async function hoja(d,titulo,PDFLib){
 const {PDFDocument,StandardFonts,rgb}=PDFLib,pdf=await PDFDocument.create(),normal=await pdf.embedFont(StandardFonts.Helvetica),negrita=await pdf.embedFont(StandardFonts.HelveticaBold);
 const hex=s=>rgb(...s.match(/\w\w/g).map(n=>parseInt(n,16)/255)),mezcla=(s,k)=>rgb(...s.match(/\w\w/g).map(n=>1-(1-parseInt(n,16)/255)*k)),acento=(ACENTOS.find(a=>a.id===d.marca?.color)||ACENTOS[0]).claro.slice(1);
 const c={acento:hex(acento),suave:mezcla(acento,.08),medio:mezcla(acento,.4),tinta:hex('252724'),gris:hex('5c6158'),linea:hex('d6d8d0'),blanco:rgb(1,1,1),oliva:hex('48633a'),terracota:hex('9a3f2c')},ajustes=conBase(d.ajustes);
 // Una imagen dañada no impide hacer el informe: simplemente no aparece.
 const imagen=async u=>{if(!u)return null;try{return /^data:image\/png/.test(u)?await pdf.embedPng(bytes(u)):/^data:image\/jpeg/.test(u)?await pdf.embedJpg(bytes(u)):null;}catch{return null;}};
 const logo=await imagen(d.marca?.logo),img=Object.fromEntries(await Promise.all(Object.entries({...ajustes.imagenes,firma:ajustes.firma.imagen}).map(async([k,u])=>[k,await imagen(u)])));
 const consulta=d.profesional?.consulta||'NuTraining',h={pdf,c,ajustes,img,y:0,page:null};
 const partir=h.partir=(s,ancho,t=10,f=normal)=>{const r=[];for(const parte of limpio(s).split('\n')){let l='';for(let p of parte.split(/ +/)){while(f.widthOfTextAtSize(p,t)>ancho){let n=1;while(n<p.length&&f.widthOfTextAtSize(p.slice(0,n+1),t)<=ancho)n++;if(l){r.push(l);l='';}r.push(p.slice(0,n));p=p.slice(n);}const x=l?l+' '+p:p;if(l&&f.widthOfTextAtSize(x,t)>ancho){r.push(l);l=p;}else l=x;}r.push(l);}return r;};
 h.escribir=(s,x,y,{t=10,f=normal,color=c.tinta,der=false}={})=>{s=limpio(s).replace(/\n/g,' ');h.page.drawText(s,{x:der?x-f.widthOfTextAtSize(s,t):x,y,size:t,font:f,color});};
 h.linea=(y,{x=M,ancho=ANCHO,color=c.linea,g=.6}={})=>h.page.drawLine({start:{x,y},end:{x:x+ancho,y},thickness:g,color});
 h.poner=(im,x,y,mw,mh,{der=false,centro=false}={})=>{if(!im)return 0;const s=im.scaleToFit(mw,mh);h.page.drawImage(im,{x:der?x-s.width:centro?x+(mw-s.width)/2:x,y,...s});return s.height;};
 h.nueva=()=>{h.page=pdf.addPage([W,H]);if(logo)h.poner(logo,M,H-54,150,28);else h.escribir(consulta,M,H-46,{t:12,f:negrita,color:c.acento});h.escribir(titulo,W-M,H-45,{t:9,color:c.gris,der:true});h.linea(H-64,{color:c.acento,g:1.2});h.y=H-90;};
 h.cabe=n=>{if(h.y-n<PISO)h.nueva();};
 h.texto=(s,{t=10,negra=false,color=c.tinta,abajo=8,x=M,ancho=ANCHO}={})=>{if(!limpio(s).trim())return;for(const l of partir(s,ancho,t,negra?negrita:normal)){h.cabe(t*1.4);h.escribir(l,x,h.y-t,{t,f:negra?negrita:normal,color});h.y-=t*1.42;}h.y-=abajo;};
 h.titulo=(s,resto=70)=>{h.cabe(resto);h.y-=6;h.texto(s,{t:14,negra:true,color:c.acento,abajo:6});};
 // Tabla con líneas finas. Una fila nunca se corta salvo que no quepa en una página completa. «pinta» colorea una celda.
 h.tabla=(cab,filas,anchos,{t=9.3,derecha=[],pinta}={})=>{
  const alto=t*1.35,total=anchos.reduce((a,b)=>a+b,0);anchos=anchos.map(a=>a*ANCHO/total);
  const fila=(vals,es,i)=>{const f=es?negrita:normal,ls=vals.map((v,j)=>partir(v,anchos[j]-12,t,j===0&&!es?negrita:f));
   while(ls.some(l=>l.length)){const max=Math.max(...ls.map(l=>l.length)),pide=max*alto+9;if(h.y-pide<PISO&&!es){const entero=H-90-PISO-30;if(pide<entero||h.y-PISO<60){h.nueva();cabecera();}}
    const n=Math.min(max,Math.max(1,Math.floor((h.y-PISO-9)/alto))),trozo=ls.map(l=>l.splice(0,n)),a=n*alto+9;if(es)h.page.drawRectangle({x:M,y:h.y-a,width:ANCHO,height:a,color:c.suave});
    let x=M;trozo.forEach((l,j)=>{const color=es?c.acento:pinta?.(i,j)||c.tinta;l.forEach((s,k)=>h.escribir(s,derecha.includes(j)?x+anchos[j]-6:x+6,h.y-5-t-k*alto,{t,f:j===0||es?negrita:normal,color,der:derecha.includes(j)}));x+=anchos[j];});h.y-=a;h.linea(h.y);}};
  const cabecera=()=>fila(cab,true,-1);h.cabe(60);cabecera();filas.forEach((r,i)=>fila(r,false,i));h.y-=14;};
 h.datos=pares=>{const n=2,a=ANCHO/n;pares=pares.filter(p=>p[1]);for(let i=0;i<pares.length;i+=n){h.cabe(32);pares.slice(i,i+n).forEach(([k,v],j)=>{h.escribir(k,M+j*a,h.y-8,{t:8,color:c.gris});h.escribir(partir(v,a-14,11,negrita)[0],M+j*a,h.y-21,{t:11,f:negrita});});h.y-=32;}h.y-=4;};
 h.cifras=l=>{const a=(ANCHO-10*(l.length-1))/l.length;h.cabe(66);l.forEach(([k,v,u],i)=>{const x=M+i*(a+10);h.page.drawRectangle({x,y:h.y-54,width:a,height:54,color:c.suave});h.escribir(k,x+10,h.y-17,{t:8.5,color:c.gris});h.escribir(v,x+10,h.y-40,{t:18,f:negrita,color:c.acento});h.escribir(u,x+14+negrita.widthOfTextAtSize(limpio(v),18),h.y-40,{t:9,color:c.gris});});h.y-=70;};
 h.portada=(bajada='')=>{
  const p=h.page=pdf.addPage([W,H]);p.drawRectangle({x:0,y:H-12,width:W,height:12,color:c.acento});if(logo)h.poner(logo,M,H-120,260,64);else h.escribir(consulta,M,H-96,{t:22,f:negrita,color:c.acento});
  let y=H-200;if(img.portada){const s=img.portada.scaleToFit(ANCHO,300);p.drawImage(img.portada,{x:M+(ANCHO-s.width)/2,y:H-150-s.height,...s});y=H-190-s.height;}else y=H-330;
  for(const l of partir(ajustes.titulo||titulo,ANCHO,30,negrita)){h.escribir(l,M,y,{t:30,f:negrita,color:c.tinta});y-=36;}for(const l of partir(ajustes.titulo?titulo+(ajustes.bajada?'\n'+ajustes.bajada:''):ajustes.bajada||bajada,ANCHO,13)){h.escribir(l,M,y,{t:13,color:c.gris});y-=18;}
  h.linea(150,{color:c.acento,g:1.2});h.escribir(d.paciente.nombre,M,124,{t:16,f:negrita});h.escribir(fechaLarga(d.hoy),M,106,{t:10.5,color:c.gris});const f=ajustes.firma,pro=f.nombre||d.profesional?.nombre;if(pro){h.escribir(pro,W-M,124,{t:11,f:negrita,der:true});h.escribir(f.titulo||d.profesional?.especialidad||'',W-M,107,{t:9.5,color:c.gris,der:true});}
 };
 h.firma=()=>{const f=ajustes.firma,pro=f.nombre||d.profesional?.nombre||consulta;h.cabe(130);h.y-=70;const x=W-M-220;h.poner(img.firma,x,h.y+4,220,62,{centro:true});h.linea(h.y,{x,ancho:220,color:c.gris});[[pro,10,negrita],[f.titulo||d.profesional?.especialidad,9,normal],[f.registro,9,normal]].filter(l=>l[0]).forEach(([s,t,ff],i)=>{s=limpio(s);h.escribir(s,x+(220-ff.widthOfTextAtSize(s,t))/2,h.y-14-i*13,{t,f:ff,color:i?c.gris:c.tinta});});h.y-=54;};
 h.cerrar=async()=>{const ps=pdf.getPages();ps.forEach((p,i)=>{h.page=p;h.linea(46);const pie=ajustes.pie||[consulta,d.paciente.nombre].join(' · '),x=img.pie?M+h.img.pie.scaleToFit(90,22).width+10:M;if(img.pie)h.poner(img.pie,M,17,90,22);h.escribir(partir(pie,ANCHO-60-(x-M),8)[0],x,26,{t:8,color:c.gris});h.escribir(`${i+1} / ${ps.length}`,W-M,26,{t:8,color:c.gris,der:true});});pdf.setTitle(limpio(titulo+' · '+d.paciente.nombre));pdf.setAuthor(limpio(consulta));pdf.setLanguage('es-CL');return pdf.save();};
 h.negrita=negrita;h.normal=normal;return h;
}
const metrica=k=>metrics.find(m=>m[0]===k),valor=(r,k)=>Number.isFinite(r?.[k])?num(r[k],['whtr','whr'].includes(k)?2:1)+(metrica(k)[2]?' '+metrica(k)[2]:''):'';
const ultimo=d=>{const c=d.controles.at(-1);if(!c)throw new Error('Este paciente aún no tiene controles guardados.');return c;};
// Líneas de evolución: una por medida, con sus propios límites. Solo une controles medidos con el mismo método.
function evolucion(h,controles){
 const series=['weight','fatPct','muscle','waist'].map(k=>[k,controles.filter(x=>Number.isFinite(x.result?.[k])&&comparable(controles.at(-1),x,k)).slice(-8)]).filter(s=>s[1].length>1);if(!series.length)return;
 const a=(ANCHO-20)/2,alto=70;h.titulo('Tu evolución',Math.ceil(series.length/2)*(alto+34)+30);
 series.forEach(([k,l],i)=>{if(i%2===0)h.cabe(alto+32);const x=M+(i%2)*(a+20),y0=h.y-34-alto+30,vs=l.map(p=>p.result[k]),min=Math.min(...vs),max=Math.max(...vs),m=(max-min)*.25||1,t=l.map(p=>Date.parse(p.date)),px=j=>x+18+(a-36)*(t[j]-t[0])/(t.at(-1)-t[0]||1),py=v=>y0+(alto-40)*(v-min+m)/(max-min+2*m);
  h.escribir(metrica(k)[1]+' ('+metrica(k)[2]+')',x,h.y-10,{t:9.5,f:h.negrita});h.linea(y0,{x,ancho:a});
  l.forEach((p,j)=>{if(j)h.page.drawLine({start:{x:px(j-1),y:py(vs[j-1])},end:{x:px(j),y:py(vs[j])},thickness:1.6,color:h.c.acento});});
  l.forEach((p,j)=>{h.page.drawCircle({x:px(j),y:py(vs[j]),size:3,color:h.c.acento});if(j===0||j===l.length-1){const s=num(vs[j]),f=fechaCorta(p.date);h.escribir(s,px(j)-h.negrita.widthOfTextAtSize(s,9)/2,py(vs[j])+7,{t:9,f:h.negrita});h.escribir(f,j?x+a:x,y0-12,{t:8,color:h.c.gris,der:!!j});}});
  if(i%2||i===series.length-1)h.y-=alto+34;});h.y-=4;
}
function resultados(h,d){if(!d.resultados?.length)return;h.titulo('Resultados de exámenes');const l=d.resultados.slice(0,30);h.tabla(['Examen','Resultado','Referencia','Fecha'],l.map(r=>[r.nombre+(r.nota?'\n'+r.nota:''),[r.valor,r.unidad].filter(Boolean).join(' ')+(r.estado?r.estado==='alterado'?' · fuera de rango':' · en rango':''),r.referencia||'-',fechaCorta(r.fecha)]),[3,2.4,2,1.2],{pinta:(i,j)=>j===1&&l[i].estado==='alterado'?h.c.terracota:null});}

function evaluacion(h,d){
 const c=ultimo(d),m=normalizeMeasurements(c.measurements),r=c.result;h.portada('Resultados del '+fechaLarga(c.date));h.nueva();h.texto('Evaluación del '+fechaLarga(c.date),{t:18,negra:true,color:h.c.acento});h.datos([['Nombre',d.paciente.nombre],['Edad',m.age?m.age+' años':''],['Estatura',m.height?num(m.height)+' cm':''],['Método de grasa',r.fatPct===null?'':r.fatMethod]]);
 h.cifras([['Peso','weight'],['Grasa','fatPct'],['Músculo','muscle'],['IMC','bmi']].filter(x=>Number.isFinite(r[x[1]])).map(([n,k])=>[n,num(r[k]),metrica(k)[2]]));
 if(Number.isFinite(r.fatMass)&&r.weight>0){const musculo=Number.isFinite(r.muscle)&&r.muscle<r.ffm?r.muscle:0,p=[['Grasa',r.fatMass,h.c.medio],...(musculo?[['Músculo',musculo,h.c.acento]]:[]),[musculo?'Huesos, órganos y agua':'Libre de grasa',r.weight-r.fatMass-musculo,h.c.linea]];h.titulo('De qué se compone tu peso',90);let x=M;for(const [,kg,color] of p){const a=ANCHO*kg/r.weight;h.page.drawRectangle({x,y:h.y-20,width:Math.max(0,a-2),height:20,color});x+=a;}h.y-=34;x=M;for(const [n,kg,color] of p){h.page.drawRectangle({x,y:h.y-8,width:8,height:8,color});h.escribir(`${n}: ${num(kg)} kg (${num(kg/r.weight*100,0)} %)`,x+13,h.y-8,{t:8});x+=ANCHO/3;}h.y-=22;}
 h.titulo('Resultados');h.tabla(['Medida','Resultado'],metrics.filter(([k])=>!k.startsWith('ib')&&valor(r,k)).map(([k,n])=>[n.replace('Σ','Suma de ').replace(/Suma de (\d)/,'Suma de $1'),valor(r,k)]),[3,1],{derecha:[1]});if(r.preliminary)h.texto('Estimación preliminar: faltan tomas repetidas de algunos pliegues.',{color:h.c.gris});
 const med=girthSites.filter(([k])=>Number.isFinite(m[k])).map(([k,n])=>[n,num(m[k])+' cm']),pl=skinSites.filter(([k])=>(m.protocol!=='isak8'||isakKeys.includes(k))&&siteMean(m,k)!==null).map(([k,n])=>[n,num(siteMean(m,k))+' mm']),ib=inbodyFields.filter(([k])=>Number.isFinite(r[k])).map(([k,n,u])=>[n,num(r[k],2)+(u?' '+u:'')]);
 for(const [t,l] of [['Perímetros',med],['Pliegues',pl],['Bioimpedancia',ib]])if(l.length){h.titulo(t);h.tabla(['Medida','Registro'],l,[3,1],{derecha:[1]});}
 evolucion(h,d.controles);h.titulo('Próximo control');h.texto(d.paciente.proximoControl?fechaLarga(d.paciente.proximoControl):'Lo acordaremos juntos.');h.texto('Estas cifras son estimaciones y pueden variar entre mediciones. Importa cómo evolucionan junto con tu energía, tu alimentación y tu rendimiento.',{t:9,color:h.c.gris});
}
function clinico(h,d){
 const c=ultimo(d),r=c.result,m=c.measurements,adulto=lecturaAdulto(m);h.nueva();h.texto('Informe clínico',{t:20,negra:true,color:h.c.acento});h.datos([['Nombre',d.paciente.nombre],['Edad',m.age?m.age+' años':''],['Fecha de evaluación',fechaLarga(c.date)],['Próximo control',fechaLarga(d.paciente.proximoControl)]]);
 const f=[['Peso',valor(r,'weight'),''],['Estatura',m.height?num(m.height)+' cm':'',''],['IMC',valor(r,'bmi'),adulto&&r.bmi?imcAdulto(r.bmi):''],['Cintura',valor(r,'waist'),''],['Cintura / talla',valor(r,'whtr'),adulto&&r.whtr?cinturaTalla(r.whtr):''],['Cadera',m.hip?num(m.hip)+' cm':'',''],['Pantorrilla',m.calf?num(m.calf)+' cm':'',''],['Muñeca',m.wrist?num(m.wrist)+' cm':'',contextura(m)?'Contextura '+contextura(m).toLowerCase():''],['Grasa corporal',valor(r,'fatPct'),r.fatPct?r.fatMethod:''],['Músculo',valor(r,'muscle'),r.muscle?r.muscleMethod:'']].filter(x=>x[1]);
 h.tabla(['Medida','Resultado','Interpretación o método'],f,[2,1.4,3]);if(adulto&&r.bmi)h.texto('El IMC no distingue músculo de grasa: en deportistas se interpreta junto con la composición corporal.',{t:8.5,color:h.c.gris});
 if(d.diagnostico){h.titulo('Diagnóstico nutricional');h.texto(d.diagnostico);}resultados(h,{...d,resultados:d.resultados?.slice(0,8)});if(d.pauta?.indicaciones){h.titulo('Indicaciones');h.texto(d.pauta.indicaciones);}h.firma();
}
function comparativa(h,d,{desde,hasta}={}){
 const l=d.controles,b=l.find(c=>c.date===hasta)||l.at(-1),a=l.find(c=>c.date===desde)||l[l.indexOf(b)-1];if(!a||!b||a===b)throw new Error('Se necesitan dos controles para compararlos.');const [x,y]=a.date<=b.date?[a,b]:[b,a],fs=filasComparacion(x,y);if(!fs.length)throw new Error('Esos controles no tienen medidas en común.');
 h.nueva();h.texto('Comparación de controles',{t:20,negra:true,color:h.c.acento});h.datos([['Nombre',d.paciente.nombre],['Tiempo entre controles',Math.round((Date.parse(y.date)-Date.parse(x.date))/864e5)+' días'],['Primer control',fechaLarga(x.date)],['Segundo control',fechaLarga(y.date)]]);
 const f=(v,k)=>num(v,['whtr','whr'].includes(k)?2:1);h.tabla(['Medida',fechaCorta(x.date),fechaCorta(y.date),'Diferencia'],fs.map(r=>[r.nombre+(r.unidad?` (${r.unidad})`:''),f(r.antes,r.k),f(r.ahora,r.k),r.dif===null?'Otro método':r.signo===0?'Igual':(r.dif>0?'Sube ':'Baja ')+f(Math.abs(r.dif),r.k)]),[3,1.2,1.2,1.5],{derecha:[1,2,3],pinta:(i,j)=>j!==3?null:fs[i].dif===null?h.c.gris:fs[i].signo*fs[i].favor>0?h.c.oliva:fs[i].signo*fs[i].favor<0?h.c.terracota:null});
 if(fs.some(r=>r.dif===null))h.texto('«Otro método»: las dos mediciones usaron ecuaciones o protocolos distintos y no se pueden restar.',{t:9,color:h.c.gris});evolucion(h,l.filter(c=>c.date<=y.date));
}
function pauta(h,d){
 const p=d.pauta;if(!p)throw new Error('Este paciente aún no tiene una pauta vigente.');h.portada(p.titulo);h.nueva();h.texto('Tu semana',{t:18,negra:true,color:h.c.acento});const moldes=p.moldes?.length?p.moldes:[{nombre:'Todos los días',dias:[0,1,2,3,4,5,6],...p}];
 h.tabla(['Día','Pauta','Energía','Carbohidratos','Proteínas','Grasas'],DIAS.map((dia,i)=>{const m=moldes.find(x=>x.dias.includes(i));if(!m)return [dia,'-','','','',''];const g=n=>m.macros.find(x=>x.nombre===n);return [dia,m.nombre,num(m.objetivo??m.energia,0)+' kcal',...['Carbohidratos','Proteínas','Grasas'].map(n=>g(n)?num(g(n).gramos,0)+' g':'')];}),[1.5,2.3,1.4,1.7,1.4,1.1]);
 h.texto('P = porción de intercambio. Elige alternativas del mismo grupo y respeta las porciones de cada comida. Las verduras de libre consumo son a gusto.',{color:h.c.gris});if(p.indicaciones){h.titulo('Indicaciones para ti');h.texto(p.indicaciones);}
 moldes.forEach((m,i)=>{h.cabe(200);h.titulo(m.nombre+(m.dias.length&&m.dias.length<7?': '+m.dias.map(x=>DIAS[x].toLowerCase()).join(', '):''));if(!i&&h.img.ejemplo){const s=h.img.ejemplo.scaleToFit(ANCHO,150);h.cabe(s.height+80);h.page.drawImage(h.img.ejemplo,{x:M,y:h.y-s.height,...s});h.y-=s.height+14;}
  h.tabla(['Comida','Porciones','Ejemplo'],m.comidas.map(x=>[x.nombre+(x.horario?'\n'+x.horario:''),x.intercambios.map(g=>num(g.porciones,2)+' P '+g.nombre.toLowerCase()).join('\n')||'-',x.ejemplo||'-']),[1.4,1.6,2.6]);});
 if(p.suplementos?.length){h.titulo('Suplementos');h.tabla(['Suplemento','Dosis','Horario','Nota'],p.suplementos.map(s=>[[s.nombre,s.marca].filter(Boolean).join(' · '),s.dosis,s.horario,s.nota]),[1.5,1.4,1.2,2]);}
 h.nueva();h.texto('Alimentos y equivalencias',{t:18,negra:true,color:h.c.acento});h.texto('Cada fila es 1 porción (1 P). Para media porción usa la mitad. Los aportes son los propios de cada alimento en esa cantidad; «-» indica que no tenemos el dato.',{color:h.c.gris});
 for(const g of p.grupos){if(!g.alimentos.length)continue;h.titulo(g.nombre+(g.libre?' · a gusto':''),120);if(g.porque)h.texto(g.porque,{t:9.5,color:h.c.gris});h.tabla(g.libre?['Alimento']:['Alimento','Medida casera','g','kcal','Prot. g','Carb. g','Grasas g'],g.alimentos.map(a=>g.libre?[a.nombre]:[a.nombre,a.medida,a.gramos===null?'':num(a.gramos,0),...[0,1,2,5].map(i=>cifra(a.info?.v?.[i],i)||'-')]),g.libre?[1]:[2.3,2,.7,.7,.8,.8,.9],{derecha:g.libre?[]:[2,3,4,5,6]});}
 h.texto('Fuente de los aportes: '+FUENTE+', o la ficha del producto. Son aproximados y cambian según marca y preparación.',{t:9,color:h.c.gris});
}
function examenes(h,d,{orden}={}){
 const o=d.ordenes.find(x=>x.id===orden)||d.ordenes[0];if(!o)throw new Error('Primero crea una orden de exámenes.');h.nueva();h.texto('Orden de exámenes',{t:20,negra:true,color:h.c.acento});h.datos([['Nombre',d.paciente.nombre],['Fecha',fechaLarga(o.fecha)],['Edad',d.paciente.edad?d.paciente.edad+' años':''],['Motivo',o.motivo.length<=45?o.motivo:'']]);if(o.motivo.length>45){h.texto('Motivo',{t:9,color:h.c.gris,abajo:2});h.texto(o.motivo);}
 h.titulo('Se solicita');for(const e of o.examenes){h.cabe(22);h.page.drawCircle({x:M+4,y:h.y-8,size:2.2,color:h.c.acento});h.texto(e,{t:11,x:M+16,ancho:ANCHO-16,abajo:5});}if(o.nota){h.titulo('Indicaciones');h.texto(o.nota);}h.firma();
}
/* d: respuesta de /api/informes más «hoy» y, para el programa, «entrenamiento» {sesiones, semana, programa}. */
export async function crearInforme(tipo,d,{PDFLib=globalThis.PDFLib,...opciones}={}){
 if(!PDFLib)throw new Error('No se pudo cargar el generador de PDF. Recarga la página.');
 if(tipo==='entrenamiento'){const {createWeeklyPDF}=await import('./program-pdf.js'),e=d.entrenamiento||{};return (await createWeeklyPDF({patient:{id:d.paciente.id,name:d.paciente.nombre},week:opciones.semana||e.semana,sessions:e.sesiones||[],programName:e.programa||'',PDFLib,informe:{acento:(ACENTOS.find(a=>a.id===d.marca?.color)||ACENTOS[0]).claro.slice(1),logo:d.marca?.logo||'',consulta:d.profesional?.consulta||'NuTraining',pie:conBase(d.ajustes).pie}})).bytes;}
 const h=await hoja(d,tituloInforme(tipo),PDFLib);({evaluacion,clinico,comparativa,pauta,examenes})[tipo](h,d,opciones);return h.cerrar();
}
