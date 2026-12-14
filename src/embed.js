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
#jump3{top:auto!important;bottom:158px!important}
#northBadge{top:auto!important;bottom:100px!important}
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
})
