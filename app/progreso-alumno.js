// Progreso del alumno: cumplimiento de la pauta, anillos de la semana, racha, ciclo y colores de la consulta.
// Solo cálculos: los usan la app del alumno, la pantalla del profesional y el servidor.
export const CUMPLE=80;
export const sensacionesDia=[['energia','Con energía'],['normal','Normal'],['cansancio','Con cansancio'],['hambre','Con hambre'],['hinchazon','Con hinchazón'],['molestias','Con molestias']];
export const POSES=[['frente','Frente'],['lado','Lado'],['espalda','Espalda']];
// Seis colores de acento. Cada uno trae su tono para modo claro y para modo oscuro, con contraste AA sobre el texto del botón.
export const ACENTOS=[
 {id:'marino',nombre:'Marino',claro:'#172a3d',oscuro:'#b9cfe6'},
 {id:'oliva',nombre:'Oliva',claro:'#48553a',oscuro:'#c7d3b7'},
 {id:'petroleo',nombre:'Petróleo',claro:'#1d5257',oscuro:'#a5d3d4'},
 {id:'ciruela',nombre:'Ciruela',claro:'#5a3554',oscuro:'#dcb8d5'},
 {id:'terracota',nombre:'Terracota',claro:'#854a37',oscuro:'#ecb9a2'},
 {id:'grafito',nombre:'Grafito',claro:'#3a3d39',oscuro:'#d3d4cb'}
];
const DIA=864e5,t=f=>Date.parse(f+'T12:00:00Z'),mover=(f,n)=>new Date(t(f)+n*DIA).toISOString().slice(0,10);
const suma=o=>Object.values(o||{}).reduce((n,v)=>n+(Number(v)||0),0);
/* Porcentaje de la pauta cumplida: lo que sobra en un grupo no compensa lo que falta en otro. */
export function cumplimiento(hecho,objetivo){
 const total=suma(objetivo);if(!(total>0))return null;
 return Math.round(Object.entries(objetivo).reduce((n,[g,v])=>n+Math.min(Number(v)||0,Number(hecho?.[g])||0),0)/total*100);
}
/* Anillos de la semana: sesiones hechas sobre planificadas y días con al menos 80 % de la pauta sobre los días que ya pasaron. */
export function anillosSemana({dias,hoy,sesiones=[],porciones=[]}){
 const transcurridos=dias.filter(d=>d<=hoy).length,con=porciones.filter(p=>dias.includes(p.fecha)&&(cumplimiento(p.hecho,p.objetivo)||0)>=CUMPLE).length,hechas=sesiones.filter(s=>s.hecha).length;
 return {entreno:{hecho:hechas,total:sesiones.length,pct:sesiones.length?Math.round(hechas/sesiones.length*100):null},pauta:{hecho:con,total:transcurridos,pct:transcurridos?Math.round(con/transcurridos*100):null}};
}
/* Racha: días seguidos con algún registro. Si hoy aún no hay, cuenta hasta ayer. */
export function racha(fechas,hoy){
 const con=new Set(fechas);let f=con.has(hoy)?hoy:mover(hoy,-1),n=0;while(con.has(f)){n++;f=mover(f,-1);}return n;
}
/* Ciclo: día actual, duración promedio y aviso si pasó mucho tiempo. No predice ovulación ni fertilidad. */
export function resumenCiclo(periodos,hoy){
 const l=periodos.filter(p=>p.inicio<=hoy).sort((a,b)=>b.inicio.localeCompare(a.inicio));if(!l.length)return null;
 const largos=l.slice(0,-1).map((p,i)=>Math.round((t(p.inicio)-t(l[i+1].inicio))/DIA)).filter(n=>n>=15&&n<=90).slice(0,6),dia=Math.round((t(hoy)-t(l[0].inicio))/DIA)+1;
 return {ultimo:l[0].inicio,dia,promedio:largos.length?Math.round(largos.reduce((a,b)=>a+b,0)/largos.length):null,ciclos:largos.length,ausente:dia>90};
}
