// "Report issue" from a camera still opens the dashboard's problem form, filled in.
document.querySelector('#flag').textContent='Report a problem'
document.querySelector('#flag').onclick=()=>{
 const g=document.querySelector('#gallery'),where=(g.querySelector('#photo img').alt||'').split(' • ')[0],note=g.querySelector('p').textContent
 g.close();parent.postMessage({type:'vf-report',where,note:'From the Dec 14 camera still: '+note},location.origin)}
