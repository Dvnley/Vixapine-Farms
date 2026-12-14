
(()=>{
const pictures=["data:image/webp;base64,@@assets/camera-1.webp@@", "data:image/webp;base64,@@assets/camera-2.webp@@", "data:image/webp;base64,@@assets/camera-3.webp@@", "data:image/webp;base64,@@assets/camera-4.webp@@", "data:image/webp;base64,@@assets/camera-5.webp@@"],items=[
['Backyard',54,21,'Water spans several tire tracks at the turn by the fenced shelter. Recheck this bend after the rain and measure how wide the wet section is.'],
['Cabin 1',69,83,'Crystal’s Cabin · Standing water and churned soil meet the lighter driveway. Photograph this transition again when the surface dries.'],
['East Sideyard',30,76,'Water sits in curved tracks near the building. Check the distance from the wall to the deepest visible rut.'],
['Frontyard',39,62,'Ruts cross the grass near the parking area. Mark the regular vehicle path separately from the parking spaces.'],
['Goat Pen Left',37,53,'Black material is visible along the edge of the light-colored drive. Check whether it is loose or exposed before planning a repair.']]
const g=document.querySelector('#gallery'),q=x=>g.querySelector(x)
let current=0
const marks=JSON.parse(localStorage.getItem(ns+'verifiedStillLabels')||'null')||seed.stillLabels||[[[0.4036458333333333, 0.08498583569405099, "Chicken Coop"], [0.5091145833333334, 0.0821529745042493, "Supply Storage"], [0.8645833333333334, 0.3130311614730878, "Septic"], [0.6510416666666666, 0.09490084985835694, "Avion and Deck"], [0.11197916666666667, 0.16147308781869688, "Crystal\u2019s Cabin"], [0.19791666666666666, 0.21813031161473087, "Emu/Pig Pen"]], [[0.1484375, 0.46175637393767704, "Main House"], [0.6256510416666666, 0.6388101983002833, "Vixapine Road"], [0.20377604166666666, 0.6076487252124646, "Garden Bed"], [0.384765625, 0.5552407932011332, "Greenhouse"], [0.6067708333333334, 0.4376770538243626, "John & Debbie\u2019s Backyard"]], [[0.2688802083333333, 0.37110481586402266, "Septic"], [0.80078125, 0.19830028328611898, "Tim\u2019s Yard"]], [[0.45703125, 0.07790368271954674, "Front Gate"], [0.892578125, 0.32294617563739375, "Blue Hyundai"], [0.3502604166666667, 0.15864022662889518, "Dan\u2019s Box Truck"], [0.11588541666666667, 0.43059490084985835, "Dan\u2019s Transit Van"], [0.259765625, 0.273371104815864, "Ford Expedition"], [0.330078125, 0.22237960339943344, "Black Hyundai"], [0.4251302083333333, 0.09773371104815864, "Bronco"]], [[0.2545572916666667, 0.11614730878186968, "Blue Hyundai"], [0.7109375, 0.5609065155807366, "Duck + Goat Pen"]]]
window.photoLabels=()=>marks
const overlay=q('#labels'),legend=q('#legend')
function paintLabels(){
 overlay.replaceChildren();legend.replaceChildren()
 marks[current].forEach(([x,y,label],k)=>{
 let dot=document.createElement('span');dot.textContent=k+1
 dot.style.cssText='position:absolute;transform:translate(-50%,-50%);background:#ffe68f;border:2px solid #222;color:#191915;border-radius:50%;padding:3px;min-width:27px;text-align:center;font-weight:bold;left:'+x*100+'%;top:'+y*100+'%'
 overlay.append(dot)
 let b=document.createElement('button');b.textContent=(k+1)+' · '+label;b.onclick=()=>editLabel(k,x,y);legend.append(b)
 })
}
function editLabel(k,x,y){
 let a=marks[current],t=prompt('Name this feature. Clear the name to remove a pin.',a[k]?.[2]||'')
 if(t===null)return
 t=t.trim().slice(0,65)
 if(t)a[k]=[x,y,t];else a.splice(k,1)
 localStorage.setItem(ns+'verifiedStillLabels',JSON.stringify(marks));paintLabels()
}
q('#photo').onclick=e=>{let r=q('img').getBoundingClientRect();editLabel(marks[current].length,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}
q('#saveStill').onclick=async()=>{
 let im=q('img'),idx=current;await im.decode()
 let c=document.createElement('canvas'),a=marks[idx],w=c.width=im.naturalWidth,h=im.naturalHeight
 c.height=h+90+Math.ceil(a.length/2)*48
 let ctx=c.getContext('2d');ctx.fillStyle='#102d27';ctx.fillRect(0,0,w,c.height);ctx.drawImage(im,0,0)
 ctx.font='bold 27px system-ui';ctx.fillStyle='#ffe68f';ctx.fillText(items[idx][0]+'   /   Saved still • Dec 14, 2026',30,h+48)
 a.forEach(([x,y,t],k)=>{
 ctx.beginPath();ctx.arc(x*w,y*h,19,0,Math.PI*2);ctx.lineWidth=3;ctx.strokeStyle='#131914';ctx.fillStyle='#ffe68f';ctx.fill();ctx.stroke()
 ctx.textAlign='center';ctx.fillStyle='#131914';ctx.fillText(k+1,x*w,y*h+9);ctx.textAlign='left';ctx.fillStyle='white';ctx.fillText((k+1)+'   '+t,30+k%2*w/2,h+100+Math.floor(k/2)*48,w/2-52)
 })
 let link=document.createElement('a');link.download=items[idx][0].replaceAll(' ','-')+'-labels.png';link.href=c.toDataURL();link.click()
}

function show(i){current=i;paintLabels();let [name,x,y,note]=items[i];q('img').src=pictures[i];q('img').alt=name+' • archived still';q('p').textContent=note;Object.assign(q('#mark').style,{left:x+'%',top:y+'%'});q('nav').querySelectorAll('button').forEach((b,j)=>b.classList.toggle('chosen',i===j))}
items.forEach(([n],i)=>{let b=document.createElement('button');b.textContent=n;b.onclick=()=>show(i);q('nav').append(b)})
document.querySelector('#views').onclick=()=>{show(current);g.showModal()}
q('#toggleMark').onclick=function(){let m=q('#mark');m.hidden=!m.hidden;this.textContent=m.hidden?'Show marker':'Hide marker'}
q('#flag').onclick=()=>{g.close();loadFarm();if(root.classList.contains('wide'))document.querySelector('#wide').click();let w=care.contentWindow;w.report(items[current][0]);w.document.querySelector('[name=note]').value='Dec 14 still • '+items[current][3]}
g.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft')show((current+(e.key==='ArrowRight'?1:4))%5)}
})()
