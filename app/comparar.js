// Comparación de dos controles: tabla con flechas y gráfico de cambio porcentual. Solo resta medidas con el mismo método.
import {filasComparacion} from './anthropometry.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fecha=f=>new Date(f+'T12:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'numeric'}).replace(/\./g,'');
const cifra=(v,k)=>v.toLocaleString('es-CL',{maximumFractionDigits:['whtr','whr'].includes(k)?2:1});
const tono=r=>r.signo*r.favor>0?'es-favor':r.signo*r.favor<0?'es-contra':'';
export const cambioTexto=r=>r.dif===null?'Otro método':r.signo===0?'Igual':`${r.dif>0?'▲ +':'▼ −'}${cifra(Math.abs(r.dif),r.k)}${r.unidad==='%'?' pp':r.unidad&&r.unidad!=='nivel'?' '+r.unidad:''}`;
export function compararHTML(controles,desde,hasta){
 if(controles.length<2)return '<p class="cc-vacio">Con dos controles guardados podrás compararlos aquí.</p>';
 const de=id=>controles.find(c=>c.id===id),op=(k,n,v)=>`<label class="field">${n}<select data-cc="${k}">${controles.map(c=>`<option value="${esc(c.id)}" ${c.id===v?'selected':''}>${esc(fecha(c.date))}</option>`).join('')}</select></label>`,campos=`<div class="cc-campos">${op('desde','Desde',desde)}${op('hasta','Hasta',hasta)}<span data-cc-compartir></span></div>`;
 if(desde===hasta)return campos+'<p class="cc-vacio">Elige dos controles distintos.</p>';
 const [a,b]=[de(desde),de(hasta)].sort((x,y)=>x.date.localeCompare(y.date)),filas=filasComparacion(a,b);if(!filas.length)return campos+'<p class="cc-vacio">Esos controles no tienen medidas en común.</p>';
 const pct=r=>r.dif===null||!r.antes?null:r.dif/r.antes*100,barras=filas.filter(r=>r.signo&&pct(r)!==null),max=Math.max(1,...barras.map(r=>Math.abs(pct(r))));
 return campos+`<div class="cc-partes"><div class="table-scroll"><table class="cc-tabla"><thead><tr><th scope="col">Medida</th><th scope="col">${esc(fecha(a.date))}</th><th scope="col">${esc(fecha(b.date))}</th><th scope="col">Diferencia</th></tr></thead><tbody>${filas.map(r=>`<tr><th scope="row">${esc(r.nombre)}${r.unidad?` <small>${esc(r.unidad)}</small>`:''}</th><td>${cifra(r.antes,r.k)}</td><td>${cifra(r.ahora,r.k)}</td><td class="${tono(r)}">${cambioTexto(r)}</td></tr>`).join('')}</tbody></table></div>
 ${barras.length?`<figure class="cc-grafico"><figcaption>Cambio respecto del primer control, en %</figcaption><ul>${barras.map(r=>{const p=pct(r),w=Math.abs(p)/max*50;return `<li><span>${esc(r.nombre)}</span><span class="cc-pista" aria-hidden="true"><i class="${tono(r)}" style="${p<0?'right':'left'}:50%;width:${w.toFixed(1)}%"></i></span><b>${p>0?'+':'−'}${Math.abs(p).toLocaleString('es-CL',{maximumFractionDigits:1})} %</b></li>`;}).join('')}</ul></figure>`:''}</div>
 <p class="small">Verde: el cambio suele ser favorable. Terracota: suele no serlo. El peso, el IMC y los perímetros van sin color porque dependen del objetivo.${filas.some(r=>r.dif===null)?' «Otro método»: se midieron con ecuaciones o equipos distintos y no se pueden restar.':''}</p>`;
}
