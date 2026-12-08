// Página de inicio: modo claro/oscuro (con fotos de la app en el mismo modo), sombra de la barra,
// y animaciones suaves al bajar. Quien pidió menos movimiento en su sistema ve todo quieto.
(function(){
 var raiz=document.documentElement,boton=document.querySelector('[data-tema]'),barra=document.querySelector('.barra');
 var quieto=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

 // Cada foto tiene su versión clara (src/srcset) y oscura (data-oscuro/data-oscuro-srcset).
 var fotos=[].slice.call(document.querySelectorAll('img[data-oscuro]'));
 fotos.forEach(function(i){i.dataset.claro=i.getAttribute('src');i.dataset.claroSrcset=i.getAttribute('srcset')||'';});
 function pintarFotos(){var o=raiz.dataset.theme==='dark';fotos.forEach(function(i){
  var src=o?i.dataset.oscuro:i.dataset.claro,set=o?i.dataset.oscuroSrcset:i.dataset.claroSrcset;
  if(i.getAttribute('src')===src)return;i.setAttribute('srcset',set);i.setAttribute('src',src);});}
 pintarFotos();

 function etiqueta(){if(boton)boton.setAttribute('aria-label',raiz.dataset.theme==='dark'?'Cambiar a modo claro':'Cambiar a modo oscuro');}
 etiqueta();
 if(boton)boton.addEventListener('click',function(){
  raiz.classList.add('cambiando-tema');raiz.dataset.theme=raiz.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('nutraining-theme',raiz.dataset.theme);}catch(e){}
  etiqueta();pintarFotos();setTimeout(function(){raiz.classList.remove('cambiando-tema');},450);});

 function sombra(){if(barra)barra.classList.toggle('con-sombra',window.scrollY>8);}
 sombra();window.addEventListener('scroll',sombra,{passive:true});

 // Acceso alumnos: lleva el correo a la app sin ponerlo en la dirección (sessionStorage del mismo sitio).
 var form=document.querySelector('[data-alumnos-form]');
 function guardarCorreo(){var c=form.querySelector('input[type=email]');try{sessionStorage.setItem('nt-correo-alumno',c.value.trim());}catch(e){}}
 if(form){
  form.addEventListener('submit',function(e){e.preventDefault();var c=form.querySelector('input[type=email]'),err=form.querySelector('.alumnos-error');
   if(!c.checkValidity()||!c.value.trim()){if(!err){err=document.createElement('p');err.className='alumnos-error';err.setAttribute('role','alert');c.insertAdjacentElement('afterend',err);}err.textContent='Escribe el correo que le diste a tu profesional.';c.setAttribute('aria-invalid','true');c.focus();return;}
   guardarCorreo();location.href='app/?alumno';});
  var crear=form.querySelector('[data-alumnos-crear]');if(crear)crear.addEventListener('click',guardarCorreo);
 }

 if(quieto||!('IntersectionObserver' in window))return;

 // Aparición al bajar: títulos, textos, fotos y tarjetas entran con un leve desplazamiento, en cascada.
 var grupos=['.problema-dentro > *','.pasos-lista > li','.funcion .contenedor > *','.biblioteca .contenedor > *','.pacientes .contenedor > *','.confianza .contenedor > *','.alumnos-dentro > *','.preguntas .contenedor > *','.final .contenedor > *','section > .contenedor > header > *','section h2','.cifras > li'];
 var vistos=[];
 grupos.forEach(function(sel){[].forEach.call(document.querySelectorAll(sel),function(el){
  if(el.closest('.portada-dentro')||vistos.indexOf(el)>=0||vistos.some(function(v){return v.contains(el);}))return;vistos.push(el);});});
 vistos.forEach(function(el){var h=[].filter.call(el.parentNode.children,function(x){return vistos.indexOf(x)>=0;});el.style.setProperty('--retraso',Math.min(h.indexOf(el),5)*80+'ms');el.classList.add('revelar');});
 raiz.classList.add('con-animaciones');
 var ver=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('visto');ver.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px',threshold:.08});
 vistos.forEach(function(el){ver.observe(el);});

 // Cifras de la portada: cuentan desde cero la primera vez que se ven.
 var cifras=[].slice.call(document.querySelectorAll('.cifras strong'));
 var contar=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;contar.unobserve(e.target);
  var el=e.target,txt=el.textContent,m=txt.match(/^([\d.]+)(.*)$/);if(!m)return;var fin=Number(m[1].replace(/\./g,'')),t0=null,dur=1100;
  if(fin<2)return;
  function paso(t){if(t0===null)t0=t;var k=Math.min((t-t0)/dur,1),v=Math.round(fin*(1-Math.pow(1-k,3)));el.textContent=v.toLocaleString('es-CL')+m[2];if(k<1)requestAnimationFrame(paso);else el.textContent=txt;}
  requestAnimationFrame(paso);});},{threshold:.6});
 cifras.forEach(function(c){c.setAttribute('aria-label',c.textContent);contar.observe(c);});
})();
