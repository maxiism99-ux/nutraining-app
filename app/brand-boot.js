try{document.documentElement.dataset.theme=localStorage.getItem("nutraining-theme")==="dark"?"dark":"light";}catch{document.documentElement.dataset.theme="light";}document.getElementById("nt-light-theme").media=document.documentElement.dataset.theme==="dark"?"not all":"all";
// Oculta la interfaz hasta saber si entra el profesional o un alumno (boot.js lo retira).
document.documentElement.classList.add("nt-booting");setTimeout(()=>document.documentElement.classList.remove("nt-booting"),15000);
// Vidrio translúcido (liquid-glass.css): siempre activo.
try{localStorage.removeItem("nt-glass");}catch{}
document.documentElement.classList.add("nt-glass");
