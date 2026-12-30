// Loaded only on request. Render the same PDF bytes used for download.
// Claude edition: same pdf.js version (5.6.205), loaded from cdnjs instead of the bundled vendor copy.
import {getDocument,GlobalWorkerOptions} from 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/5.6.205/pdf.mjs';
GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/5.6.205/pdf.worker.mjs';
export function mountPdfPreview(host,bytes){
 const loading=getDocument({data:new Uint8Array(bytes),useSystemFonts:true,isEvalSupported:false});
 let disposed=false,observer=null;const tasks=new Set();
 const ready=(async()=>{
  const pdf=await loading.promise;if(disposed)return;
  host.replaceChildren();host.className='nt-pdf-pages';host.setAttribute('tabindex','0');host.setAttribute('aria-label','Páginas del PDF del cliente');
  const pages=[];
  async function show(item){
   if(disposed||item.busy||item.drawn)return;item.busy=true;const turn=++item.turn;
   try{
    const page=await pdf.getPage(item.number);if(disposed||turn!==item.turn)return;
    const scale=1.5*Math.min(window.devicePixelRatio||1,2),viewport=page.getViewport({scale}),canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Página '+item.number+' del PDF');
    item.el.style.aspectRatio=viewport.width+'/'+viewport.height;item.el.replaceChildren(canvas);
    const task=page.render({canvasContext:canvas.getContext('2d'),canvas,viewport});tasks.add(task);item.task=task;
    try{await task.promise;}finally{tasks.delete(task);item.task=null;}
    if(disposed||turn!==item.turn)return;
    for(const a of await page.getAnnotations()){
     if(a.subtype!=='Link'||!a.url||!/^https?:\/\//i.test(a.url))continue;
     const [x1,y1,x2,y2]=viewport.convertToViewportRectangle(a.rect),link=document.createElement('a');link.href=a.url;link.target='_blank';link.rel='noopener';link.title='Abrir video o enlace del PDF';link.setAttribute('aria-label','Abrir video o enlace de la página '+item.number);
     Object.assign(link.style,{left:100*Math.min(x1,x2)/viewport.width+'%',top:100*Math.min(y1,y2)/viewport.height+'%',width:100*Math.abs(x2-x1)/viewport.width+'%',height:100*Math.abs(y2-y1)/viewport.height+'%'});item.el.append(link);
    }
    item.drawn=true;
   }catch(e){if(!disposed&&e.name!=='RenderingCancelledException'){item.el.textContent='No se pudo mostrar esta página. Puedes abrir el PDF en otra pestaña.';}}
   finally{item.busy=false;}
  }
  for(let n=1;n<=pdf.numPages;n++){const el=document.createElement('div');el.className='nt-pdf-page';el.textContent='Página '+n;host.append(el);pages.push({number:n,el,drawn:false,busy:false,turn:0,task:null});}
  await show(pages[0]);if(disposed)return;
  observer=new IntersectionObserver(entries=>{for(const entry of entries){const item=pages.find(p=>p.el===entry.target);if(entry.isIntersecting)show(item);else if(item.drawn&&!item.busy){item.turn++;item.el.replaceChildren();item.el.textContent='Página '+item.number;item.drawn=false;}}},{root:host,rootMargin:'350px 0px'});
  pages.forEach(item=>observer.observe(item.el));
 })();
 return {ready,destroy(){disposed=true;observer?.disconnect();tasks.forEach(task=>task.cancel());loading.destroy().catch(()=>{});host.replaceChildren();}};
}
