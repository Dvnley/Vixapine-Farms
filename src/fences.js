// Each shared edge is rendered once, even when both adjoining pens are closed.
const fenceEdges=new Set(), fencePosts=new Set();
function photoFence(o){
 const p=o.pts, h=Math.max(.5,Number(o.props?.heightFt)||4);
 const timber=o.props?.color||'#473529', verts=[];
 const pointKey=a=>a.x.toFixed(3)+','+a.y.toFixed(3);
 function post(a,heavy,angle){
   const key=pointKey(a);
   if(fencePosts.has(key))return;
   fencePosts.add(key);
   const width=heavy ? .52 : .34, height=h+(heavy ? .45 : .15);
   queueInstance('post',timber,new THREE.Vector3(a.x,ground(a.x,a.y)+height/2,a.y),
     new THREE.Vector3(width,height,width),angle,o.id);
 }
 for(let i=0;i<p.length-(o.closed?0:1);i++){
   const a=p[i],b=p[(i+1)%p.length],length=dist(a,b);
   const key=[pointKey(a),pointKey(b)].sort().join('/');
   if(length<.05||fenceEdges.has(key))continue;
   fenceEdges.add(key);
   const angle=-Math.atan2(b.y-a.y,b.x-a.x);
   const n=Math.max(1,Math.round(length/8.5));
   const gate=o.props?.gateEdge===i?Math.floor(n*.55):-1;
   const at=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
   for(let j=0;j<=n;j++)post(at(j/n),j===0||j===n||j===gate||(gate>=0&&j===gate+1),angle);
   for(let j=0;j<n;j++){
     const l=at(j/n),r=at((j+1)/n);
     const start=new THREE.Vector3(l.x,ground(l.x,l.y),l.y);
     const end=new THREE.Vector3(r.x,ground(r.x,r.y),r.y);
     function v(t,y){const q=start.clone().lerp(end,t);q.y+=y;return q}
     if(j===gate){
       const metal='#585e59';
       for(let k=0;k<6;k++)beam(v(.04,h*(.08+.16*k)),v(.96,h*(.08+.16*k)),.053,metal);
       for(const t of [.04,.5,.96])beam(v(t,h*.08),v(t,h*.88),.055,metal);
       continue;
     }
     // Broad timber top board, with the narrow side facing up.
     const d=end.clone().sub(start), mid=v(.5,h*.83);
     const board=mesh(new THREE.BoxGeometry(d.length(),.43,.14),mat(timber));
     board.position.copy(mid);
     board.rotation.set(0,angle,Math.atan2(d.y,length/n),'YXZ');
     if(o.props?.wireMesh===false)continue;
     const wire=(a,b)=>verts.push(a.x,a.y,a.z,b.x,b.y,b.z);
     const count=Math.ceil(length/n/.5);
     for(let k=1;k<count;k++)wire(v(k/count,.08),v(k/count,h*.88));
     for(let y=.12;y<h*.89;y+=y<1.5 ? .25 : .45)wire(v(0,y),v(1,y));
   }
 }
 if(verts.length){
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
   world.add(new THREE.LineSegments(geo,new THREE.LineBasicMaterial({
     color:'#45453d',transparent:true,opacity:.24,depthWrite:false
   })));
 }
}
