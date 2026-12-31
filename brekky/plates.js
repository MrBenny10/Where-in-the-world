// The blue-speckled plates from our Saturday breakfasts.
function plate(dish) {
 let seed=5
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function dots(n,x,y,w,h,r,fill){
  let marks=''
  for(let i=0;i<n;i++){
   const angle=rand()*Math.PI*2, d=Math.sqrt(rand())
   marks+='<circle cx="'+(x+Math.cos(angle)*w*d)+'" cy="'+(y+Math.sin(angle)*h*d)+'" r="'+(rand()*r+.6)+'" fill="'+fill+'"/>'
  }
  return marks
 }
 const meals=[
 '<g stroke="#71351a" stroke-width="2"><ellipse cx="106" cy="112" rx="60" ry="28" fill="#b55c26"/><ellipse cx="106" cy="102" rx="60" ry="28" fill="#ffce76"/>'+dots(44,106,102,55,24,2,'#ac5928')+'<rect x="59" y="74" width="93" height="38" rx="18" fill="#ef9225"/><rect x="65" y="55" width="83" height="39" rx="19" fill="#974424"/><path fill="#fffdf3" d="M56 59Q57 21 99 23Q149 12 158 54C166 90 53 90 56 59Z"/><ellipse cx="98" cy="46" rx="23" ry="17" fill="#ffbe24"/></g>'+dots(19,104,51,43,20,1,'#482a1d'),
 dots(105,110,93,65,35,12,'#f9a812')+dots(85,109,88,64,32,10,'#ffdb61')+dots(30,109,88,63,29,1,'#482a1d')+'<path d="M93 81l8 3 2-7 6 6 5-6q-8 26-21 4Z" fill="white" stroke="#9e5534" stroke-width="2"/>',
 waffle(74,94,-3)+waffle(153,81,35)
 ]
 return '<svg class="mini" viewBox="0 0 236 168" aria-hidden="true"><ellipse cx="118" cy="97" rx="113" ry="69" fill="#eac993"/><ellipse cx="118" cy="91" rx="113" ry="69" fill="#fffefa" stroke="#202752" stroke-width="3"/>'+dots(180,118,91,108,65,2.4,'#202752')+meals[dish]+'</svg>'
}

function waffle(x,y,angle){
 const grid=Array.from({length:25},(_,i)=>
  '<rect x="'+(i%5*17-40)+'" y="'+(Math.floor(i/5)*17-40)+'" width="12" height="12" rx="3" fill="#b55b22"/>'
 ).join('')
 const berries=[[-16,-8],[6,-15],[13,7],[-8,10]].map(([a,b])=>
  '<g transform="translate('+a+' '+b+')" fill="#df2447" stroke="#a01737">'+
  [[0,-6],[-5,-3],[5,-3],[-4,3],[4,3],[0,7],[0,0]].map(([u,v])=>
   '<circle cx="'+u+'" cy="'+v+'" r="4"/>').join('')+'</g>'
 ).join('')
 return '<g transform="translate('+x+' '+y+') rotate('+angle+')">'+
  '<rect x="-45" y="-45" width="90" height="90" rx="8" fill="#ffb747" stroke="#823516" stroke-width="3"/>'+grid+
  '<path fill="#fffdf3" d="M-30 0Q-39-22-15-23Q0-39 14-24Q37-25 29-3Q37 19 15 19Q7 36-10 23Q-35 25-30 0"/>'+
  '<path d="M-28-18L22-10L-24 5L28 17" stroke="#efa62b" stroke-width="4" opacity=".65" fill="none"/>'+berries+'</g>'
}
