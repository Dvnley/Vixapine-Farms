// Glue for the copy of the planner that runs inside the shared dashboard (see build.py).
// The dashboard keeps care records, so this copy has no local care view and no Save copy.
const root=document.querySelector('main'),plan=document.querySelector('#plan')
window.seed=JSON.parse(document.querySelector('#data').textContent)
window.ns='vix.home.'+(seed.key||'main')+'.'
function statusMsg(x){document.querySelector('#message').textContent=x}
let loaded=false,home=false
// Home mode: the dashboard draws its own header, dock and cards over the map,
// so the planner's own panels move out of their way.
const HOME_CSS=`#intro,#sceneHint{display:none!important}
#bar3{bottom:96px!important}
#bar3:has(#home3.on),#jump3,#northBadge{display:none!important}
#bar3,#jump3,#walkPad{background:rgba(28,20,10,.5)!important;border:1px solid rgba(255,214,120,.22)!important;border-radius:22px!important;backdrop-filter:saturate(180%) blur(22px)!important;-webkit-backdrop-filter:saturate(180%) blur(22px)!important;box-shadow:0 14px 40px rgba(0,0,0,.35)}
#sceneWrap button,#sceneWrap select{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif!important;border-radius:14px!important;background:rgba(255,240,200,.08)!important;border-color:rgba(255,214,120,.18)!important}
#sceneWrap button:hover{background:rgba(255,214,120,.2)!important;color:#fff}
#sceneWrap button.on{background:linear-gradient(180deg,#ffd84a,#f5b800)!important;color:#1a1008!important;border-color:rgba(200,150,0,.5)!important}
#sceneWrap .spot{background:rgba(26,16,8,.78)!important;border:1px solid rgba(255,200,0,.35)!important;backdrop-filter:blur(10px);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif}
#sceneWrap .spot::before{color:#FFC800}
#sceneWrap .spot:hover{background:rgba(26,16,8,.9)!important;color:#FFC800}
#sceneWrap .cam{background:#FFC800!important;color:#1a1008!important}#sceneWrap .cam::before{color:#1a1008}
@media(max-width:700px){#jump3{display:none!important}#bar3{bottom:150px!important}#northBadge{display:none!important}}`
function toParent(msg){if(parent!==window)parent.postMessage(msg,location.origin)}
function wirePlanner(){
 const d=plan.contentDocument;if(!d)return
 if(home&&!d.getElementById('vfHome')){const s=d.createElement('style');s.id='vfHome';s.textContent=HOME_CSS;d.head.append(s)}
 if(d.vfWired)return;d.vfWired=true
 // A tap on a landmark label tells the dashboard which place to show.
 d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button.spot');if(b&&!b.classList.contains('cam'))toParent({type:'vf-place',name:b.textContent.trim()})},true)
 toParent({type:'vf-ready',places:[...d.querySelectorAll('button.spot:not(.cam)')].map(b=>b.textContent.trim()).filter(Boolean)})
}
function loadFarm(){if(loaded)return;loaded=true;statusMsg('Opening planner…');plan.onload=()=>{statusMsg('');wirePlanner()};plan.src='planner.html'}
addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin||!e.data||e.data.type!=='vf-cmd')return
 const c=e.data.cmd
 if(c==='home'){home=true;document.body.classList.add('home');wirePlanner()}
 else if(c==='stills')document.querySelector('#views').click()
 else if(c==='cammap')document.querySelector('#map3').click()
 else if(c==='drone')document.querySelector('#droneBtn').click()
 else{const id={overview:'home3',walk:'walk3',inside:'inside3',plan:'plan3'}[c],b=id&&plan.contentDocument&&plan.contentDocument.getElementById(id);if(b)b.click()}
})
