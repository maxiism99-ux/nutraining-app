// Recurso visual de cada alimento: un dibujo de Lucide elegido por el nombre o, si el profesional
// subió una foto, esa foto. Sin emojis: los íconos siguen el trazo del resto de la app.
const sin=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const REGLAS=[
 [/platano|banana/,'banana'],[/naranja|mandarina|limon|pomelo|clementina/,'citrus'],[/uva|pasas/,'grape'],[/cereza|guinda|frutilla|frambuesa|arandano|mora|berr/,'cherry'],
 [/manzana|pera|durazno|damasco|ciruela|kiwi|melon|sandia|pina|mango|papaya|tuna|caqui|membrillo|fruta|higo|chirimoya|nispero|lucuma|maracuya|granada/,'apple'],
 [/huevo/,'egg'],[/atun|jurel|salmon|merluza|reineta|pescad|sardina|congrio|corvina|trucha|camaron|marisc|chorito|almeja|surimi/,'fish'],[/pollo|pavo|ave\b|trutro|pechuga/,'drumstick'],[/jamon|cecina|vienesa|salchich|longaniza|chorizo|tocino|pate/,'ham'],[/vacuno|carne|posta|lomo|cerdo|cordero|filete|hamburguesa|cazuela|asiento|molida/,'beef'],
 [/leche|yogur|quesillo|queso|kefir|bebida vegetal|leche de/,'milk'],
 [/poroto|lenteja|garbanzo|arveja|habas|soya|tofu|hummus|legumbre/,'bean'],
 [/aceite/,'droplet'],[/palta|aceituna|nuez|nueces|almendra|mani|semilla|chia|linaza|pistacho|avellana|castana|mantequilla de|mayonesa|crema|margarina|mantequilla/,'nut'],
 [/zanahoria|betarraga|zapallo/,'carrot'],[/lechuga|espinaca|acelga|repollo|apio|rucula|berro|kale|brocoli|coliflor|verdura|pepino|zapallito|tomate|pimenton|cebolla|champin|alcachofa|esparrago|porot.*verde|choclo tierno|vainita/,'leafy-green'],
 [/pan |pan$|marraqueta|hallulla|tostada|dobladita|amasado|pita|baguette|integral|molde|sopaipilla|croissant/,'croissant'],[/galleta|cracker|soda|chocolito/,'cookie'],[/queque|torta|kuchen|bizcocho|muffin|brownie/,'cake-slice'],[/helado/,'ice-cream-cone'],[/chocolate|dulce|caramelo|mermelada|manjar|miel|azucar|gomita/,'candy'],[/bebida|jugo|gaseosa|nectar/,'cup-soda'],[/cafe|te\b/,'coffee'],[/sopa|crema de|consome/,'soup'],[/pizza/,'pizza'],[/cabritas|palomitas/,'popcorn'],[/vino/,'wine'],[/cerveza/,'beer'],
 [/arroz|fideo|pasta|quinoa|quinua|avena|cereal|harina|mote|semola|cuscus|granola|choclo|papa|camote|chuno|maicena|tortilla|wrap|polenta|trigo/,'wheat'],
];
const PORGRUPO={cereal:'wheat',veg:'carrot',lc:'leafy-green',fruit:'apple',dairy:'milk',protein:'beef',legume:'bean',oil:'droplet',lipid:'nut',extra:'cookie'};
export const iconoGrupo=id=>PORGRUPO[id]||'utensils';
export function iconoAlimento(f){const n=' '+sin(f?.name)+' ';for(const [re,i] of REGLAS)if(re.test(n))return i;return iconoGrupo(f?.group);}
export function imagenAlimento(f){const u=String(f?.imageUrl||'');return /^data:image\/(jpeg|png|webp);base64,/.test(u)||/^https:\/\//.test(u)?u:'';}
