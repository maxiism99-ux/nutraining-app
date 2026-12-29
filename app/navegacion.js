// Atrás y adelante del navegador (y el gesto del celular) entre las pantallas de la app.
// Cada pantalla o paso nuevo entra al historial; al volver se abre de nuevo tocando su botón del menú.
// La dirección no cambia y nada de lo escrito se pierde: las pantallas siguen en la página.
const raiz=document.documentElement,cuerpo=document.body;
const lugar=()=>{const hub=raiz.dataset.ntHub||'',vista=cuerpo.dataset.view||'';return {hub,vista,pagina:!hub&&vista==='training'?cuerpo.dataset.brandPage||'':'',paso:!hub&&vista==='planner'?cuerpo.dataset.paso||'':''};};
const clave=l=>[l.hub,l.hub?'':l.vista,l.pagina,l.paso].join('|');
let actual=null,destino='',limite=0,espera=0;
function anotar(){
 espera=0;const l=lugar(),k=clave(l);if(!l.hub&&!l.vista)return;
 if(destino){if(k!==destino&&Date.now()<limite)return;destino='';actual=k;history.replaceState({...history.state,nt:l},'');return;}
 if(k===actual)return;
 history[actual===null?'replaceState':'pushState']({nt:l},'');actual=k;
}
const avisar=()=>{clearTimeout(espera);espera=setTimeout(anotar,80);};
const tocar=s=>{const b=[...document.querySelectorAll(s)].find(x=>!x.closest('dialog'));b?.click();return !!b;};
function abrir(l){
 if(l.hub)return tocar(`.office-rail [data-nt-hub="${l.hub}"]`);
 if(l.pagina)return tocar(`.office-rail [data-nt-page="${l.pagina}"]`);
 const ok=tocar(`.tab[data-tab="${l.vista}"]`);if(ok&&l.paso)document.querySelector(`#planner [data-flow="${l.paso}"]`)?.click();return ok;
}
export function iniciarNavegacion(){
 new MutationObserver(avisar).observe(raiz,{attributes:true,attributeFilter:['data-nt-hub']});
 new MutationObserver(avisar).observe(cuerpo,{attributes:true,attributeFilter:['data-view','data-brand-page','data-paso']});
 addEventListener('popstate',e=>{
  const l=e.state?.nt;if(!l)return;
  // Con una ventana abierta, Atrás la cierra (igual que Escape) y te quedas en la misma pantalla.
  const d=[...document.querySelectorAll('dialog[open]')].pop();
  if(d){history.pushState({nt:lugar()},'');if(d.dispatchEvent(new Event('cancel',{cancelable:true}))&&d.open)d.close();return;}
  destino=clave(l);limite=Date.now()+1500;if(!abrir(l))destino='';setTimeout(avisar,1600);
 });
 avisar();
}
