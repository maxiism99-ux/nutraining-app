// Porciones que calzan: busca, de media en media porción, la combinación de grupos que deja energía, proteína,
// carbohidratos y grasa dentro de ±5 % de la meta. No toca lo que el profesional dejó fijo ni sus topes.
export const MARGEN=.05;
const K=['k','c','p','f'],r2=n=>Math.round(n*100)/100;
export const metaDe=req=>({k:req.target,c:req.c,p:req.p,f:req.f});
// Cómo va cada cifra: calza, falta o sobra.
export function estadoMeta(valor,meta,margen=MARGEN){if(!(meta>0))return {id:'sin',dif:0,pct:0};const dif=valor-meta;return {id:Math.abs(dif)<=meta*margen+1e-9?'calza':dif<0?'falta':'sobra',dif,pct:valor/meta*100};}
export const calza=(t,meta,margen=MARGEN)=>K.every(k=>!(meta[k]>0)||estadoMeta(t[k],meta[k],margen).id==='calza');
const suma=(x,g)=>{const t={k:0,c:0,p:0,f:0};for(let i=0;i<g.length;i++)for(const k of K)t[k]+=x[i]*g[i].alimento[k];return t;};
// grupos: [{id,alimento:{k,c,p,f},porciones,base,tope,fijo}] → {porciones:{id:n},total,calza,peor}
export function calzar(grupos,meta){
 const g=grupos.filter(x=>x.alimento),W={k:2.2,c:1,p:1.3,f:1.1};
 // El error manda; en empate gana lo más parecido a lo que ya había y a una pauta variada.
 const costo=x=>{const t=suma(x,g);let e=0,peor=0;for(const k of K)if(meta[k]>0){const d=(t[k]-meta[k])/meta[k];e+=W[k]*d*d;peor=Math.max(peor,Math.abs(d));}
  let lejos=0;for(let i=0;i<g.length;i++){const ref=g[i].porciones||g[i].base||0;lejos+=((x[i]-ref)/Math.max(2,ref))**2;}
  return e+Math.max(0,peor-MARGEN*.8)*4+lejos*.0006;};
 const libres=g.map((x,i)=>x.fijo?-1:i).filter(i=>i>=0),techo=i=>g[i].tope,parte=f=>g.map((x,i)=>x.fijo?x.porciones:Math.min(techo(i),Math.max(0,Math.round(f(x)*2)/2)));
 const base=g.reduce((n,x)=>n+x.alimento.k*(x.base||0),0),escala=base>0?meta.k/base:1;
 let mejor=null,menor=Infinity;
 for(const inicio of [parte(x=>x.porciones),parte(x=>x.base||0),parte(x=>(x.base||0)*escala),parte(()=>0)]){
  let x=inicio,c=costo(x);
  for(let v=0;v<400;v++){let px=null,pc=c-1e-9;const prueba=y=>{const q=costo(y);if(q<pc){pc=q;px=y;}};
   for(const i of libres)for(const d of [-1,-.5,.5,1]){const a=x[i]+d;if(a<0||a>techo(i))continue;const y=x.slice();y[i]=a;prueba(y);
    if(Math.abs(d)===.5)for(const j of libres)if(j>i)for(const h of [-1,-.5,.5,1]){const b=x[j]+h;if(b<0||b>techo(j))continue;const z=y.slice();z[j]=b;prueba(z);}}
   if(!px)break;x=px;c=pc;}
  if(c<menor){menor=c;mejor=x;}
 }
 const t=suma(mejor,g);return {porciones:Object.fromEntries(g.map((x,i)=>[x.id,r2(mejor[i])])),total:t,calza:calza(t,meta),peor:K.filter(k=>meta[k]>0).map(k=>({k,...estadoMeta(t[k],meta[k])})).sort((a,b)=>Math.abs(b.pct-100)-Math.abs(a.pct-100))[0]||null};
}
// Historial para deshacer: guarda cómo estaba la pauta antes de cada cambio.
export function historial(max=40){let l=[];return {guardar:x=>{l.push(x);if(l.length>max)l.shift();},sacar:()=>l.pop(),vaciar:()=>{l=[];},get largo(){return l.length;}};}
