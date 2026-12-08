import {calculateAnthro,normalizeMeasurements,siteMean,isakKeys} from './anthropometry.js';
const n=(v,u)=>Number(v).toLocaleString('es-CL',{maximumFractionDigits:1})+' '+u;
export function patientSummary(anthro,patient={}){
 if(!anthro?.measurements)return null;
 const m=normalizeMeasurements(anthro.measurements),r=calculateAnthro(m),measured=[];
 for(const [key,label,unit,why] of [
 ['weight','Peso','kg','Seguimos cambios junto con tus hábitos y bienestar.'],
 ['height','Estatura','cm','Nos ayuda a ajustar los cálculos a tu tamaño corporal.'],
 ['waist','Cintura','cm','Permite seguir cómo cambia el contorno de tu zona abdominal.'],
 ['hip','Cadera','cm','Complementa la medida de cintura y permite comparar controles.'],
 ['arm','Brazo','cm','Con su pliegue, ayuda a estimar el músculo.'],
 ['thighGirth','Muslo','cm','Con su pliegue, ayuda a estimar el músculo.'],
 ['calf','Pantorrilla','cm','Con su pliegue, ayuda a estimar el músculo.']])if(m[key]!==null)measured.push([label,n(m[key],unit),why]);
 const labels={triceps:'Brazo posterior',subscapular:'Bajo el omóplato',biceps:'Brazo anterior',iliacCrest:'Sobre la cadera',supraspinale:'Lado del abdomen',abdominal:'Abdomen',thigh:'Muslo anterior',calfFold:'Pantorrilla interna'};
 for(const key of isakKeys){const v=siteMean(m,key);if(v!==null)measured.push(['Pliegue: '+labels[key],n(v,'mm'),'Seguimiento de la grasa bajo la piel.']);}
 if(!measured.length)return null;
 const results=[];
 if(r.fatPct!==null)results.push(['Grasa corporal estimada',n(r.fatPct,'%'),r.fatMass!==null?n(r.fatMass,'kg')+' de tu peso corresponden a grasa.':'Estimación a partir de tus medidas.']);
 if(r.muscle!==null)results.push(['Músculo estimado',n(r.muscle,'kg'),r.musclePct!==null?n(r.musclePct,'%')+' de tu peso. Se estima usando pliegues, contornos y datos personales.':'Estimación a partir de tus medidas.']);
 if(r.ffm!==null)results.push(['Peso libre de grasa',n(r.ffm,'kg'),'Incluye músculo, agua, huesos y órganos.']);
 return {date:anthro.date||'',measured,results,preliminary:r.preliminary===true,nextControl:patient?.nextControl||patient?.next_control||'',note:'Estas cifras son estimaciones y pueden variar entre mediciones. Nos interesa su evolución junto con cómo te sientes, tu alimentación y tu rendimiento.',followup:'En tu próximo control revisaremos cómo te acomodó la pauta, tu energía y las dificultades que aparecieron. Compararemos las medidas y ajustaremos el plan contigo. Anota lo que te resultó fácil y lo que necesites cambiar; cada control nos ayuda a encontrar una alimentación que puedas mantener.'};
}
