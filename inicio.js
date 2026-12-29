// Página de inicio: modo claro/oscuro (con fotos de la app en el mismo modo), sombra de la barra,
// y el borde de la barra al bajar.
(function(){
 var raiz=document.documentElement,boton=document.querySelector('[data-tema]'),barra=document.querySelector('.barra');
 var quieto=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

 // Cada foto tiene su versión clara (src/srcset) y oscura (data-oscuro/data-oscuro-srcset).
 var fotos=[].slice.call(document.querySelectorAll('img[data-oscuro]'));
 fotos.forEach(function(i){i.dataset.claro=i.getAttribute('src');i.dataset.claroSrcset=i.getAttribute('srcset')||'';});
 var fuentes=[].slice.call(document.querySelectorAll('source[data-oscuro-srcset]'));
 fuentes.forEach(function(f){f.dataset.claroSrcset=f.getAttribute('srcset');});
 function pintarFotos(){var o=raiz.dataset.theme==='dark';fuentes.forEach(function(f){f.setAttribute('srcset',o?f.dataset.oscuroSrcset:f.dataset.claroSrcset);});fotos.forEach(function(i){
  var src=o?i.dataset.oscuro:i.dataset.claro,set=o?i.dataset.oscuroSrcset:i.dataset.claroSrcset;
  if(i.getAttribute('src')===src)return;if(set)i.setAttribute('srcset',set);else i.removeAttribute('srcset');i.setAttribute('src',src);});}
 pintarFotos();

 function etiqueta(){if(boton)boton.setAttribute('aria-label',raiz.dataset.theme==='dark'?'Cambiar a modo claro':'Cambiar a modo oscuro');}
 etiqueta();
 if(boton)boton.addEventListener('click',function(){
  raiz.classList.add('cambiando-tema');raiz.dataset.theme=raiz.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('nutraining-theme',raiz.dataset.theme);}catch(e){}
  etiqueta();pintarFotos();setTimeout(function(){raiz.classList.remove('cambiando-tema');},450);});

 function sombra(){if(barra)barra.classList.toggle('con-sombra',window.scrollY>8);}
 sombra();window.addEventListener('scroll',sombra,{passive:true});

 // Movimiento: cada parte entra una vez, al aparecer. Sin JavaScript o con «reducir movimiento», todo está a la vista.
 var puedeVer='IntersectionObserver' in window;
 if(!quieto&&puedeVer){
  raiz.classList.add('mov');
  var vistos=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;e.target.classList.add('visto');vistos.unobserve(e.target);});},{rootMargin:'0px 0px -14% 0px',threshold:.2});
  [].forEach.call(document.querySelectorAll('[data-ve],.final'),function(el){vistos.observe(el);});
 }

 // Precios: cuánto cuesta por paciente según la forma de pago.
 var hoja=document.querySelector('.precios-hoja'),rango=document.getElementById('precios-pacientes');
 if(hoja&&rango){var cadaUno=document.getElementById('precios-cada'),cuantos=document.getElementById('precios-n'),calcular=function(){var n=Number(rango.value),m=hoja.querySelector('[name=forma-pago]:checked');cuantos.textContent=n;cadaUno.textContent='$'+Math.round(Number(m.dataset.mes)/n).toLocaleString('es-CL',{useGrouping:'always'});rango.style.setProperty('--p',(n-1)/99*100+'%');cadaUno.closest('p').previousElementSibling.previousElementSibling.lastChild.textContent=n===1?' paciente':' pacientes';};
  hoja.querySelector('.precios-calcula').hidden=false;hoja.addEventListener('input',calcular);hoja.addEventListener('change',calcular);calcular();}

 // Al abrir un área del plan, queda a la vista aunque las demás se compacten.
 [].forEach.call(document.querySelectorAll('.plan-pieza'),function(d){d.addEventListener('toggle',function(){if(!d.open)return;var r=d.getBoundingClientRect();if(r.top<90||r.top>window.innerHeight*.6)window.scrollBy({top:r.top-110,behavior:quieto?'auto':'smooth'});});});

 // Soy profesional / Soy alumno: dos recorridos completos. La dirección (#alumno) lo recuerda y se puede compartir.
 var soy=[].slice.call(document.querySelectorAll('.selector-op[data-soy]'));
 function marcarSoy(){soy.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.soy===raiz.dataset.soy);});}
 function elegirSoy(q,luego){
  if(raiz.dataset.soy===q){if(luego)luego();return;}
  var cambiar=function(){raiz.dataset.soy=q;marcarSoy();if(luego)luego();};
  if(document.startViewTransition&&!quieto)document.startViewTransition(cambiar);else cambiar();}
 function arriba(){window.scrollTo({top:0,behavior:'instant'});}
 marcarSoy();
 soy.forEach(function(b){b.addEventListener('click',function(){var q=b.dataset.soy;history.replaceState(null,'',q==='alumno'?'#alumno':location.pathname);elegirSoy(q);});});
 // Un enlace a una parte del otro recorrido lo muestra primero.
 function irA(hash){var id=decodeURIComponent(hash.slice(1)),el=id&&document.getElementById(id),v=el&&el.closest('.vista');if(!v)return;
  var vista=id==='alumno'||id==='profesional';elegirSoy(v.dataset.para,function(){if(vista)arriba();else el.scrollIntoView();});}
 document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;var el=document.getElementById(a.getAttribute('href').slice(1)),v=el&&el.closest('.vista');
  if(v&&(v.dataset.para!==raiz.dataset.soy||el===v)){e.preventDefault();history.pushState(null,'',a.getAttribute('href'));irA(a.getAttribute('href'));}});
 window.addEventListener('popstate',function(){if(location.hash)irA(location.hash);else elegirSoy('profesional');});
 if(location.hash==='#alumno')arriba();
})();
