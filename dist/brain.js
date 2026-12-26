// MNI RAS coordinates. Orthographic projection and a depth / picking buffer.
const $=s=>document.querySelector(s), canvas=$('#brain'),ctx=canvas.getContext('2d'),stage=$('#stage')
let W,H,frame,zbuf,hits,meshes=[],quick=[],yaw=.12,pitch=.115,zoom=1,labels=true,view=0,selected=data.fr,ratio=1,project,queued=false,dragging=false
const hues={fr:'#639bf6',pa:'#43c7ae',te:'#ffb65e',oc:'#a48aea',ce:'#f48684',stem:'#a1a6bb',cing:'#ec7c9c',cc:'#69bad6',hip:'#fdab57',amy:'#f26e6c',caud:'#827ce7',put:'#3fc6b3',pall:'#db81b8',nac:'#fd8c46',tha:'#5799ec',hyp:'#66c4cd',insula:'#e874ab'}
const basics=['fr','pa','te','oc','ce','stem'],deep=['hip','amy','tha','hyp','caud','put','pall','nac','cc'],medials=['cing','acc','mcc','pcc','mpfc','vmpfc','sma','prec','v1','phg','cc']
const lookup={}
for(let key of [...basics,'cing','insula',...deep]) for(let a of data[key].areas)lookup[a]=key
function shade(key){let d=data[key];return hues[key]||hues[lookup[d?.areas[0]]]||['#3578f6','#2875ed','#9660dc','#0a9c9a'][d?.cat||0]}
const nodes={
 mpfc:[-5,52,10],pcc:[-6,-49,25],ang:[-46,-66,34],hip:[-26,-22,-17],ai:[-33,22,-3,'前岛叶','insula'],dacc:[-6,19,32,'背侧前扣带','acc'],dlpfc:[-40,41,31],ipl:[-49,-48,40],spl:[-28,-63,58],fef:[-32,-6,51,'额眼区'],ips:[-32,-55,48,'顶内沟'],tpj:[53,-51,25,'颞顶交界区'],vfc:[47,20,8,'腹侧额叶'],broca:[-48,16,16],wer:[-55,-44,11],motor:[-40,-19,53],s1:[-46,-32,49],sma:[-5,-2,62],pmv:[-49,3,27,'腹侧运动前区'],acc:[-6,35,11],vs:[-9,11,-7,'腹侧纹状体','nac'],vp:[-13,-2,-7,'腹侧苍白球'],md:[-6,-17,8,'丘脑背内侧核','tha'],mb:[-4,-12,-14,'乳头体','hyp'],at:[-7,-5,9,'丘脑前核','tha'],cing:[-6,-15,37,'扣带回','cing'],phg:[-24,-37,-15],mcc:[-6,-7,38],caud:[-12,15,13],pall:[-20,-4,1],tha:[-12,-20,9],vta:[-5,-17,-13,'腹侧被盖区','mid'],nac:[-9,11,-7],v1:[-10,-93,2],mt:[-46,-71,8,'运动视觉区 MT'],v4:[-30,-79,-12,'视觉区 V4'],fus:[-36,-48,-21],it:[-48,-19,-28,'颞下皮层'],up:[0,-17,78,'背侧 Dorsal'],down:[0,-17,-51,'腹侧 Ventral'],front:[0,66,4,'前侧 Anterior'],back:[0,-99,4,'后侧 Posterior'],medialP:[-3,-10,51,'内侧 Medial'],lateralP:[-64,-10,5,'外侧 Lateral'],sag:[0,44,50,'矢状面'],cor:[60,-17,46,'冠状面'],axi:[-58,-62,0,'轴位面']
}
function autoView(item){
 if(item.cat)return 0
 if(medials.includes(item.id))return 1
 if(deep.includes(item.id)||['str','basal','mid','pons','med'].includes(item.id))return 2
 return 0
}
function resetAngle(){
 yaw=selected.id==='van'?Math.PI-.22:selected.id==='planes'?.64:view===1?0:.13
 pitch=selected.id==='medial'?1.54:selected.id==='planes'?.51:['ofc','fus'].includes(selected.id)?-1.18:view===1?0:autopitch()
 zoom=1;paint()
}
function autopitch(){return selected.cat===2?.32:.12}
function parseModel(raw,dest=meshes){
 let d=new DataView(raw),pos=0
 while(pos<raw.byteLength){
 let n=d.getUint32(pos,true),m=d.getUint32(pos+4,true);pos+=8
 let v=new Int16Array(raw,pos,n*3);pos+=n*6
 let normals=new Int8Array(raw,pos,n*4);pos+=n*4
 let f=new Uint16Array(raw,pos,m*4);pos+=m*8
 dest.push({n,m,v,normals,f,proj:new Float32Array(n*4)})
 }
 if(dest===meshes)paint()
}
const colors=new Map()
function table(color){
 if(colors.has(color))return colors.get(color)
 let arr=new Uint32Array(512),r=parseInt(color.slice(1,3),16),g=parseInt(color.slice(3,5),16),b=parseInt(color.slice(5,7),16)
 for(let i=0;i<512;i++){
 let q=i/300,t=Math.max(0,q-1)*.77
 function c(v,k){return Math.round(Math.min(255,v*Math.min(1,q)+k*(1-Math.min(1,q))+(255-v)*t))}
 arr[i]=(255<<24)|(c(b,64)<<16)|(c(g,30)<<8)|c(r,20)
 }
 colors.set(color,arr);return arr
}
function paint(){
 if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;render()})}
}
let scale,ox,oy
function render(){
 if(!meshes.length)return
 let width=stage.clientWidth,height=stage.clientHeight
 if(!width||!height)return
 ratio=dragging?Math.min(1,640/width):Math.min(2,2250/width)
 let w=Math.round(width*ratio),h=Math.round(height*ratio)
 if(w!==W||h!==H){W=canvas.width=w;H=canvas.height=h;frame=ctx.createImageData(w,h);zbuf=new Float32Array(w*h);hits=new Uint16Array(w*h)}
 const pixels=new Uint32Array(frame.data.buffer)
 pixels.fill(0);zbuf.fill(-1e5);hits.fill(0)
 let sx=Math.cos(yaw),sy=Math.sin(yaw),px=Math.cos(pitch),py=Math.sin(pitch)
 scale=Math.min(w*(width<590?.765:width<760?.60:.665)/172,h*.82/150)*zoom;ox=w*.5;oy=h*.536
 if(view===2)oy=h*.45
 project=(x,y,z)=>{let l=-x*sx+(y+17)*sy;return [(ox+(-x*sy-(y+17)*sx)*scale)/ratio,(oy-(z*px-l*py)*scale)/ratio]}
 let active=selected.areas,overview=basics.includes(selected.id),types={},boost={},c=shade(selected.id)
 for(let key in lookup){
 let k=+key,a=lookup[k],on=active.includes(k),color=hues[a],bias=0
 if(selected.cat){color='#ced9eb'}
 else if(view===2){
 if(!deep.includes(a)&&!['stem','ce'].includes(a))continue
 if(a==='ce')color='#e1e6f0'
 else if(!on)color=overview?color:'#bfcde4'
 if(on)bias=155
 }else if(view===1){
 if(!on&&(!overview||a==='cing'))color=a==='cing'&&overview?hues.cing:'#c9d5e7'
 if(on&&!overview)bias=100
 if(a==='cc'){bias=132;color=on?c:'#8abbda'}
 if(a==='cing'&&on&&k!==402)bias=35
 }else if(!overview){
 color=on?c:'#c6d4e9'
 if(on)bias=['a1','insula','s1','motor','broca','wer'].includes(selected.id)?160:16
 }
 if(on)color=c
 types[k]=table(color);boost[k]=bias
 }
 const source=dragging&&quick.length===meshes.length?quick:meshes
 for(let mi=0;mi<source.length;mi++){
 let {n,v,f,normals,proj:P}=source[mi]
 if(view===1&&mi===0||view===2&&mi<2)continue
 if(!view&&mi>1&&mi!==8&&mi!==12)continue
 for(let i=0,k=0,j=0;i<n;i++,k+=3,j+=4){
 let x=v[k]/250,y=v[k+1]/250+17,z=v[k+2]/250,l=-x*sx+y*sy
 P[j]=ox+(-x*sy-y*sx)*scale
 P[j+1]=oy-(z*px-l*py)*scale
 P[j+2]=l*px+z*py
 let nx=normals[j]/127,ny=normals[j+1]/127,nz=normals[j+2]/127,ao=normals[j+3]/127
 let nl=-nx*sx+ny*sy,rx=-nx*sy-ny*sx,ry=nz*px-nl*py,rz=nl*px+nz*py
 let key=-.42*rx+.65*ry+.62*rz,hi=Math.max(0,-.28*rx+.38*ry+.87*rz)
 hi*=hi;hi*=hi;hi*=hi
 let val=(.74+.38*Math.max(-.24,key)+.09*rz+.14*hi+.15*(1-Math.abs(rz))**3)*(.38+.64*ao)
 if(mi===8)val*=.94+.072*Math.sin((z+.15*(y-17)+.004*(y+38)**2+.004*x*x)*2.05)
 P[j+3]=Math.min(511,Math.max(0,val*300))
 }
 for(let i=0;i<f.length;i+=4){
 let k=f[i+3],lut=types[k];if(!lut)continue
 let a=f[i]*4,b=f[i+1]*4,c=f[i+2]*4
 let ax=P[a],ay=P[a+1],bx=P[b],by=P[b+1],cx=P[c],cy=P[c+1]
 let u=bx-ax,vv=by-ay,r=cx-ax,s=cy-ay,det=u*s-r*vv
 if(det>=-.0001)continue
 let x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.max(ax,bx,cx)|0)
 let y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.max(ay,by,cy)|0)
 let db=s/det,dc=-vv/det,az=P[a+2],bz=P[b+2]-az,cz=P[c+2]-az,al=P[a+3],bl=P[b+3]-al,cl=P[c+3]-al
 az+=boost[k]
 for(let y=y0;y<=y1;y++){
 let wb=((x0-ax)*s-(y-ay)*r)/det,wc=((y-ay)*u-(x0-ax)*vv)/det
 for(let x=x0,j=y*w+x;x<=x1;x++,j++,wb+=db,wc+=dc){
 if(wb<-.00001||wc<-.00001||wb+wc>1.00001)continue
 let z=az+wb*bz+wc*cz
 if(z<=zbuf[j])continue
 zbuf[j]=z;hits[j]=k;pixels[j]=lut[(al+wb*bl+wc*cl)|0]
 }
 }
 }
 }
 ctx.putImageData(frame,0,0)
 $('#loading').hidden=true
 decorate(width,height)
 $('#zoom').textContent=Math.round(zoom*100)+'%'
 $('#shadow').style.opacity=zoom>1.15||view===2?0:.85
}
function decorate(w,h){
 const small=w<590,s=scale/ratio,mid=oy/ratio
 let html='',svg='',points=[],theme=shade(selected.id)
 const line=(a,b,color,dash='')=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" stroke-width="2.6" stroke-linecap="round" '+dash+'/>'
 if(selected.cat){
 let ns=selected.areas.map(k=>project(...nodes[k]))
 if(selected.id==='planes'){
 let sets=[[[0,67,74],[0,-101,74],[0,-101,-65],[0,67,-65]],[[-70,-17,74],[70,-17,74],[70,-17,-65],[-70,-17,-65]],[[-70,67,0],[70,67,0],[70,-101,0],[-70,-101,0]]]
 sets.forEach((ps,i)=>{let color=['#3968da','#df6745','#028c81'][i];svg+='<polygon points="'+ps.map(p=>project(...p).join(',')).join(' ')+'" stroke="'+color+'" fill="'+color+'" fill-opacity=".22" stroke-width="1.5"/>'})
 }else{
 for(let j=1;j<ns.length;j++)svg+=line(ns[j-1],ns[j],theme,selected.cat===1?'stroke-dasharray="5 5"':'')
 if(selected.cat===1&&ns.length>2)svg+=line(ns.at(-1),ns[0],theme,'stroke-dasharray="5 5"')
 }
 selected.areas.forEach((key,i)=>{
 if(i&&key===selected.areas[0])return
 let [x,y]=ns[i],pt=nodes[key],color=selected.id==='planes'?['#3968da','#df6745','#028c81'][i]:theme
 points.push({x,y,id:pt[4]||key,name:pt[3]||data[key].cn,color})
 })
 }else if(labels&&!dragging){
 let ids=view===2?['hip','amy','tha','caud','cc','stem']:view===1?['fr','cing','cc','pa','ce','stem']:basics.slice()
 const key=selected.id
 if(!basics.includes(key))ids=[key,...ids.filter(i=>!data[i].areas.some(a=>selected.areas.includes(a)))].slice(0,5)
 const lookupId=new Int8Array(1000).fill(-1)
 let stats=ids.map((id,i)=>{for(let a of data[id].areas)lookupId[a]=i;return [0,0,0,Infinity]})
 for(let y=0;y<H;y+=5)for(let x=0,j=y*W;x<W;x+=5,j+=5){
 let stat=stats[lookupId[hits[j]]];if(stat){stat[0]+=x;stat[1]+=y;stat[2]++}
 }
 for(let y=0;y<H;y+=5)for(let x=0,j=y*W;x<W;x+=5,j+=5){
 let stat=stats[lookupId[hits[j]]];if(!stat)continue
 let cost=(x-stat[0]/stat[2])**2+(y-stat[1]/stat[2])**2
 if(cost<stat[3]){stat[3]=cost;stat[4]=x/ratio;stat[5]=y/ratio}
 }
 stats.forEach((a,i)=>{
 if(a[2]<5)return
 let id=ids[i]
 points.push({id,x:a[4],y:a[5],name:data[id].cn,color:shade(id),en:data[id].en.split(' ·')[0],fixed:!view&&Math.abs(yaw)<.6&&Math.abs(pitch)<.5&&basics.includes(key)?{fr:[-1,-52],pa:[1,-62],oc:[1,-23],ce:[1,48],te:[-1,17],stem:[-1,58]}[id]:null})
 })
 }
 points=points.filter(p=>p.x>0&&p.y>0&&p.x<w&&p.y<h)
 points.sort((a,b)=>a.x-b.x)
 let split=Math.ceil(points.length/2)
 points.forEach((p,i)=>{p.side=p.fixed?p.fixed[0]:i<split?-1:1;p.ty=p.fixed?mid+p.fixed[1]*s:p.y})
 for(let side of [-1,1]){
 let list=points.filter(p=>p.side===side).sort((a,b)=>a.ty-b.ty)
 let step=Math.min(small?43:65,(h-46)/Math.max(1,list.length-1)),lim=23
 for(let p of list){p.ty=Math.max(p.ty,lim);lim=p.ty+step}
 lim=h-23
 for(let p of list.reverse()){p.ty=Math.min(lim,p.ty);lim=p.ty-step}
 }
 for(let {x,y,ty,side,id,color,name,en,fixed} of points){
 let active=id===selected.id
 if(labels&&!dragging){
 let space=small?9:Math.max(14,Math.min(66,(w-176*s)/2-130))
 let len=small?name.length*14+12:Math.max(name.length*18,en?Math.min(155,en.length*6.55):0)
 let tx=side<0?space:w-space
 let edge=side<0?tx+len+9:tx-len-9
 if(!fixed)edge=side<0?Math.max(edge,Math.min(x-18,w*.15)):Math.min(edge,Math.max(x+18,w*.85))
 let bend=edge-side*Math.max(8,Math.abs(edge-x)*.32)
 let ink=active?'#2264dc':selected.cat?color:'#73849e'
 svg+='<path d="M'+x+' '+y+' L'+bend+' '+ty+' H'+edge+'" stroke="'+ink+'" stroke-width="'+(active?1.8:1.25)+'" fill="none"/>'
 let attrs=data[id]?'data-go="'+id+'"':'data-explain="'+name+'"'
 html+='<button '+attrs+' class="tag '+(active?'chosen':'')+'" style="'+(side<0?'left':'right')+':'+space+'px;top:'+ty+'px;text-align:'+(side<0?'left':'right')+'">'+name+(en&&!small&&en.length<23?'<small>'+en+'</small>':'')+'</button>'
 }
 if(selected.cat||labels&&!dragging){
 let r=selected.cat?6:active?5.5:4.2
 svg+='<circle cx="'+x+'" cy="'+y+'" r="'+(r+4)+'" fill="'+color+'" opacity=".3"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="white" stroke-width="2.3" fill="'+color+'"/>'
 }
 }
 $('#lines').innerHTML=svg;$('#tags').innerHTML=html
}
function hit(e){
 let b=canvas.getBoundingClientRect(),k=hits?.[Math.floor((e.clientY-b.top)*ratio)*W+Math.floor((e.clientX-b.left)*ratio)]
 if(!k||selected.cat)return null
 if(!selected.cat&&selected.areas.includes(k))return selected.id
 if(view===2&&k>=950&&k<=952)return ['mid','pons','med'][k-950]
 return lookup[k]
}
function changeZoom(z){zoom=Math.min(2.6,Math.max(.55,z));paint()}
let pointers=new Map(),travel=0,dist=0
function distance(){let [a,b]=[...pointers.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);travel=pointers.size===1?0:20;if(pointers.size===2)dist=distance()}
canvas.onpointermove=e=>{
 if(!pointers.has(e.pointerId)){canvas.style.cursor=hit(e)?'pointer':'grab';return}
 let last=pointers.get(e.pointerId),dx=e.clientX-last.clientX,dy=e.clientY-last.clientY
 pointers.set(e.pointerId,e);travel+=Math.abs(dx)+Math.abs(dy)
 if(travel<4)return
 dragging=true;canvas.style.cursor='grabbing'
 if(pointers.size===2){let d=distance();changeZoom(zoom*d/Math.max(dist,1));dist=d;return}
 yaw-=dx*.008;pitch=Math.max(-1.57,Math.min(1.57,pitch+dy*.008));paint()
}
canvas.onpointerup=canvas.onpointercancel=e=>{
 pointers.delete(e.pointerId)
 if(pointers.size)return
 dragging=false;canvas.style.cursor='grab'
 if(travel<5&&e.type==='pointerup'){
 if(selected.cat){
 const b=canvas.getBoundingClientRect()
 for(let key of selected.areas){
 let pt=nodes[key],[x,y]=project(...pt)
 if(Math.hypot(e.clientX-b.left-x,e.clientY-b.top-y)<16){
 let id=pt[4]||key
 if(data[id])select(id);else explainNode(pt[3])
 break
 }
 }
 }else{let id=hit(e);if(id)select(id,true)}
 }
 paint()
}
canvas.addEventListener('wheel',e=>{e.preventDefault();changeZoom(zoom*Math.exp(-e.deltaY*.0012))},{passive:false})
canvas.onkeydown=e=>{
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
 e.preventDefault();yaw+=e.key==='ArrowLeft'?.15:e.key==='ArrowRight'?-.15:0;pitch+=e.key==='ArrowUp'?-.12:e.key==='ArrowDown'?.12:0;paint()
 }
}
new ResizeObserver(paint).observe(stage)
fetch('motion.bin').then(r=>r.arrayBuffer()).then(buf=>parseModel(buf,quick)).catch(()=>{quick=[]})
fetch('atlas.bin').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(buf=>parseModel(buf)).catch(()=>$('#loading').innerHTML='模型读取失败，请刷新网页重试')
