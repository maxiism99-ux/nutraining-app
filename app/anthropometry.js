export const skinSites=[['chest','Pectoral'],['axillary','Axilar medio'],['triceps','Tríceps'],['subscapular','Subescapular'],['abdominal','Abdominal'],['suprailiac','Suprailíaco (JP)'],['thigh','Muslo anterior medio'],['calfFold','Pantorrilla medial'],['biceps','Bíceps'],['iliacCrest','Cresta ilíaca (ISAK)'],['supraspinale','Supraespinal (ISAK)']];
export const jpKeys=['chest','axillary','triceps','subscapular','abdominal','suprailiac','thigh'];
export const isakKeys=['triceps','subscapular','biceps','iliacCrest','supraspinale','abdominal','thigh','calfFold'];
export const carterKeys=['triceps','subscapular','supraspinale','abdominal','thigh','calfFold'];
export const durninKeys=['triceps','subscapular','biceps','iliacCrest'];
export const muscleKeys=['triceps','thigh','calfFold'];
export const protocolName=m=>m.protocol==='simple'?'Medidas simples':m.protocol==='isak8'?'Registro de sitios ISAK':'Registro Jackson–Pollock';
export function validMeasurementOptions(raw){return (raw.protocol===undefined||['jp7','isak8','simple'].includes(raw.protocol))&&(raw.fatMethod===undefined||['jp7','carter6','durnin4','manual','none'].includes(raw.fatMethod))&&(raw.athlete===undefined||typeof raw.athlete==='boolean');}
export const girthSites=[['waist','Cintura'],['hip','Cadera'],['arm','Brazo relajado medio'],['thighGirth','Muslo medio'],['calf','Pantorrilla máxima'],['wrist','Muñeca']];
// Resultados del informe InBody (bioimpedancia) que se anotan junto a cada control: [clave, nombre, unidad, mínimo, máximo, decimales]
export const inbodyFields=[['ibWeight','Peso (bioimpedancia)','kg',1,500,1],['ibSmm','Masa músculo esquelética','kg',1,150,1],['ibFatMass','Masa grasa corporal','kg',0.1,300,1],['ibFatPct','Porcentaje de grasa corporal','%',1,75,1],['ibTbw','Agua corporal total','L',1,150,1],['ibVisceral','Nivel de grasa visceral','nivel',1,30,0],['ibBmr','Metabolismo basal','kcal',300,5000,0],['ibWhr','Relación cintura-cadera','',0.4,1.6,2],['ibScore','Puntaje del equipo','pts',1,100,0],['ibPhase','Ángulo de fase','°',1,20,1]];
export const metrics=[['weight','Peso','kg'],['fatPct','Grasa','%'],['fatMass','Masa grasa','kg'],['ffm','Masa libre de grasa','kg'],['ffmPct','Libre de grasa','%'],['muscle','Músculo esquelético','kg'],['musclePct','Músculo / peso','%'],['waist','Cintura','cm'],['sum7','Σ7 pliegues','mm'],['sum8','Σ8 pliegues','mm'],['sum6','Σ6 pliegues','mm'],['bmi','IMC','kg/m²'],['ffmi','Índice masa libre','kg/m²'],['fmi','Índice masa grasa','kg/m²'],['whtr','Cintura / talla',''],['whr','Cintura / cadera',''],['ibSmm','Bioimpedancia · músculo esquelético','kg'],['ibFatPct','Bioimpedancia · grasa corporal','%'],['ibVisceral','Bioimpedancia · grasa visceral','nivel']];
export const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const value=(x,min,max)=>x!==''&&x!==null&&x!==undefined&&Number.isFinite(Number(x))&&Number(x)>=min&&Number(x)<=max?Number(x):null;
export function normalizeMeasurements(input={}){const m={};for(const [k,min,max] of [['weight',1,500],['height',50,250],['age',1,120],['manualFat',0.1,70],['manualMuscle',0.1,200]])m[k]=value(input[k],min,max);for(const [k] of girthSites)m[k]=value(input[k],1,250);for(const [k] of skinSites)m[k]=[0,1,2].map(i=>value(input[k]?.[i],0.1,100));m.sex=['male','female'].includes(input.sex)?input.sex:'male';m.protocol=['isak8','simple'].includes(input.protocol)?input.protocol:'jp7';m.athlete=input.athlete===true;m.fatMethod=['manual','carter6','durnin4','none','jp7'].includes(input.fatMethod)?input.fatMethod:'jp7';m.muscleMethod=['lee','leePeso','manual','none'].includes(input.muscleMethod)?input.muscleMethod:'lee';m.population=['0','-2','1.1'].includes(String(input.population))?String(input.population):'';m.special=input.special===true;m.source=String(input.source||'').slice(0,250);m.notes=String(input.notes||'').slice(0,2000);m.evaluator=String(input.evaluator||'').slice(0,150);m.inbody=Object.fromEntries(inbodyFields.map(([k,,,min,max])=>[k,value(input.inbody?.[k],min,max)]));m.inbodyDevice=String(input.inbodyDevice||'').slice(0,120);return m;}
export function siteMean(m,key){const v=(m[key]||[]).filter(Number.isFinite);if(!v.length)return null;if(m.protocol==='isak8'&&v.length===3)return [...v].sort((a,b)=>a-b)[1];return v.reduce((a,b)=>a+b,0)/v.length;}
export function foldQuality(m,key){const v=(m[key]||[]).filter(Number.isFinite);if(!v.length)return 'pending';if(m.protocol!=='isak8')return 'legacy';if(v.length<2)return 'duplicate';if(v.length===3)return 'median';return Math.abs(v[0]-v[1])/((v[0]+v[1])/2)>.05?'third':'mean';}
export function calculateAnthro(raw){const m=normalizeMeasurements(raw),r=Object.fromEntries(metrics.map(([k])=>[k,null])),messages=[],means=Object.fromEntries(skinSites.map(([k])=>[k,siteMean(m,k)]));r.weight=m.weight;r.waist=m.waist;r.bmi=m.weight&&m.height?m.weight/(m.height/100)**2:null;r.whtr=m.waist&&m.height?m.waist/m.height:null;r.whr=m.waist&&m.hip?m.waist/m.hip:null;
const sum=keys=>keys.every(k=>means[k]!==null)?keys.reduce((n,k)=>n+means[k],0):null;r.sum7=sum(jpKeys);r.sum8=m.protocol==='isak8'?sum(isakKeys):null;r.sum6=m.protocol==='isak8'?sum(carterKeys):null;
r.sum4=m.protocol==='isak8'?sum(durninKeys):null;
let density=null,fatPct=null,muscle=null;
if(m.fatMethod==='none'&&m.protocol==='simple');
else if(m.fatMethod==='none')messages.push('El registro de pliegues describe adiposidad. Selecciona una ecuación adecuada o registra un porcentaje medido para obtener masa grasa.');
else if(m.fatMethod==='manual'){fatPct=m.manualFat;if(fatPct!==null&&!m.source.trim()){fatPct=null;messages.push('Indica la fuente del porcentaje de grasa medido.');}else if(fatPct===null)messages.push('Ingresa el porcentaje de grasa medido.');}
else if(m.fatMethod==='carter6'){
 if(m.protocol!=='isak8')messages.push('Carter requiere los seis sitios ISAK indicados; selecciona ISAK · 8 pliegues.');
 else if(m.special||!m.age||m.age<18||!m.athlete)messages.push('Carter: selecciona esta estimación solo para un deportista adulto sin situación clínica especial; confirma la población deportiva.');
 else if(r.sum6===null)messages.push('Grasa Carter: completa tríceps, subescapular, supraespinal, abdominal, muslo anterior y pantorrilla medial.');
 else {const p=m.sex==='male'?2.585+.1051*r.sum6:3.580+.1548*r.sum6;if(p>0&&p<70)fatPct=p;else messages.push('Revisa los pliegues: la estimación Carter está fuera de un rango plausible.');}
}
else if(m.fatMethod==='durnin4'){
 // Durnin y Womersley (1974): log10 de cuatro pliegues, con constantes por sexo y edad; densidad a grasa con Siri.
 if(m.protocol!=='isak8')messages.push('Durnin–Womersley: para estimar grasa registra los pliegues ISAK.');
 else if(m.special||!m.age||m.age<17||m.age>72)messages.push('Durnin–Womersley: estima grasa entre 17 y 72 años y sin situación clínica especial.');
 else if(r.sum4===null)messages.push('Grasa Durnin–Womersley: completa bíceps, tríceps, subescapular y cresta ilíaca.');
 else {const i=[20,30,40,50,999].findIndex(x=>m.age<x),[c,k]=(m.sex==='male'?[[1.1620,.0630],[1.1631,.0632],[1.1422,.0544],[1.1620,.0700],[1.1715,.0779]]:[[1.1549,.0678],[1.1599,.0717],[1.1423,.0632],[1.1333,.0612],[1.1339,.0645]])[i];density=c-k*Math.log10(r.sum4);const p=495/density-450;if(p>0&&p<70)fatPct=p;else messages.push('Revisa los pliegues: la estimación de grasa está fuera de un rango plausible.');}
}
else if(m.special)messages.push('En situaciones clínicas especiales utiliza un resultado medido y su fuente.');
else if(!m.age||m.age<18||m.age>(m.sex==='male'?61:55))messages.push('Jackson–Pollock: rango de referencia 18–61 años (masculina) o 18–55 (femenina). Usa un resultado medido fuera de ese rango.');
else if(r.sum7===null)messages.push('Completa al menos una toma de los siete pliegues para estimar grasa.');
else {const s=r.sum7,a=m.age;density=m.sex==='male'?1.112-0.00043499*s+0.00000055*s*s-0.00028826*a:1.097-0.00046971*s+0.00000056*s*s-0.00012828*a;const p=495/density-450;if(density>0&&p>0&&p<70)fatPct=p;else messages.push('La estimación de grasa queda fuera de un rango plausible. Revisa pliegues y unidades.');if(r.bmi>=30)messages.push('Con IMC ≥30 la estimación por pliegues puede presentar mayor sesgo.');}
r.fatPct=fatPct;r.ffmPct=fatPct===null?null:100-fatPct;r.fatMass=fatPct!==null&&m.weight?m.weight*fatPct/100:null;r.ffm=r.fatMass!==null?m.weight-r.fatMass:null;r.fmi=r.fatMass!==null&&m.height?r.fatMass/(m.height/100)**2:null;r.ffmi=r.ffm!==null&&m.height?r.ffm/(m.height/100)**2:null;
if(m.muscleMethod==='manual'){muscle=m.manualMuscle;if(muscle!==null&&!m.source.trim()){muscle=null;messages.push('Indica la fuente de la masa muscular medida.');}}
else if(m.muscleMethod==='leePeso'){
 // Lee (2000), segundo modelo: solo peso, talla, edad, sexo y población. Sirve cuando no hay pliegues.
 if(m.special||!m.age||m.age<20||m.age>81||r.bmi===null||r.bmi>=30)messages.push('Lee: estimación muscular disponible entre 20–81 años, IMC <30 y sin situación clínica especial.');
 else if(m.population==='')messages.push('Selecciona la categoría poblacional del modelo Lee para estimar músculo.');
 else muscle=.244*m.weight+7.8*m.height/100+6.6*(m.sex==='male'?1:0)-.098*m.age+({'-2':-1.2,'1.1':1.4}[m.population]||0)-3.3;
}
else if(m.muscleMethod==='lee'){
 if(m.special||!m.age||m.age<20||m.age>81||r.bmi===null||r.bmi>=30)messages.push('Lee: estimación muscular disponible entre 20–81 años, IMC <30 y sin situación clínica especial.');
 else if(m.population==='')messages.push('Selecciona la categoría poblacional del modelo Lee para estimar músculo.');
 else if(!m.height||!m.arm||!m.thighGirth||!m.calf||means.triceps===null||means.thigh===null||means.calfFold===null)messages.push('Músculo: faltan perímetros de brazo, muslo o pantorrilla, o sus pliegues.');
 else {const arm=m.arm-Math.PI*means.triceps/10,thigh=m.thighGirth-Math.PI*means.thigh/10,calf=m.calf-Math.PI*means.calfFold/10;if(Math.min(arm,thigh,calf)<=0)messages.push('Revisa los perímetros y pliegues: la corrección muscular no es positiva.');else muscle=(m.height/100)*(0.00744*arm**2+0.00088*thigh**2+0.00441*calf**2)+2.4*(m.sex==='male'?1:0)-0.048*m.age+Number(m.population)+7.8;}
}
if(muscle!==null&&(!m.weight||muscle<=0||muscle>=m.weight||(r.ffm!==null&&muscle>r.ffm))){muscle=null;messages.push('La masa muscular no es compatible con el peso o la masa libre de grasa. Revisa las medidas.');}r.muscle=muscle;r.musclePct=muscle!==null&&m.weight?muscle/m.weight*100:null;
const quality=Object.fromEntries(skinSites.map(([k])=>[k,foldQuality(m,k)])),used=[...new Set([...(m.fatMethod==='carter6'?carterKeys:m.fatMethod==='durnin4'?durninKeys:m.fatMethod==='jp7'?jpKeys:[]),...(m.muscleMethod==='lee'?muscleKeys:[])])],preliminary=m.protocol==='isak8'&&used.some(k=>['pending','duplicate','third'].includes(quality[k]));
if(preliminary)messages.push('Estimación preliminar: completa tomas duplicadas; si difieren más del 5 % respecto de su media, realiza una tercera. Con tres se usa la mediana.');
for(const [k,label] of skinSites){const vals=m[k].filter(Number.isFinite);if(m.protocol!=='isak8'&&vals.length>1&&(Math.max(...vals)-Math.min(...vals))/siteMean(m,k)>.1)messages.push(`Revisa las tomas de ${label}: difieren más de 10 %.`);}
for(const [k] of inbodyFields)r[k]=m.inbody[k];
return {...r,density,means,quality,preliminary,protocol:m.protocol,protocolLabel:protocolName(m),messages,fatMethod:m.fatMethod==='jp7'?'Jackson–Pollock 7 + Siri':m.fatMethod==='carter6'?'Carter · 6 pliegues · deportistas':m.fatMethod==='durnin4'?'Durnin–Womersley · 4 pliegues':m.fatMethod==='none'?'Sin estimación de grasa':`Medido · ${m.source}`,muscleMethod:m.muscleMethod==='lee'?'Lee 2000 · perímetros corregidos':m.muscleMethod==='leePeso'?'Lee 2000 · peso y talla':m.muscleMethod==='manual'?`Medido · ${m.source}`:'Sin estimación',version:'anthro-2'};}
export function comparable(a,b,key){if(!a||!b)return false;const sameProtocol=(a.measurements.protocol||'jp7')===(b.measurements.protocol||'jp7'),fatKeys=['fatPct','fatMass','ffm','ffmPct','ffmi','fmi'];if(fatKeys.includes(key))return a.measurements.fatMethod===b.measurements.fatMethod&&a.measurements.sex===b.measurements.sex&&(a.measurements.fatMethod==='manual'?a.measurements.source===b.measurements.source:sameProtocol);if(['muscle','musclePct'].includes(key))return a.measurements.muscleMethod===b.measurements.muscleMethod&&a.measurements.sex===b.measurements.sex&&a.measurements.population===b.measurements.population&&(a.measurements.muscleMethod==='manual'?a.measurements.source===b.measurements.source:sameProtocol);if(['sum7','sum8','sum6'].includes(key))return sameProtocol;return true;}
export function change(a,b,key){return comparable(a,b,key)&&Number.isFinite(a.result[key])&&Number.isFinite(b.result[key])?a.result[key]-b.result[key]:null;}

// Completion describes the recorded measurements, not clinical accuracy.
export function assessmentProgress(raw,result=calculateAnthro(raw)){
 const m=normalizeMeasurements(raw),label=k=>skinSites.find(s=>s[0]===k)?.[1]||girthSites.find(s=>s[0]===k)?.[1]||({age:'Edad',weight:'Peso',height:'Talla',population:'Constante poblacional de Lee',manualFat:'Porcentaje de grasa',manualMuscle:'Masa muscular',source:'Fuente del resultado'}[k]||k);
 const has=k=>skinSites.some(s=>s[0]===k)?result.means[k]!==null:m[k]!==null&&m[k]!=='';
 const pending=keys=>keys.filter(k=>!has(k)).map(label);
 const finish=(keys,value,method,message)=>{const missing=pending(keys),repeat=keys.filter(k=>['duplicate','third'].includes(result.quality[k])).map(label);return {missing,repeat,state:missing.length?'pending':value===null?'review':repeat.length?'preliminary':'estimated',message:missing.length?'Falta: '+missing.join(', ')+'.':value===null?message:repeat.length?'Repite: '+repeat.join(', ')+'.':'Tomas completas para este cálculo.'};};
 const fatKeys=m.fatMethod==='carter6'?carterKeys:m.fatMethod==='durnin4'?durninKeys:m.fatMethod==='jp7'?jpKeys:m.fatMethod==='manual'?['manualFat','source']:[];
 const muscleFields=m.muscleMethod==='lee'?['weight','height','age','population','arm','thighGirth','calf',...muscleKeys]:m.muscleMethod==='leePeso'?['weight','height','age','population']:m.muscleMethod==='manual'?['weight','manualMuscle','source']:[];
 const fatMessage=result.messages.find(s=>/Carter|Jackson|grasa|clínicas|fuente/i.test(s))||'Revisa el método y su aplicación a esta persona.';
 const muscleMessage=result.messages.find(s=>/Lee|muscular|Músculo:|corrección muscular|fuente/i.test(s))||'Revisa el método y su aplicación a esta persona.';
 return {fat:finish(fatKeys,result.fatPct,result.fatMethod,fatMessage),muscle:finish(muscleFields,result.musclePct,result.muscleMethod,muscleMessage),sum8:finish(isakKeys,result.sum8,'Registro de 8 sitios ISAK','Este control conserva otro protocolo.')};
}
// ---------- Obligatorios, lectura simple y comparación ----------
/* Medidas que pide el método elegido. Peso, talla y edad se exigen siempre; el resto, para poder calcular. */
export function requiredFields(m){
 const bio=m.fatMethod==='manual'||m.muscleMethod==='manual';
 return new Set(['weight','height','age',...(m.fatMethod==='carter6'?carterKeys:m.fatMethod==='durnin4'?durninKeys:m.fatMethod==='jp7'?jpKeys:[]),...(m.muscleMethod==='lee'?['population','arm','thighGirth','calf',...muscleKeys]:m.muscleMethod==='leePeso'?['population']:[]),...(bio?['ibFatPct','ibSmm']:[])]);
}
export const imcAdulto=v=>v<18.5?'Bajo peso':v<25?'Normal':v<30?'Sobrepeso':'Obesidad';
export const cinturaTalla=v=>v<.4?'Baja':v<.5?'Sin riesgo aumentado':v<.6?'Riesgo aumentado':'Riesgo alto';
export const lecturaAdulto=m=>Number(m.age)>=18&&Number(m.age)<65&&!m.special;
// Contextura según talla y muñeca (Grant).
export function contextura(m){if(!m.height||!m.wrist)return '';const r=m.height/m.wrist,[a,b]=m.sex==='male'?[10.4,9.6]:[11,10.1];return r>a?'Pequeña':r>=b?'Mediana':'Grande';}
// Qué cambios suelen ser favorables. El peso y las medidas sin dirección clara van en color neutro.
const FAVORABLE={fatPct:-1,fatMass:-1,fmi:-1,sum6:-1,sum7:-1,sum8:-1,ffm:1,muscle:1,musclePct:1,ffmi:1,ffmPct:1};
export function filasComparacion(a,b){return metrics.filter(([k])=>Number.isFinite(a.result?.[k])&&Number.isFinite(b.result?.[k])).map(([k,nombre,unidad])=>{const x=change(b,a,k),dif=x===null?null:Math.round(x*100)/100;return {k,nombre:nombre.replace(/Σ(\d)/,'Suma de $1'),unidad,antes:a.result[k],ahora:b.result[k],dif,signo:dif===null||Math.abs(dif)<.05&&!['whtr','whr'].includes(k)||dif===0?0:Math.sign(dif),favor:FAVORABLE[k]||0};});}
