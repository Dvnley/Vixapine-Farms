// Glue for the copy of the planner that runs inside the shared dashboard (see build.py).
// The dashboard keeps care records, so this copy has no local care view and no Save copy.
const root=document.querySelector('main'),plan=document.querySelector('#plan')
window.seed=JSON.parse(document.querySelector('#data').textContent)
window.ns='vix.home.'+(seed.key||'main')+'.'
function statusMsg(x){document.querySelector('#message').textContent=x}
let loaded=false
function loadFarm(){if(loaded)return;loaded=true;statusMsg('Opening planner…');plan.onload=()=>statusMsg('');plan.src='planner.html'}
