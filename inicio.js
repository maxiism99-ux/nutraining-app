// Página de inicio: modo claro/oscuro (con fotos de la app en el mismo modo), sombra de la barra,
// y el borde de la barra al bajar.
(function(){
 var raiz=document.documentElement,boton=document.querySelector('[data-tema]'),barra=document.querySelector('.barra');
 var quieto=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

 // Cada foto tiene su versión clara (src/srcset) y oscura (data-oscuro/data-oscuro-srcset).
 var fotos=[].slice.call(document.querySelectorAll('img[data-oscuro]'));
 fotos.forEach(function(i){i.dataset.claro=i.getAttribute('src');i.dataset.claroSrcset=i.getAttribute('srcset')||'';});
 function pintarFotos(){var o=raiz.dataset.theme==='dark';fotos.forEach(function(i){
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
  var vistos=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting&&e.boundingClientRect.top>0)return;e.target.classList.add('visto');vistos.unobserve(e.target);});},{rootMargin:'0px 0px -14% 0px',threshold:0});
  [].forEach.call(document.querySelectorAll('[data-ve],.final'),function(el){vistos.observe(el);});
 }

 // Slides: avanzan solas mientras se ven; esperan con el cursor o el teclado encima y se detienen cuando la persona elige.
 var CADA=6000;
 [].forEach.call(document.querySelectorAll('[data-slides]'),function(s){
  var pista=s.querySelector('.slides-pista'),hojas=[].slice.call(pista.children),puntos=[].slice.call(s.querySelectorAll('[data-ir-a]')),pausa=s.querySelector('[data-pausa]');
  var n=0,reloj=0,seVe=false,encima=false;
  s.classList.add('listo');s.querySelector('.slides-pie').hidden=false;s.style.setProperty('--cada',CADA+'ms');pista.tabIndex=0;pista.setAttribute('aria-label',s.getAttribute('aria-label'));
  function marcar(i){n=i;hojas.forEach(function(h,k){h.classList.toggle('activa',k===i);});puntos.forEach(function(b,k){if(k===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});}
  function ir(i){i=(i+hojas.length)%hojas.length;var salto=Math.abs(i-n)>1;pista.scrollTo({left:i*pista.clientWidth,behavior:quieto||salto?'instant':'smooth'});marcar(i);andar();}
  function andar(){clearTimeout(reloj);var va=s.classList.contains('sola')&&seVe&&!encima&&!document.hidden;s.classList.remove('corre');if(!va)return;void s.offsetWidth;s.classList.add('corre');reloj=setTimeout(function(){ir(n+1);},CADA);}
  function sola(si){s.classList.toggle('sola',si);pausa.setAttribute('aria-label',si?'Pausar':'Reproducir');andar();}
  marcar(0);sola(!quieto&&puedeVer);
  var quietud=0;pista.addEventListener('scroll',function(){clearTimeout(quietud);quietud=setTimeout(function(){var i=Math.round(pista.scrollLeft/(pista.clientWidth||1));if(i!==n&&hojas[i]){marcar(i);andar();}},90);},{passive:true});
  pista.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse')sola(false);});
  pista.addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();sola(false);ir(n+d);}});
  s.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'){encima=true;andar();}});s.addEventListener('pointerleave',function(){encima=false;andar();});
  s.addEventListener('focusin',function(e){if(e.target.matches(':focus-visible')){encima=true;andar();}});s.addEventListener('focusout',function(){encima=false;andar();});
  s.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b===pausa){var si=!s.classList.contains('sola');if(si)encima=false;sola(si);return;}sola(false);ir(b.dataset.paso?n+Number(b.dataset.paso):Number(b.dataset.irA));});
  if(puedeVer)new IntersectionObserver(function(es){seVe=es[es.length-1].isIntersecting;if(seVe&&pista.scrollLeft!==n*pista.clientWidth)pista.scrollTo({left:n*pista.clientWidth,behavior:'instant'});andar();},{threshold:.5}).observe(s);
  document.addEventListener('visibilitychange',andar);window.addEventListener('resize',function(){pista.scrollTo({left:n*pista.clientWidth,behavior:'instant'});});
 });

 // Funciones: un enlace a un área (#nutricion) la deja elegida.
 function elegirArea(id){var r=document.querySelector('.areas [value="'+id+'"]');if(r)r.checked=true;}
 elegirArea(location.hash.slice(1));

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
 function irA(hash){var id=decodeURIComponent(hash.slice(1)),el=id&&document.getElementById(id),v=el&&el.closest('.vista');if(!v)return;elegirArea(id);
  var vista=id==='alumno'||id==='profesional';elegirSoy(v.dataset.para,function(){if(vista)arriba();else el.scrollIntoView();});}
 document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;var el=document.getElementById(a.getAttribute('href').slice(1)),v=el&&el.closest('.vista');
  if(v&&(v.dataset.para!==raiz.dataset.soy||el===v)){e.preventDefault();history.pushState(null,'',a.getAttribute('href'));irA(a.getAttribute('href'));}});
 window.addEventListener('popstate',function(){if(location.hash)irA(location.hash);else elegirSoy('profesional');});
 if(location.hash==='#alumno')arriba();
})();
