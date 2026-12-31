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
 '<ellipse cx="115" cy="66" rx="57" ry="26" fill="#de5021"/>'+dots(64,115,66,52,22,6,'#ff9344')+
 Array.from({length:8},(_,i)=>'<path d="M'+(38+i*4)+' '+(72+i*3)+'q17 27 61 12" stroke="'+(i%2?'#37601b':'#74a836')+'" stroke-width="6" stroke-linecap="round" fill="none"/>').join('')+
 '<g fill="#efb34d" stroke="#97431c" stroke-width="2"><rect x="125" y="96" width="64" height="22" rx="10" transform="rotate(-32 125 96)"/><rect x="132" y="120" width="64" height="22" rx="10" transform="rotate(-32 132 120)"/><path d="M70 111l32 6-14 20-30-10ZM106 109l19 13-13 17-15-9Z"/></g>'
 ]
 return '<svg class="mini" viewBox="0 0 236 168" aria-hidden="true"><ellipse cx="118" cy="97" rx="113" ry="69" fill="#eac993"/><ellipse cx="118" cy="91" rx="113" ry="69" fill="#fffefa" stroke="#202752" stroke-width="3"/>'+dots(180,118,91,108,65,2.4,'#202752')+meals[dish]+'</svg>'
}
