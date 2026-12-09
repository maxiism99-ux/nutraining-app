// «Instalar app»: en Android/Chrome usa el aviso del navegador; en iPhone (Safari) explica cómo
// agregarla a la pantalla de inicio. Si la app ya está instalada, no muestra nada.
let aviso=null;const oyentes=new Set();
export const instalada=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
export const esIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
export const puedeInstalar=()=>!instalada()&&(!!aviso||esIOS());
export const alCambiar=fn=>{oyentes.add(fn);return ()=>oyentes.delete(fn);};
const avisar=()=>oyentes.forEach(f=>{try{f();}catch{}});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();aviso=e;avisar();});
addEventListener('appinstalled',()=>{aviso=null;avisar();});
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{scope:'./'}).catch(()=>{}));
const OCULTO='nt-instalar-oculto';
export const ocultadoHace=()=>{try{return Date.now()-Number(localStorage.getItem(OCULTO)||0);}catch{return Infinity;}};
export const ocultar=()=>{try{localStorage.setItem(OCULTO,String(Date.now()));}catch{}avisar();};
export async function instalar(){
 if(aviso){aviso.prompt();const {outcome}=await aviso.userChoice.catch(()=>({}));aviso=null;avisar();return outcome==='accepted';}
 mostrarPasosIOS();return false;
}
function mostrarPasosIOS(){
 let d=document.getElementById('nt-instalar-ios');
 if(!d){d=document.createElement('dialog');d.id='nt-instalar-ios';d.className='nt-instalar-ios';d.setAttribute('aria-labelledby','nt-instalar-ios-t');
  d.innerHTML=`<h2 id="nt-instalar-ios-t">Instala NuTraining en tu iPhone</h2>
  <ol><li>Abre esta página en <b>Safari</b>.</li><li>Toca <b>Compartir</b> <span class="nt-ios-compartir" aria-hidden="true">⬆︎</span> en la barra de abajo.</li><li>Elige <b>«Agregar a inicio»</b> y luego <b>Agregar</b>.</li></ol>
  <p>Quedará el ícono de NuTraining en tu pantalla, y se abrirá como una app.</p>
  <button type="button" class="nt-instalar-ok">Entendido</button>`;
  d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.nt-instalar-ok'))d.close();});document.body.append(d);}
 d.showModal();
}
