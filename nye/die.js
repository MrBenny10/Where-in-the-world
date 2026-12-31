let rollResult
const alphabet='ABCDEFGHIJKLMNOPRSTW'
// Build the 20 equilateral triangles of a regular icosahedron.
const phi=(1+Math.sqrt(5))/2, vertices=[], faces=[]
for(const a of [-1,1])for(const b of [-phi,phi])vertices.push([0,a,b],[a,b,0],[b,0,a])
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const unit=a=>a.map(x=>x/Math.hypot(...a))
const adjacent=(a,b)=>Math.abs(dot(a,b)-phi)<1e-6
for(const [i,a] of vertices.entries())for(const [j,b] of vertices.entries()){
 if(j<=i||!adjacent(a,b))continue
 for(const c of vertices.slice(j+1))if(adjacent(a,c)&&adjacent(b,c))faces.push([a,b,c])
}
// Set the landing face parallel to the screen with its apex up.
const [A,B,C]=faces[0]
const basis=[unit(B.map((v,i)=>v-C[i])),unit(A.map((v,i)=>B[i]+C[i]-2*v)),unit(A.map((v,i)=>v+B[i]+C[i]))]
const mesh=faces.map(f=>f.map(v=>basis.map(axis=>dot(axis,v))))
function clack(){
 if(!audio)return
 const buffer=audio.createBuffer(1,2400,48000), samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=(Math.random()-.5)*Math.exp(-i/320)
 const src=audio.createBufferSource()
 src.buffer=buffer;src.connect(audio.destination);src.start()
}
function roll(result=alphabet[Math.floor(Math.random()*20)]){
 rollResult=result;mode='rolling';mix.disabled=true
 const controls=[go,duration,$('#teams'),$('#rules')]
 controls.forEach(b=>b.disabled=true)
 go.textContent='Rolling…'
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=720
 canvas.style.cssText='position:fixed;inset:0;margin:auto;width:58vmin;height:58vmin;box-shadow:0 0 0 150vmax #100920bc;background:#100920bc;pointer-events:none'
 document.body.append(canvas)
 const ctx=canvas.getContext('2d')
 ctx.translate(360,360)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const start=performance.now(), impacts=[.48,.78,.93,1]
 function frame(now){
  const t=Math.max(0,Math.min(1,(now-start)/(reduced?350:1950)))
  const spin=reduced?0:Math.pow(1-t,1.35)*Math.PI
  const u=Math.cos(spin*4),v=Math.sin(spin*4),w=Math.cos(spin*2),h=Math.sin(spin*2)
  ctx.clearRect(-360,-360,720,720)
  ctx.save()
  const end=impacts[0],begin=[.93,.78,.48,0][impacts.length-1]
  if(!reduced)ctx.translate(-120*(1-t)**2,-1800*Math.max(0,(t-begin)*(end-t)))
  for(const [i,f] of mesh.entries()){
   const pts=f.map(([x,y,z])=>[x*u-z*v,y*w-(x*v+z*u)*h,y*h+(x*v+z*u)*w])
   const [x,y,z]=[0,1,2].map(k=>pts.reduce((s,p)=>s+p[k]/3,0))
   if(z<=0)continue
   ctx.beginPath()
   for(const p of pts)ctx.lineTo(p[0]*161,p[1]*161)
   ctx.closePath()
   ctx.fillStyle=i===0?'#ffcf6a':'hsl(263,52%,'+(32+z*13-y*7)+'%)'
   ctx.fill();ctx.strokeStyle='#fff2ca';ctx.lineWidth=4;ctx.stroke()
   ctx.save();ctx.clip()
   const [a,b,c]=pts
   ctx.transform((b[0]-c[0])/2,(b[1]-c[1])/2,(x-a[0])*.866,(y-a[1])*.866,x*161,y*161)
   ctx.fillStyle=i?'white':'#211531';ctx.font='900 134px Arial';ctx.textAlign='center'
   ctx.fillText(alphabet[(alphabet.indexOf(result)+i)%20],0,41)
   ctx.restore()
  }
  ctx.restore()
  while(impacts.length&&t>=impacts[0]){if(!reduced||impacts[0]===1)clack();impacts.shift()}
  if(t<1)return requestAnimationFrame(frame)
  $('#letter').textContent=result
  controls.forEach(b=>b.disabled=false)
  startClock();save()
  canvas.style.transition='opacity .22s .24s';canvas.style.opacity=0
  setTimeout(()=>canvas.remove(),500)
 }
 requestAnimationFrame(frame)
}
