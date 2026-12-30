// Listas largas por tramos: se dibujan las primeras filas y el resto aparece al acercarse al final.
// Así una consulta con cientos de alumnos abre igual de rápido que una con diez.
const estados=new WeakMap();
const vigia='IntersectionObserver' in window?new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)estados.get(e.target)?.();},{rootMargin:'900px 0px'}):null;
// caja: el <ul> o <tbody>. fila: devuelve el HTML de una fila. clave: si no cambió desde la última vez, se conserva cuánto se había mostrado.
export function porTramos(caja,filas,fila,{lote=40,clave='',columnas=0}={}){
 let n=Math.min(filas.length,Math.max(lote,tope.get(clave)||0));
 caja.innerHTML=filas.slice(0,n).map(fila).join('');
 if(n>=filas.length)return;
 const fin=document.createElement(columnas?'tr':'li');fin.className='nt-tramo';const boton=()=>`<button type="button" class="nt-button text" data-tramo>Ver más (${filas.length-n})</button>`;
 fin.innerHTML=columnas?`<td colspan="${columnas}">${boton()}</td>`:boton();caja.append(fin);
 const mas=()=>{if(!fin.isConnected)return vigia?.unobserve(fin);const foco=fin.contains(document.activeElement),t=document.createElement('template');t.innerHTML=filas.slice(n,n+lote).map(fila).join('');const primera=t.content.firstElementChild;n=Math.min(filas.length,n+lote);guardar(clave,n);fin.before(t.content);
  if(foco)primera?.querySelector('button,a,input')?.focus();if(n>=filas.length){vigia?.unobserve(fin);fin.remove();return;}fin.querySelector('button').textContent=`Ver más (${filas.length-n})`;vigia?.unobserve(fin);vigia?.observe(fin);};
 estados.set(fin,mas);fin.querySelector('button').addEventListener('click',e=>{e.stopPropagation();mas();});vigia?.observe(fin);
}
// Cuántas filas se alcanzaron a mostrar en cada lista, para no saltar al repintarla.
const tope=new Map(),guardar=(k,n)=>{if(tope.size>60)tope.clear();tope.set(k,n);};
export const soltarTramos=clave=>tope.delete(clave);
// Escribir en un buscador: se filtra al hacer una pausa corta, no con cada letra.
export function conPausa(fn,ms=120){let t;return (...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms);};}
