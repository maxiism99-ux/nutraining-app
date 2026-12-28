// Informes: tipos, lista base de exámenes, ajustes por defecto y vigencia del plan. Solo datos y cálculos.
export const TIPOS_INFORME=[
 ['evaluacion','Evaluación corporal completa','Portada, resultados, medidas, pliegues y evolución.'],
 ['clinico','Informe clínico simple','Una página con IMC, cintura, diagnóstico e indicaciones.'],
 ['comparativa','Comparación de controles','Dos controles frente a frente, con sus diferencias.'],
 ['pauta','Pauta semanal completa','La semana, las comidas de cada día, suplementos y equivalencias.'],
 ['examenes','Orden de exámenes','La orden elegida, con tu firma.'],
 ['entrenamiento','Programa de entrenamiento','Las sesiones de la semana, con sus videos.']
];
export const EXAMENES_BASE=['Hemograma completo','Perfil bioquímico','Perfil lipídico','Glicemia en ayunas','Insulina en ayunas','Hemoglobina glicosilada','Ferritina','Cinética de hierro','Vitamina D (25-OH)','Vitamina B12','TSH y T4 libre','Creatina quinasa (CK)','Electrolitos plasmáticos','Orina completa'];
export const AJUSTES_BASE={titulo:'',bajada:'',pie:'',firma:{nombre:'',titulo:'',registro:'',imagen:''},imagenes:{portada:'',ejemplo:'',pie:''},examenes:EXAMENES_BASE};
export const conBase=a=>({...AJUSTES_BASE,...a,firma:{...AJUSTES_BASE.firma,...a?.firma},imagenes:{...AJUSTES_BASE.imagenes,...a?.imagenes},examenes:Array.isArray(a?.examenes)?a.examenes:EXAMENES_BASE});
const DIA=864e5,t=f=>Date.parse(f+'T12:00:00Z');
export const sumarSemanas=(f,n)=>new Date(t(f)+n*7*DIA).toISOString().slice(0,10);
/* El plan rige desde su fecha hasta el próximo control. Sin control agendado, se sugiere a 6 u 8 semanas desde la fecha del
   plan, o desde hoy si ese día ya pasó. */
export function vigencia(inicio,control,hoy){
 const sugerir=n=>{const f=inicio?sumarSemanas(inicio,n):'';return f>hoy?f:sumarSemanas(hoy,n);},sugerencias=[6,8].map(n=>({semanas:n,fecha:sugerir(n)}));
 if(!inicio||!control||control<=inicio)return {estado:inicio?'sin-control':'sin-plan',sugerencias};
 const total=Math.round((t(control)-t(inicio))/DIA),quedan=Math.round((t(control)-t(hoy))/DIA);
 return {estado:quedan<0?'vencido':quedan<=7?'por-vencer':'vigente',total,quedan,pct:Math.min(100,Math.max(0,Math.round((total-quedan)/total*100))),sugerencias};
}
