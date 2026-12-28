// Official monochrome NT: three curves and a centered custom monogram.
export const OFFICIAL_MARK_URL="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%201000%201000%22%20color%3D%22%23172A3D%22%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22currentColor%22%20stroke-width%3D%225%22%3E%3Cellipse%20cx%3D%22462%22%20cy%3D%22494%22%20rx%3D%22430%22%20ry%3D%22285%22%20transform%3D%22rotate(40%20462%20494)%22%2F%3E%3Cellipse%20cx%3D%22482%22%20cy%3D%22474%22%20rx%3D%22360%22%20ry%3D%22285%22%20transform%3D%22rotate(75%20482%20474)%22%2F%3E%3Cellipse%20cx%3D%22582%22%20cy%3D%22529%22%20rx%3D%22395%22%20ry%3D%22280%22%20transform%3D%22rotate(50%20582%20529)%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22currentColor%22%3E%3Cpath%20d%3D%22M320%20370H360L520%20522V584L365%20444V600H320Z%22%2F%3E%3Cpath%20d%3D%22M445%20370H680L659%20406H577V630H565L530%20596V406H468Z%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

// El mismo sello en línea, para poder animarlo: las órbitas se dibujan al abrir y giran al pasar el mouse.
export const OFFICIAL_MARK_SVG='<svg class="nt-mark" viewBox="0 0 1000 1000" aria-hidden="true" focusable="false" color="#172A3D"><g class="nt-orbits" fill="none" stroke="currentColor" stroke-width="5"><g class="nt-orbit o1"><ellipse pathLength="1" cx="462" cy="494" rx="430" ry="285" transform="rotate(40 462 494)"/></g><g class="nt-orbit o2"><ellipse pathLength="1" cx="482" cy="474" rx="360" ry="285" transform="rotate(75 482 474)"/></g><g class="nt-orbit o3"><ellipse pathLength="1" cx="582" cy="529" rx="395" ry="280" transform="rotate(50 582 529)"/></g></g><g class="nt-monogram" fill="currentColor"><path d="M320 370H360L520 522V584L365 444V600H320Z"/><path d="M445 370H680L659 406H577V630H565L530 596V406H468Z"/></g></svg>';
export const markSvg=cls=>OFFICIAL_MARK_SVG.replace('class="nt-mark"',`class="nt-mark ${cls}"`);

// Cambio de sección con transición (View Transitions), si el navegador la tiene y la persona no pidió menos movimiento.
export function withTransition(fn){
 const quiet=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(quiet||!document.startViewTransition||document.visibilityState!=='visible')return fn();
 let out;const raiz=document.documentElement;raiz.classList.add('nt-vt');
 const t=document.startViewTransition(()=>{out=fn();});for(const x of [t.ready,t.updateCallbackDone])x?.catch(()=>{});t.finished.catch(()=>{}).finally(()=>raiz.classList.remove('nt-vt'));return out;
}

// Las cifras del panel corren hasta su valor al abrir la sección (solo números enteros; el texto final no cambia).
export function countUp(root){
 if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 root.querySelectorAll('.nt-stat-strip strong').forEach(el=>{
  const n=[...el.childNodes].find(x=>x.nodeType===3&&/\d/.test(x.nodeValue));if(!n)return;
  const m=n.nodeValue.match(/^(\s*)([\d.]+)(.*)$/);if(!m)return;
  const fin=Number(m[2].replace(/\./g,''));if(!Number.isFinite(fin)||fin<2)return;
  const txt=n.nodeValue,t0=performance.now(),dur=900;
  const paso=t=>{if(!n.isConnected)return;const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(2,-10*p);n.nodeValue=p<1?m[1]+Math.round(fin*e).toLocaleString('es-CL')+m[3]:txt;if(p<1)requestAnimationFrame(paso);};
  n.nodeValue=m[1]+'0'+m[3];requestAnimationFrame(paso);
 });
}
