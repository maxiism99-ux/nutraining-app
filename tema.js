// Página de inicio de nutraining.cl. Corre antes de pintar:
// 1) Los enlaces de los correos de Supabase (confirmar cuenta, recuperar contraseña) traen el token en la URL:
//    si alguno llega aquí en vez de a /app/, se reenvía a la app con el token intacto.
// 2) Aplica el modo claro u oscuro guardado (la misma preferencia que usa la app), o el del sistema.
(function(){
 var h=location.hash,q=location.search;
 if(/access_token=|refresh_token=|error_description=|type=(recovery|signup|invite|magiclink|email_change)/.test(h)||/[?&](code|token_hash|error_description)=/.test(q)){location.replace('app/'+q+h);return;}
 var t;try{t=localStorage.getItem('nutraining-theme');}catch(e){}
 if(t!=='dark'&&t!=='light')t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
 document.documentElement.dataset.theme=t;
 // La portada muestra un recorrido a la vez: profesional o alumno (/#alumno).
 document.documentElement.dataset.soy=/^#al(umno|-)/.test(h)?'alumno':'profesional';
})();
