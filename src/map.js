
;(()=>{const el=id=>document.getElementById(id),E=document.body,geo={"bbox": [-9119895.125089696, 3484595.0953135514, -9119517.368118744, 3484936.1947407327], "width": 1074.8955190435968, "height": 970.587637078305, "scale": 2.8454683876160036, "parcel": [{"x": 957.0222430034366, "y": 817.4525542802455}, {"x": 1014.8955190422381, "y": 910.5876370782712}, {"x": 60.023720541762295, "y": 654.2947574844713}, {"x": 60.00000000135879, "y": 630.304274325123}, {"x": 61.313247396514306, "y": 65.84344706023506}, {"x": 61.30444194638317, "y": 65.31635826123562}, {"x": 424.2681894996938, "y": 60.000000000033765}, {"x": 519.6539920252258, "y": 61.39698329061374}, {"x": 923.6168194957215, "y": 763.1148556189902}, {"x": 957.0222430034366, "y": 817.4525542802455}], "attributes": {"PIN_DSP": "29-07-24-006921-003-00", "GISACRES": 10.62592499, "HOUSE_NO": "5070", "STREET": "MENDOZA", "ST_CITY": "KEYSTONE HEIGHTS"}},tags=Array.from(document.querySelectorAll('#gallery nav button')).map(n=>({textContent:n.textContent,click:()=>{n.click();el('gallery').showModal()}}))
let hide=false
function draw(){plan.contentWindow.refreshPins?.()}
const names=tags.map(t=>t.textContent).concat('Offline G5'),colors=['#6cf9cf','#ffb966','#8edcff','#ff9eb4','#e3afff','#ecf480']
let cams=JSON.parse(localStorage[ns+'mappedDec14']||'null')||window.seed.mendozaPins||{"0":[1469,1341,1391,1250],"1":[747,1305,929,1389],"2":[1566,1327,1562,1247],"3":[1543,1369,1683,1527],"4":[1474,1416,1476,1486]},i=1,start=null,history3=[]
window.cameraData=()=>cams
const mapUI=document.createElement('section');mapUI.id='mapper';mapUI.hidden=true
mapUI.innerHTML=`<div id="paper"><canvas width="2040" height="1842"></canvas></div><aside><small>VIXAPINE FARMS</small><h1>Camera map</h1>Clay County · 10.6259 GIS acres<br>NAIP · Jan 27, 2023 · North up<br>Arrows show direction only.<div id="listCam"></div><label>Place a landmark<select id="land" style="display:block;width:100%;padding:10px;color:#292619;border-radius:8px;margin:6px 0 10px"><option value="">Camera mode</option></select></label><strong id="step"></strong><p><button onclick="document.getElementById('droneBtn').click()">February drone</button> <button id="stillCam">View still</button> <button id="aimWalk">Walk heading</button> <button id="undoCam">Undo</button> <button id="clearCam">Clear</button></p><button id="exportCam" class="active">Save map PNG</button> <button id="hideLand">Labels</button> <button id="exitCam">Return to farm</button><p id="savedCam">Local edits · Approximate positions</p></aside>`
E.append(mapUI)
const paper=mapUI.querySelector('canvas'),ctx=paper.getContext('2d'),base=document.createElement('canvas');base.width=2040;base.height=1842
window.palette=colors
let photo=new Image()
photo.onload=()=>{if(photo.naturalWidth)capture();refresh()}
photo.src='data:image/jpeg;base64,@@assets/aerial.jpg@@'
function capture(){
 let c=base.getContext('2d');c.drawImage(photo,0,0,2040,1842);c.beginPath();c.rect(0,0,2040,1842)
 const path=new Path2D()
 for(let p of geo.parcel)path.lineTo(p.x/geo.width*2040,p.y/geo.height*1842)
 path.closePath();let shade=new Path2D();shade.rect(0,0,2040,1842);shade.addPath(path);c.fillStyle='#0c172684';c.fill(shade,'evenodd');c.strokeStyle='#101b1b';c.lineWidth=8;c.stroke(path);c.strokeStyle='#ffdd76';c.lineWidth=4;c.stroke(path)
 c.strokeStyle='white';c.lineWidth=5;c.beginPath();c.moveTo(80,1760);c.lineTo(80+204000/geo.width,1760);c.stroke()
 c.fillStyle='white';c.font='bold 28px system-ui';c.fillText('100 ft',125,1742);c.fillText('↑ N',1900,114)
}
function label(t,x,y,col='#fff8e9'){
ctx.font='600 24px system-ui';let w=ctx.measureText(t).width+28;x=Math.min(2038-w/2,Math.max(w/2+2,x));y=Math.max(24,Math.min(y,1818))
ctx.fillStyle='#211c18df';ctx.beginPath();ctx.roundRect(x-w/2,y-21,w,43,12);ctx.fill();ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(t,x,y+8)}
const choices=['Garden Bed','Greenhouse','Vixapine Road','Front Gate','Septic area','Rear clearing · estimated','Emu/Pig Pen','Duck + Goat Pen']
let land=JSON.parse(localStorage[ns+'landmarks']||'null')||seed.land||{},past=[]
if(!localStorage[ns+'rearPin1']&&!seed.rearPin1){land['Rear clearing · estimated']??=[507,1145];localStorage[ns+'landmarks']=JSON.stringify(land);localStorage[ns+'rearPin1']='1'}
window.landData=()=>{let out={...land};delete out['Crystal’s Cabin'];return out}
const pick=el('land')
for(const t of choices)pick.add(new Option(t,t))
pick.onchange=()=>{start=null;refresh()}
function saveLand(){localStorage[ns+'landmarks']=JSON.stringify(land);refresh();draw()}
function paint(to){
ctx.drawImage(base,0,0)
if(!hide)for(let [x,y,t,dx,dy] of [[692,645,'Chicken coop',166,-110],[659,622,'Scotty D Bar and Grill',-232,0],[643,394,'Avion + deck · ≈28 × 18 ft deck',-167,-74],[790,715,'House',174,-196],[654,549,'Supply Storage',189,0],[635,543,'Storage container',-193,-24],[393.6,687.6,'Crystal’s Cabin',-153,-110]]){
x*=2040/geo.width;y*=1842/geo.height;ctx.strokeStyle='white';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke();label(t,x+dx,y+dy)}
names.forEach((n,j)=>{
let a=j===i&&start?[...start,...(to||start)]:cams[j];if(!a)return
let [x,y,u,v]=a,c=colors[j],d=Math.atan2(v-y,u-x)
if(u!==x||v!==y){ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);for(let k of [-.47,.47]){ctx.moveTo(u,v);ctx.lineTo(u-30*Math.cos(d+k),v-30*Math.sin(d+k))}
ctx.strokeStyle='#19191b';ctx.lineWidth=13;ctx.stroke();ctx.strokeStyle=c;ctx.lineWidth=7;ctx.stroke()}
ctx.beginPath();ctx.arc(x,y,16,0,7);ctx.fillStyle=c;ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#222';ctx.stroke();let [dx,dy]=[[-205,-10],[0,-50],[196,-24],[232,44],[-214,64],[0,-46]][j]
let X=Math.min(1910,Math.max(130,x+dx)),Y=Math.max(25,Math.min(1816,y+dy))
ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.lineWidth=2;ctx.strokeStyle=c;ctx.stroke();label(n,X,Y,c)})
for(let [t,[x,y]] of Object.entries(window.landData())){ctx.fillStyle='#fff5a2';ctx.beginPath();ctx.arc(x,y,11,0,7);ctx.fill();ctx.strokeStyle='#172e28';ctx.lineWidth=3;ctx.stroke();label(t,x,y-37,'#fff5a2')}
}
function refresh(){
el('listCam').replaceChildren()
names.forEach((n,j)=>{let b=document.createElement('button');b.textContent=(cams[j]?'✓ ':'')+n;b.className=i===j?'active':'';b.onclick=()=>{pick.value='';i=j;start=null;refresh()};b.style.borderLeft='6px solid '+colors[j];el('listCam').append(b)})
el('step').textContent=names[i]+(i===1?' · Crystal’s Cabin':'')+' — '+(start?'Tap where it looks.':cams[i]?'Placed. Tap to reposition.':'Tap the camera location.')
el('aimWalk').hidden=!cams[i]||!!start
if(cams[i]&&!start){let [x,y,u,v]=cams[i];let deg=Math.round(Math.atan2(u-x,y-v)*180/Math.PI+360)%360
el('step').textContent=names[i]+(i===1?' · Crystal’s Cabin':'')+' · '+deg+'° '+['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8]+' · Tap to reposition.'}
el('stillCam').hidden=i===5
for(let option of pick.options)if(option.value)option.textContent=(land[option.value]?'✓ ':'')+option.value
if(pick.value){el('step').textContent='Tap the map to place '+pick.value+'.';el('aimWalk').hidden=true}
paint()
}
function saveCam(){start=null;localStorage[ns+'mappedDec14']=JSON.stringify(cams);refresh();draw()}
function pos(e){let b=paper.getBoundingClientRect();return [Math.round((e.clientX-b.left)*2040/b.width),Math.round((e.clientY-b.top)*1842/b.height)]}
paper.onclick=e=>{let p=pos(e);if(pick.value){past.push({...land});land[pick.value]=p;saveLand();return}if(!start){start=p;refresh()}else if(Math.hypot(p[0]-start[0],p[1]-start[1])>15){history3.push({...cams});cams[i]=[...start,...p];saveCam()}}
paper.onpointermove=e=>{if(start)paint(pos(e))}
el('aimWalk').onclick=async()=>{let j=i;el('exitCam').click();for(let k=0;k<150;k++){if(plan.contentWindow.walkPin&&plan.contentWindow.camGroup){plan.contentWindow.walkPin(cams[j],names[j]);return}await new Promise(r=>setTimeout(r,160))}statusMsg('3D unavailable')}
el('undoCam').onclick=()=>{if(pick.value){if(past.length){land=past.pop();saveLand()}return}if(start){start=null;refresh()}else if(history3.length){cams=history3.pop();saveCam()}}
el('clearCam').onclick=()=>{if(pick.value){past.push({...land});delete land[pick.value];saveLand();return}history3.push({...cams});delete cams[i];saveCam()}
el('stillCam').onclick=()=>tags[i].click()
el('exitCam').onclick=()=>{mapUI.hidden=true;loadFarm();draw()}
el('map3').onclick=()=>{mapUI.hidden=false;if(photo.naturalWidth)capture();refresh()}
el('exportCam').onclick=()=>{if(start){el('step').textContent='Finish aiming or click Undo first.';return}paint();label('Vixapine Farms   /   NAIP Jan 2023   •   Clay County GIS   •   Locations estimated',1020,36);let a=document.createElement('a');a.href=paper.toDataURL();a.download='Vixapine-camera-map.png';a.click();paint()}
el('flag').addEventListener('click',()=>mapUI.hidden=true)
refresh()

el('hideLand').onclick=()=>{hide=!hide;paint()};window.openStill=j=>tags[j].click();loadFarm()
})()
