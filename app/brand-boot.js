try{document.documentElement.dataset.theme=localStorage.getItem("nutraining-theme")==="dark"?"dark":"light";}catch{document.documentElement.dataset.theme="light";}document.getElementById("nt-light-theme").media=document.documentElement.dataset.theme==="dark"?"not all":"all";
// Oculta la interfaz hasta saber si entra el profesional o un alumno (boot.js lo retira).
document.documentElement.classList.add("nt-booting");setTimeout(()=>document.documentElement.classList.remove("nt-booting"),15000);
// Vidrio translúcido (liquid-glass.css). Para volver al aspecto plano: localStorage "nt-glass" = "off".
try{if(localStorage.getItem("nt-glass")!=="off")document.documentElement.classList.add("nt-glass");}catch{document.documentElement.classList.add("nt-glass");}
