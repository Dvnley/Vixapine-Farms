
;(()=>{const photos=["@@assets/drone-1.webp@@", "@@assets/drone-2.webp@@", "@@assets/drone-3.webp@@", "@@assets/drone-4.webp@@", "@@assets/drone-5.webp@@", "@@assets/drone-6.webp@@", "@@assets/drone-7.webp@@", "@@assets/drone-8.webp@@", "@@assets/drone-9.webp@@", "@@assets/drone-10.webp@@"],titles=['Pens and main house','Porch and drive','Fence junction','Avion and deck from above','Deck framing','Behind Crystal’s Cabin · February clearing','Rear clearing and fence','Woodland edge','Back field','Loader and tree line'],d=document.getElementById('flight');let i=0
function go(n){i=(n+10)%10;d.querySelector('img').src='data:image/webp;base64,'+photos[i];d.querySelector('span').textContent=(i+1)+' / 10 · '+titles[i]}
document.getElementById('droneBtn').onclick=()=>{go(i);d.showModal()}
d.querySelectorAll('button')[1].onclick=()=>go(i-1);d.querySelectorAll('button')[2].onclick=()=>go(i+1);d.onkeydown=e=>{if(e.key==='ArrowLeft')go(i-1);if(e.key==='ArrowRight')go(i+1)}})()
