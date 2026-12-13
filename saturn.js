const titan = bodies.find(b => b.id === 'titan');
const enceladus = bodies.find(b => b.id === 'enceladus');
const titanDays = titan.period.value;
const lapRatio = titanDays / enceladus.period.value;
const screenDuration = 20000;
let saturnLab = false, cassiniFocus = false;
let elapsedDays = 0, startedAt = null, resumedDays = 0;

function advanceLab(now) {
 if (startedAt === null) return;
 elapsedDays = Math.min(titanDays, resumedDays + Math.max(0,now-startedAt)*titanDays/screenDuration);
 if (elapsedDays === titanDays) startedAt = null;
}

function pauseLab() {
 advanceLab(performance.now());
 startedAt = null;
}

function leaveSaturnLab() {
 pauseLab();
 saturnLab = false;
 cassiniFocus = false;
}

function openSaturnLab() {
 selected = 5;
 comparison = false;
 saturnLab = true;
 cassiniFocus = false;
 showUI();
}

function focusCassini() {
 cassiniFocus = true;
 detailZoom = 1;
 $('scale').textContent = 'Щель Кассини · между кольцами A и B';
}

function syncSaturnUI() {
 $('satViews').hidden = ![5,8,9].includes(selected);
 $('satTop').setAttribute('aria-pressed',String(saturnLab));
 $('satClose').setAttribute('aria-pressed',String(!saturnLab));
 $('lab').hidden = !saturnLab;
 viewer.classList.toggle('satLab',saturnLab);
 if (saturnLab) {
  $('info').hidden = $('zooms').hidden = true;
  $('mode').textContent = 'СИСТЕМА САТУРНА';
  $('scale').textContent = 'Орбиты сверху · единый масштаб расстояний';
  updateLabReadings();
 }
}

function initSaturnLab() {
 $('satTop').onclick=openSaturnLab;
 $('satClose').onclick=()=>visit(5);
 const slider=$('labTime');
 slider.max=titanDays;
 slider.oninput=()=>{
  pauseLab();
  elapsedDays=Number(slider.value);
  updateLabReadings();
 };
 $('labPlay').onclick=()=>{
  if(startedAt!==null) pauseLab();
  else {
   if(elapsedDays>=titanDays) elapsedDays=0;
   resumedDays=elapsedDays;
   startedAt=performance.now();
  }
  updateLabReadings();
 };
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden && saturnLab){pauseLab();updateLabReadings()}
 });
}

function updateLabReadings() {
 const laps=elapsedDays/titanDays*lapRatio,full=Math.floor(laps);
 const finished=elapsedDays===titanDays;
 $('labState').textContent=finished?'Опыт завершён':startedAt!==null?'Идёт опыт':elapsedDays?'На паузе':'Готов к запуску';
 $('laps').textContent='Полных оборотов Энцелада: '+full;
 $('remainder').textContent='Остаток: '+fmt((laps-full)*100,2)+' % круга · '+fmt((laps-full)*360,1)+'°';
 $('timeValue').textContent=fmt(elapsedDays,finished?6:3)+' / '+fmt(titanDays,6);
 $('labTime').value=elapsedDays;
 $('labPlay').textContent=finished?'Повторить опыт':startedAt!==null?'Пауза':elapsedDays?'Продолжить':'Начать опыт';
}

function drawSaturnLab(now) {
 if(startedAt!==null){advanceLab(now);updateLabReadings()}
 const panel=$('lab'), stacked=window.matchMedia("(max-width:830px)").matches;
 const areaWidth=stacked?width:panel.offsetLeft;
 const bottom=stacked?panel.offsetTop:height-8;
 const cy=(bottom+55)/2,cx=areaWidth/2;
 const radius=Math.max(12,Math.min(areaWidth*.37,(bottom-94)/2));
 const inner=radius*enceladus.axis.value/titan.axis.value;
 const progress=elapsedDays/titanDays;
 const encLaps=progress*lapRatio;
 function orbit(r,stroke){
  ctx.beginPath();ctx.arc(cx,cy,r,0,turns);ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()
 }
 orbit(radius,'#8c795e');orbit(inner,'#64848b');
 ctx.save();ctx.setLineDash([4,4]);ctx.strokeStyle='#eadbb8';
 ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx,cy-radius-7);ctx.stroke();ctx.restore();
 label('Старт',cx,cy-radius-13);
 const fraction=encLaps-Math.floor(encLaps);
 if(fraction>0){
  ctx.beginPath();ctx.arc(cx,cy,inner,-Math.PI/2,-Math.PI/2-fraction*turns,true);
  ctx.strokeStyle='#8ae4df';ctx.lineWidth=4;ctx.stroke();
 }
 const satRadius=radius*bodies[5].radius.value/titan.axis.value;
 orbit(2.15*satRadius,'#baa880');orbit(1.73*satRadius,'#a29784');
 globe(ctx,'saturn',cx,cy,satRadius,64);
 function moon(body,r,laps,size){
  const a=laps*turns;
  const x=cx-r*Math.sin(a),y=cy-r*Math.cos(a);
  globe(ctx,body.id,x,y,size,64);
  label(body.name,x+(x<cx-2?-27:27),y+5);
 }
 moon(titan,radius,progress,8);
 moon(enceladus,inner,encLaps,5);
}

