// Recetario en porciones de intercambio: recetas de partida propias y utilidades de búsqueda.
import {groups} from './core.js';
import {tiemposReceta,norm} from './program-model.js';
import {aporteComida} from './prescripcion.js';
const R=(name,minutes,meals,portions,ingredients,steps)=>({name,minutes,meals,portions,ingredients,steps});
// Punto de partida: se agregan a la consulta solo si el profesional lo pide, y después se editan como cualquier otra.
export const recetasIniciales=[
R('Avena nocturna con manzana',10,['desayuno'],{cereal:1,dairy:1,fruit:1,lipid:.5},'40 g de avena\n1 taza de leche descremada\n1 manzana rallada\n12 g de nueces\nCanela a gusto','Mezcla la avena con la leche y la canela.\nDéjala tapada en el refrigerador toda la noche.\nAgrega la manzana y las nueces al servir.'),
R('Marraqueta con huevo y tomate',12,['desayuno'],{cereal:2,protein:2,oil:.25},'1 marraqueta\n2 huevos\nTomate en rodajas a gusto\n1 cucharadita de aceite','Prepara los huevos revueltos con el aceite.\nTuesta el pan y arma con el tomate.'),
R('Panqueques de avena y plátano',15,['desayuno','colacion'],{cereal:1,fruit:1,protein:1},'40 g de avena molida\n½ plátano\n1 huevo\nUn chorrito de agua','Muele todo hasta tener una mezcla pareja.\nCocina porciones pequeñas en un sartén antiadherente, 2 minutos por lado.'),
R('Yogur con fruta y avena',5,['colacion','desayuno'],{dairy:1,fruit:1,cereal:.5},'1 yogur diet\n1 taza de frutillas\n20 g de avena','Pica la fruta y mézclala con el yogur.\nAgrega la avena justo antes de comer.'),
R('Pan pita con pavo y quesillo',8,['colacion','desayuno'],{cereal:1,protein:1,dairy:.5},'1 pan pita\n1 lámina de jamón de pavo\n30 g de quesillo\nHojas de lechuga','Abre el pan, rellena y calienta un minuto por lado.'),
R('Batido para después de entrenar',5,['colacion'],{dairy:1,fruit:2,cereal:.5},'1 taza de leche descremada\n1 plátano\n20 g de avena\nHielo','Licúa todo por un minuto y toma recién preparado.'),
R('Arroz con pollo y verduras',35,['almuerzo'],{cereal:2,protein:3,veg:1,oil:.5},'200 g de arroz cocido\n150 g de pechuga de pollo\n1 taza de brócoli\n2 cucharaditas de aceite\nAjo y orégano','Dora el pollo con el aceite, el ajo y el orégano.\nAgrega el brócoli y saltea 4 minutos.\nSirve sobre el arroz.'),
R('Lentejas con arroz y ensalada',45,['almuerzo'],{legume:1,cereal:1,veg:1,oil:.25},'100 g de lentejas cocidas\n100 g de arroz cocido\n½ taza de zanahoria\n1 cucharadita de aceite\nCebolla y comino','Sofríe la cebolla y la zanahoria.\nSuma las lentejas con un poco de agua y cocina 10 minutos.\nMezcla con el arroz y acompaña con ensalada a gusto.'),
R('Papas con merluza al horno',40,['almuerzo','cena'],{cereal:2,protein:2,veg:1,oil:.5},'300 g de papas\n160 g de merluza\n1 tomate\n2 cucharaditas de aceite\nLimón y perejil','Hornea las papas en rodajas 20 minutos a 200 °C.\nPon encima el pescado y el tomate con limón, y hornea 15 minutos más.'),
R('Fideos con carne y salsa de tomate',30,['almuerzo','cena'],{cereal:2,protein:2,veg:1,oil:.25},'220 g de fideos cocidos\n100 g de carne molida baja en grasa\n1 taza de salsa de tomate casera\n1 cucharadita de aceite','Dora la carne con el aceite.\nAgrega la salsa y cocina 10 minutos.\nSirve sobre los fideos.'),
R('Fajita de atún y palta',10,['cena','almuerzo'],{cereal:1,protein:1.5,lipid:.5},'1 fajita integral grande\n60 g de atún al agua\n45 g de palta\nLechuga y limón','Mezcla el atún con la palta y el limón.\nRellena la fajita con la lechuga y enróllala.'),
R('Tortilla de verduras con pan',20,['cena'],{protein:2,veg:1,cereal:1,oil:.25},'2 huevos\n1 taza de zapallo italiano cocido\n½ marraqueta\n1 cucharadita de aceite','Mezcla los huevos batidos con el zapallo italiano.\nCocina a fuego bajo con el aceite, 4 minutos por lado.\nAcompaña con el pan.')
];
export const recetasDePartida=()=>recetasIniciales.map(r=>({id:'receta-'+crypto.randomUUID(),created:new Date().toISOString(),visible:true,...structuredClone(r)}));
export const aporteReceta=r=>aporteComida({porciones:r.portions});
export const nombreTiempo=id=>tiemposReceta.find(t=>t[0]===id)?.[1]||'';
export function filtrarRecetas(lista,{tiempo='',texto=''}={}){
 const q=norm(texto);
 return lista.filter(r=>(!tiempo||r.meals.includes(tiempo))&&(!q||norm(r.name+' '+r.ingredients).includes(q))).sort((a,b)=>a.name.localeCompare(b.name,'es'));
}
// A qué tiempo de comida corresponde una fila de la pauta, para proponer recetas que calcen.
export function tiempoDeComida(nombre=''){const n=norm(nombre);return /desayuno|once/.test(n)&&!/cena/.test(n)?'desayuno':/colacion|snack|entrenar/.test(n)?'colacion':/almuerzo/.test(n)?'almuerzo':/cena|once/.test(n)?'cena':'';}
export const porcionesReceta=r=>groups.filter(g=>!g.free&&r.portions[g.id]>0).map(g=>({id:g.id,n:r.portions[g.id]}));
