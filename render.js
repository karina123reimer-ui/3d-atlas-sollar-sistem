const maps={},sprites=new Map(),requested=new Set();
const turns=Math.PI*2;
let revision=0;
function decodeMap(id,url,quality){
 const im=new Image(); im.onload=()=>{
  if(maps[id]?.quality>quality)return;
  const c=document.createElement('canvas'); c.width=im.width;c.height=im.height;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
  maps[id]={w:c.width,h:c.height,data:ctx.getImageData(0,0,c.width,c.height).data,quality};
  revision++;sprites.clear();refreshCards();
 };im.src=url;
}
function receiveMap(id,url){decodeMap(id,url,2)}
function loadBody(id){
 for(const k of [id,...(id==='earth'?['clouds']:id==='saturn'?['ring']:[])]){
  if(requested.has(k))continue;requested.add(k);
  const s=document.createElement('script');s.src='assets/'+k+'.js';s.onerror=()=>requested.delete(k);document.head.append(s)
 }
}
const baseColors={sun:'#ffba54',earth:'#396ba4',mars:'#bc6749',jupiter:'#cf9e7c',saturn:'#cbb68d',uranus:'#83c6d2',neptune:'#4b6db7',venus:'#dac494',mercury:'#9c9490',titan:'#ad8e61',enceladus:'#b2c4cf'};
function sampleIndex(map,u,v){return 4*((Math.max(0,Math.min(map.h-1,Math.floor(v*map.h))))*map.w+((Math.floor(u*map.w)%map.w)+map.w)%map.w)}
// Orthographic rays intersect the sphere and Saturn's inclined ring plane.
function sphere(id,n,lon=0,lat=.10,sunLon=null){
 const key=[id,n,lon,lat,sunLon].join('/');if(sprites.has(key))return sprites.get(key);
 const ring=id==='saturn',extent=ring?2.34:1.015;
 const c=document.createElement('canvas');c.width=Math.ceil(n*extent);c.height=ring?Math.ceil(n*1.35):Math.ceil(n*extent);
 const ctx=c.getContext('2d'),img=ctx.createImageData(c.width,c.height),out=img.data,map=maps[id],cloud=maps.clouds;
 const sl=Math.sin(lat),cl=Math.cos(lat),color=parseInt(baseColors[id].slice(1),16),tilt=-.20,ct=Math.cos(tilt),st=Math.sin(tilt);
 const opening=Math.max(.16,Math.min(.8,.39+lat*.38));
 // Express the geocentric solar direction in the current camera basis.
 const delta=sunLon-lon;
 const lx=sunLon===null?-.76:Math.sin(delta);
 const ly=sunLon===null?.40:-sl*Math.cos(delta);
 const lz=sunLon===null?.51:cl*Math.cos(delta);
 const cosOpen=Math.sqrt(1-opening*opening);
 for(let py=0;py<c.height;py++)for(let px=0;px<c.width;px++){
  const x=(px+.5-c.width/2)*2/n,y=(c.height/2-py-.5)*2/n,z2=1-x*x-y*y;
  let z=z2>=0?Math.sqrt(z2):-Infinity,R,G,B,alpha=255;
  if(z2>=0){
   const fy=y*cl+z*sl,fz=z*cl-y*sl;
   const u=.5+(Math.atan2(x,fz)+lon)/turns,v=.5-Math.asin(Math.max(-1,Math.min(1,fy)))/Math.PI;
   const p=map?sampleIndex(map,u,v):0;
   R=map?map.data[p]:color>>16;G=map?map.data[p+1]:(color>>8)&255;B=map?map.data[p+2]:color&255;
   if(id==='earth'&&cloud){const a=Math.min(.97,cloud.data[sampleIndex(cloud,u,v)]/230);R+=(248-R)*a;G+=(250-G)*a;B+=(255-B)*a}
   if(id==='titan'){
    const haze=.83+.15*(1-z);
    R+=(225-R)*haze;G+=(165-G)*haze;B+=(83-B)*haze;
   }
   const light=id==='sun'?1.30:.11+.99*Math.pow(Math.max(0,lx*x+ly*y+lz*z),.7);
   R*=light;G*=light;B*=light;
   if(id==='sun'){R=192+R*.42;G=65+G*.83;B=18+B*.85}
  }
  if(ring){
   const rx=x*ct+y*st,ry=-x*st+y*ct,depth=-ry*cosOpen/opening;
   const radius=Math.hypot(rx,ry/opening);
   if(radius>1.22&&radius<2.32&&depth>z){
    const rm=maps.ring, p=rm?sampleIndex(rm,(radius-1.22)/1.10,.5):0;
    const opacity=(rm?rm.data[p+3]/255:.85)*(radius>1.95&&radius<2.02?.10:1);
    // Distance from the ring point to the ray toward the light.
    const dot=-.76*x+.40*y+.51*depth;
    const shadow=dot<0&&x*x+y*y+depth*depth-dot*dot<1?.20:1;
    const a=opacity, k=shadow*(.89+.08*Math.sin(radius*220));
    const rgb=rm?rm.data.subarray(p,p+3):[198,182,157];
    if(z===-Infinity){R=rgb[0]*k;G=rgb[1]*k;B=rgb[2]*k;alpha=a*255}
    else{R=R*(1-a)+rgb[0]*k*a;G=G*(1-a)+rgb[1]*k*a;B=B*(1-a)+rgb[2]*k*a}
   }else if(z===-Infinity)continue
  }else if(z===-Infinity)continue;
  const i=(py*c.width+px)*4;out[i]=R;out[i+1]=G;out[i+2]=B;out[i+3]=alpha;
 }
 ctx.putImageData(img,0,0);if(sprites.size>100)sprites.clear();sprites.set(key,c);return c
}
function globe(ctx,id,x,y,r,quality=80,lon=0,lat=.10,sunLon=null){
 const c=sphere(id,quality,lon,lat,sunLon),s=2*r/quality;ctx.drawImage(c,x-c.width*s/2,y-c.height*s/2,c.width*s,c.height*s)
}
