const $=id=>document.getElementById(id),sky=$('sky'),ctx=sky.getContext('2d'),viewer=$('viewer');
const fmt=(n,d=6)=>n.toLocaleString('ru-RU',{maximumFractionDigits:d}), val=m=>fmt(m.value,8)+' '+m.unit;
const start=[-1.9,.9,2.48,-.48,2.9,-.62,1.3,-2.5],radii=[5.8,8.8,10,7.2,24,17.5,13,13];
let selected=null,comparison=false,playing=true,days=0,angle=0,tilt=.47,zoom=1,detailZoom=1,longitude=0,latitude=.12;
let width=1,height=1,hits=[],camera={x:0,y:0,z:1},last=0,drag=null,still=0;
const catalog=$('catalog');
for(const [i,b] of bodies.slice(0,8).entries()){
 const card=document.createElement('button');card.className='card';card.innerHTML='<span class="tag">'+String(i+1).padStart(2,'0')+'</span><canvas width="192" height="132"></canvas>'+b.name;card.onclick=()=>visit(i);catalog.append(card)
}
function refreshCards(){[...catalog.children].forEach((el,i)=>{const c=el.querySelector('canvas'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);globe(g,bodies[i].id,96,66,i===5?37:46,96)})}
function orbitExtent(){return Math.min(width*.45,height*.425/Math.hypot(tilt*.982,.189))}
function position(i){
 const a=bodies[i].axis.value,rad=(.22+.78*Math.log(a/.38709927)/Math.log(30.06992276/.38709927))*orbitExtent();
 const t=start[i]+angle+days*turns/(365.25*bodies[i].period.value);
 return orbitPoint(rad,t)
}
function orbitPoint(rad,t){const x=rad*Math.cos(t),y=rad*Math.sin(t)*tilt;return {x:x*.982+y*.189,y:-x*.189+y*.982}}
function world(p){return {x:width*.50+(p.x-camera.x)*camera.z,y:height*.51+(p.y-camera.y)*camera.z}}
const rad=Math.PI/180;
const valles={lat:-13.74,lon:-59.20,north:-2.96,south:-19.09,west:-92.70,east:-28.90,source:'https://planetarynames.wr.usgs.gov/Feature/6288'};
let marsFlight=null,earthSun=0;
function visit(i){
 leaveSaturnLab();
 selected=i;comparison=false;detailZoom=1;longitude=i===3?-1.12:i===2?.24:0;latitude=.12;
 marsFlight=null;
 if(i===2){
  // Orbit longitude plus pi points from Earth toward the Sun. The model
  // uses an equatorial orbit and a conventional prime-meridian orientation.
  earthSun=start[2]+days*turns/(365.25*bodies[2].period.value)+Math.PI-1.85;
  longitude=earthSun+.99;latitude=-.12;
 }
 if(i===3){longitude=-.31;latitude=.12}
 loadBody(bodies[i].id);showUI()
}
function overview(){leaveSaturnLab();selected=null;comparison=false;zoom=1;showUI()}
function compare(){leaveSaturnLab();selected=null;comparison=true;zoom=1;showUI()}
function showUI(){
 $('comparisonTools').hidden=!comparison;updatePair();const b=bodies[selected];viewer.classList.toggle('detail',!!b);$('info').hidden=!b;
 $('mode').textContent=b?'КРУПНЫЙ ПЛАН':comparison?'СРАВНЕНИЕ ДИАМЕТРОВ':'ОРБИТАЛЬНАЯ КАРТА';
 $('scale').textContent=b?'Перетащите глобус для вращения':comparison?'Единый линейный масштаб для всех тел':'Расстояния сжаты · Тела увеличены';
 $('home').classList.toggle('active',!comparison&&!b);$('home').textContent=b||comparison?'←  К общему плану':'◎  Общий план';
 $('compare').classList.toggle('active',comparison);$('controls').hidden=$('status').hidden=!!b||comparison;
 [...catalog.children].forEach((c,i)=>c.classList.toggle('selected',i===selected));
 if(b){$('info').innerHTML='<small>'+(selected>7?'СПУТНИК САТУРНА':'ПЛАНЕТА '+String(selected+1).padStart(2,'0')+' / 08')+'</small><h2>'+b.name+'</h2><dl>'+[['Средний радиус',b.radius],['Большая полуось орбиты',b.axis],['Период обращения',b.period]].map(([k,v])=>'<dt>'+k+'</dt><dd>'+val(v)+'</dd>').join('')+'</dl><p>'+b.detail+'</p>'+(selected===3?'<button onclick="goToValles()">К долинам Маринер ↗</button><div class="marsCaption">Рамка области · центр 13,74° ю. ш., 300,80° в. д.<br>Координаты: <a target="_blank" rel="noopener" href="'+valles.source+'">МАС / USGS</a>. <a target="_blank" rel="noopener" href="https://www.solarsystemscope.com/textures/">Карта Solar System Scope</a> передаёт только цвет поверхности.</div>':selected===5?'<button onclick="focusCassini()">К щели Кассини ↗</button><button onclick="visit(8)">К дымке Титана ↗</button><button onclick="visit(9)">К ледяной поверхности Энцелада ↗</button>':selected>7?'<button onclick="visit(5)">← К Сатурну</button>':'')}
 syncSaturnUI();
}
$('home').onclick=overview;$('compare').onclick=compare;
function changeZoom(f){if(selected!==null)detailZoom=Math.max(.55,Math.min(1.55,detailZoom*f));else zoom=Math.max(.6,Math.min(3,zoom*f))}
$('plus').onclick=()=>changeZoom(1.18);$('minus').onclick=()=>changeZoom(1/1.18);
$('pause').onclick=()=>{playing=!playing;$('pause').textContent=playing?'Ⅱ':'▶';$('pause').ariaLabel=playing?'Приостановить движение':'Продолжить движение';$('status').lastElementChild.textContent=playing?'Движение орбит':'Орбиты на паузе'};
const stars=Array.from({length:390},(_,i)=>{const hash=n=>{const v=Math.sin(n*127.1+54.6)*43758.54;return v-Math.floor(v)};return [hash(i+3),hash(i+701),hash(i+1100)]});
function label(txt,x,y){ctx.font='12px "Segoe UI", sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#091018';ctx.strokeText(txt,x,y);ctx.fillStyle='#d1dae4';ctx.fillText(txt,x,y)}
const comparisonBodies=[...bodies,sunBody];
for(const [id,index] of [['leftBody',2],['rightBody',4]]){
 const select=$(id);
 comparisonBodies.forEach((b,i)=>select.add(new Option(b.name,i)));
 select.value=index;
 select.onchange=()=>{
  const other=$(id==='leftBody'?'rightBody':'leftBody');
  if(other.value===select.value)other.value=select.dataset.previous;
  updatePair()
 }
}
$('layout').onchange=()=>{zoom=1;updatePair()};
function updatePair(){
 const pair=$('layout').value==='pair';
 $('withSun').hidden=!comparison||pair;
 $('pairChoices').hidden=$('ratio').hidden=!pair;
 $('zooms').hidden=comparison&&pair;
 const a=comparisonBodies[+$('leftBody').value],b=comparisonBodies[+$('rightBody').value];
 $('leftBody').dataset.previous=$('leftBody').value;
 $('rightBody').dataset.previous=$('rightBody').value;
 $('ratio').textContent='Диаметры · '+b.name+' / '+a.name+' ≈ '+fmt(b.radius.value/a.radius.value,b.radius.value/a.radius.value<.01?5:2);
}
function drawPair(){
 const pair=[$('leftBody'),$('rightBody')].map(s=>comparisonBodies[+s.value]);
 const max=Math.max(...pair.map(b=>b.radius.value));
 const top=135,bottom=height-48,rMax=Math.min(width*.19,(bottom-top)*.44);
 const y=(top+bottom)/2;
 ctx.save();ctx.setLineDash([4,5]);ctx.strokeStyle='#506572';ctx.beginPath();ctx.moveTo(width*.055,y);ctx.lineTo(width*.945,y);ctx.stroke();ctx.restore();
 pair.forEach((b,i)=>{
  const x=width*(i?.72:.28),r=rMax*b.radius.value/max;
  ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,turns);ctx.clip();globe(ctx,b.id,x,y,r,240);ctx.restore();
  label(b.name,x,bottom+7);label('Ø '+fmt(2*b.radius.value,4)+' км',x,bottom+24)
 })
}
function goToValles(){
 const d=valles.lon*rad-longitude;
 marsFlight={lon:longitude+Math.atan2(Math.sin(d),Math.cos(d)),lat:valles.lat*rad};
}
function markValles(x,y,r){
 const project=(lon,lat)=>{
  const d=lon*rad-longitude,p=lat*rad,f=Math.cos(p)*Math.cos(d);
  return [x+r*Math.cos(p)*Math.sin(d),y-r*(Math.sin(p)*Math.cos(latitude)-f*Math.sin(latitude)),Math.sin(p)*Math.sin(latitude)+f*Math.cos(latitude)]
 };
 const {north,south,east,west}=valles;
 const corners=[[west,north],[east,north],[east,south],[west,south],[west,north]];
 ctx.save();ctx.strokeStyle='#a0f3dc';ctx.lineWidth=1.5;ctx.setLineDash([4,3]);ctx.beginPath();
 let visible=false;
 for(let j=0;j<4;j++)for(let k=0;k<=24;k++){
  const t=k/24,a=corners[j],b=corners[j+1],p=project(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
  if(p[2]>0){if(visible)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1])}
  visible=p[2]>0
 }
 ctx.stroke();ctx.restore();
}
function drawComparison(){
 if($('layout').value==='pair'){drawPair();return}
 const include=$('includeSun').checked,items=include?[...bodies,sunBody]:bodies;
 const narrow=width<650,cols=narrow?2:5,rowsCount=Math.ceil(items.length/cols),cw=width/cols,ch=(height-105)/rowsCount;
 const k=Math.min(cw*.39,ch*.33)/(include?sunBody.radius.value:69911)*zoom;
 items.forEach((b,i)=>{const x=cw*(i%cols+.5),y=70+ch*(Math.floor(i/cols)+.40),r=b.radius.value*k;
 // Use bare disks here so the silhouette measures the planetary radius.
 if(b.id==='saturn'){ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,turns);ctx.clip();globe(ctx,b.id,x,y,r,128);ctx.restore()}else globe(ctx,b.id,x,y,r,128);
 label(b.name+' · '+'Ø '+fmt(2*b.radius.value,4)+' км',x,y+ch*.42);if(i<bodies.length)hits.push({i,x,y,r:Math.max(13,r)})})
}
function draw(time){
 const dt=Math.min(.06,(time-last)/1000);last=time;
 if(selected===3&&marsFlight){
 const f=1-Math.exp(-dt*5);
 longitude+=(marsFlight.lon-longitude)*f;latitude+=(marsFlight.lat-latitude)*f;
 detailZoom+=(1.38-detailZoom)*f;
 if(Math.abs(marsFlight.lon-longitude)+Math.abs(marsFlight.lat-latitude)+Math.abs(1.38-detailZoom)<.002){longitude=marsFlight.lon;latitude=marsFlight.lat;detailZoom=1.38;marsFlight=null}
 }
 if(playing&&selected===null&&!comparison)days+=dt*Number($('rate').value);
 const w=sky.clientWidth,h=sky.clientHeight,dpr=Math.min(devicePixelRatio,2);
 if(w!==width||h!==height||sky.width!==Math.round(w*dpr)){width=w;height=h;sky.width=Math.round(w*dpr);sky.height=Math.round(h*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);hits=[];
 for(const [x,y,a] of stars){ctx.fillStyle='rgba(191,213,232,'+(.15+a*.58)+')';ctx.fillRect(x*w,y*h,a>.975?1.8:.85,a>.975?1.8:.85)}
 if(saturnLab){drawSaturnLab(time);requestAnimationFrame(draw);return}
 if(comparison){drawComparison();requestAnimationFrame(draw);return}
 const pts=bodies.slice(0,8).map((_,i)=>position(i)),small=w<580,b=bodies[selected];
 const unit=Math.min(1.35,Math.max(.65,w/1090)),base=i=>(radii[i]||6)*unit;
 let aim={x:0,y:0,z:zoom},targetRadius=0;
 if(b){const p=pts[selected<8?selected:5];const off=selected===8?{x:base(5)*4,y:-base(5)*1.3}:selected===9?{x:-base(5)*3,y:base(5)}:{x:0,y:0};
 targetRadius=Math.min(small?w*.28:(w-275)*.25,h*(small?.18:.33))*(cassiniFocus?1.75:selected===5?.65:1)*detailZoom;
 if(cassiniFocus){off.x=-1.985*Math.cos(.2)*base(5);off.y=-1.985*Math.sin(.2)*base(5)}
 aim.z=targetRadius/base(selected);aim.x=p.x+off.x+(small?0:133)/aim.z;aim.y=p.y+off.y+(small?h*.245:0)/aim.z}
 const ease=1-Math.exp(-dt*5.6);for(const k of ['x','y','z'])camera[k]+=(aim[k]-camera[k])*ease;
 const sun=world({x:0,y:0}),fade=Math.max(0,Math.min(1,(4-camera.z)/2));
 if(fade){ctx.save();ctx.globalAlpha=fade;for(let i=0;i<8;i++){
 const a=bodies[i].axis.value;const rr=(.22+.78*Math.log(a/.38709927)/Math.log(30.06992276/.38709927))*orbitExtent()*camera.z;
 ctx.beginPath();ctx.ellipse(sun.x,sun.y,rr,rr*tilt,-.19,0,turns);ctx.strokeStyle=i<4?'#34424c':'#354452';ctx.lineWidth=.85;ctx.stroke()}
 const sr=23*unit*camera.z,g=ctx.createRadialGradient(sun.x,sun.y,sr*.5,sun.x,sun.y,sr*3.7);g.addColorStop(0,'#ffb44aa8');g.addColorStop(.38,'#ff93133c');g.addColorStop(1,'#ff7c1200');ctx.fillStyle=g;ctx.fillRect(sun.x-sr*4,sun.y-sr*4,sr*8,sr*8);globe(ctx,'sun',sun.x,sun.y,sr,100);label('Солнце',sun.x,sun.y+sr+15);ctx.restore()}
 const indices=b&&selected>=8?[...pts.keys(),selected]:[...pts.keys()];
 for(const i of indices){if(b&&i!==selected&&!fade)continue;
 let p=pts[i]||{x:pts[5].x+(i===8?4:-3)*base(5),y:pts[5].y+(i===8?-1.3:1)*base(5)};
 const at=world(p),r=base(i)*camera.z;ctx.globalAlpha=i===selected?1:fade;
 globe(ctx,bodies[i].id,at.x,at.y,r,i===selected&&r>32?(drag||marsFlight?240:Math.min(620,Math.round(targetRadius*2))):96,i===selected?longitude:0,i===selected?latitude:.1,i===2&&selected===2?earthSun:null);
 if(i===5&&cassiniFocus)label("Щель Кассини",at.x-1.985*Math.cos(.2)*r,at.y-1.985*Math.sin(.2)*r-12);
 if(i===3&&selected===3&&r>30)markValles(at.x,at.y,r);
 if(!b){label(bodies[i].name,at.x,at.y+r+15);hits.push({i,x:at.x,y:at.y,r:Math.max(16,r+12)})}ctx.globalAlpha=1}
 requestAnimationFrame(draw)
}
sky.onpointerdown=e=>{if(saturnLab)return;marsFlight=null;drag={x:e.clientX,y:e.clientY,total:0};sky.setPointerCapture(e.pointerId)};
sky.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.total+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;
 if(selected!==null){longitude-=dx*.009;latitude=Math.max(-1.4,Math.min(1.4,latitude+dy*.008))}else if(!comparison){angle+=dx*.006;tilt=Math.max(.16,Math.min(.92,tilt+dy*.003))}};
sky.onpointerup=e=>{if(drag&&drag.total<5){const rect=sky.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;const hit=hits.filter(p=>Math.hypot(p.x-x,p.y-y)<p.r+5).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(hit)visit(hit.i)}drag=null};
sky.onpointercancel=()=>drag=null;sky.onwheel=e=>{e.preventDefault();if(saturnLab)return;changeZoom(Math.exp(-Math.sign(e.deltaY)*.10))};
$('sources').onclick=()=>{$('refs').innerHTML='<p><a href="'+phys+'">NASA / JPL · Радиусы и сидерические периоды планет</a></p><p><a href="'+orbit+'">NASA / JPL · Большие полуоси орбит</a></p><p>Круговые орбиты и начальные положения условны. Для Земли взята полуось орбиты барицентра Земля — Луна на эпоху J2000. Скорость движения пропорциональна обратному периоду.</p><p><a href="'+satPhys+'">JPL · Радиусы спутников</a>　<a href="'+satOrbit+'">JPL · Орбиты спутников Сатурна</a></p><p><a href="https://science.nasa.gov/universe/glossary/">NASA · Номинальный солнечный радиус</a></p><h3>Карты поверхностей</h3><p><a href="https://www.solarsystemscope.com/textures/">Solar System Scope / INOVE</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Карты планет, Солнца, облаков и колец основаны на материалах NASA. Для обзора созданы уменьшенные копии. Цвета усилены, пробелы карт местами заполнены авторами.</p><p><a href="https://science.nasa.gov/saturn/moons/titan/facts/">NASA · Атмосфера Титана</a>. Золотистая дымка показана схематическим слоем поверх мозаики.</p><p><a href="https://github.com/Sanghel/solar-system-3d/blob/develop/public/textures/README.md">Титан · Cassini ISS, NASA / USGS</a>. Мозаика поверхности в специальном спектральном диапазоне.</p><p><a href="https://commons.wikimedia.org/wiki/File:Map_of_Enceladus_cropped.jpg">Энцелад · NASA / JPL-Caltech / Space Science Institute</a>. Использована копия из проекта Orrery.</p>';
 $('refs').querySelectorAll('a').forEach(a=>{a.target='_blank';a.rel='noopener'});$('dialog').showModal()};
$('close').onclick=()=>$('dialog').close();document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open)overview()});
for(const [k,url] of Object.entries(previews))decodeMap(k,url,1);
initSaturnLab();refreshCards();showUI();if(location.hash==="#saturn-orbits")openSaturnLab();requestAnimationFrame(draw);
