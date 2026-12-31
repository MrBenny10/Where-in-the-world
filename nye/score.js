const panel=document.createElement('dialog'), key='midnightMix1'
panel.id='panel'
document.body.append(panel)
let players=[], final=false
const total=p=>p.scores.reduce((a,b)=>a+b,0)
function save(){
 try{
  localStorage.setItem(key,JSON.stringify({rollResult,players,n,mode,secs,left,deadline,letters,decks,previous,letter:$('#letter').textContent,final}))
 }catch{$('#teams').textContent='Scores · save failed'}
}
document.addEventListener('click',save)
function board(setup=false){
 if(mode==='running')pause()
 const edit=setup && n===1 && mode==='ready'
 const scoring=mode==='score'&&!final
 panel.innerHTML='<header>✳ Midnight Mix<button id="close">Close</button></header><strong></strong><p></p><ol></ol><footer></footer>'
 const list=panel.querySelector('ol'),foot=panel.querySelector('footer')
 $('#close').onclick=()=>panel.close()
 panel.querySelector('strong').textContent=edit?'Players or teams':final?'🏆 Final standings':scoring?'Round '+n+' scores':'Leaderboard'
 panel.querySelector('p').textContent=edit?'Add one name at a time, or separate names with commas.':scoring?'Enter totals (0–10). #8 vote winner gets +2. Tied winners get +1 each. Gold shows the running total.':''
 if(edit){
  panel.onclose=()=>{panel.onclose=null;$('#rules').click()}
  list.insertAdjacentHTML('beforebegin','<form><input placeholder="Player or team name" aria-label="Player or team name" required><button>Add</button></form>')
  const field=$('form input')
  $('form').onsubmit=e=>{
   e.preventDefault()
   for(let name of field.value.split(',').map(x=>x.trim())){
    if(name&&!players.some(p=>p.name.toLowerCase()===name.toLowerCase()))players.push({name,scores:Array(5).fill(0)})
   }
   board(true);$('form input').focus();$('ol').scrollTop=99999;save()
  }
 }
 const order=[...players]
 if(!edit&&!scoring)order.sort((a,b)=>total(b)-total(a))
 for(const p of order){
  const row=document.createElement('li'),rank=order.findIndex(q=>total(q)===total(p))+1
  list.append(row)
  row.innerHTML='<span></span>'
  row.firstChild.textContent=(edit||scoring?'':(['','🥇','🥈','🥉'][rank]||rank+'.')+' ')+p.name
  if(edit){
   row.insertAdjacentHTML('beforeend','<button aria-label="Remove">×</button>')
   row.lastChild.onclick=()=>{players.splice(players.indexOf(p),1);board(true)}
   continue
  }
  if(scoring){
   row.insertAdjacentHTML('beforeend','<button>−</button><input inputmode="numeric" maxlength="2"><button>+</button>')
   const field=row.querySelector('input')
   field.setAttribute('aria-label',p.name+' round score')
   field.value=p.scores[n-1]
   field.onfocus=()=>field.select()
   function change(v){
    field.value=p.scores[n-1]=Math.max(0,Math.min(10,parseInt(v)||0))
    row.lastChild.textContent=total(p);save()
   }
   field.oninput=()=>change(field.value)
   field.previousSibling.onclick=()=>change(+field.value-1)
   field.nextSibling.onclick=()=>change(+field.value+1)
  }
  row.insertAdjacentHTML('beforeend','<b>'+total(p)+'</b>')
 }
 function action(label,fn){
  const btn=document.createElement('button')
  btn.textContent=label;btn.onclick=fn;foot.append(btn)
 }
 if(edit){
  action(players.length?'How to play →':'Play without scores',()=>{
   if($('form input').value.trim())$('form').requestSubmit()
   panel.close()
  })
 }else{
  action('New game',()=>{
   if(confirm('Clear scores and keep the names?')){
    final=false;n=1;letters=[];decks=originals.map(a=>a.slice())
    players.forEach(p=>p.scores.fill(0));ready();board(true)
   }
  })
  if(scoring){
   action('View categories',()=>panel.close())
   action(n===5?'Reveal winners':'Next round →',()=>{
    if(n===5){final=true;board();celebrate()}
    else{n++;ready();panel.close()}
   })
  }else if(final)action('Edit last round',()=>{final=false;board()})
  else action(n===1&&mode==='ready'?'Edit names':'Back to game',()=>n===1&&mode==='ready'?board(true):panel.close())
 }
 if(!panel.open)panel.showModal()
}
function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 for(let i=0;i<70;i++){
  const bit=document.createElement('em')
  bit.style.cssText='left:'+Math.random()*100+'vw;background:'+['#ffce66','#96f4d0','#ff9dda'][i%3]+';animation-delay:'+Math.random()+'s'
  panel.append(bit);bit.onanimationend=()=>bit.remove()
 }
}
$('#teams').onclick=()=>board(n===1&&mode==='ready')
let data
try{data=JSON.parse(localStorage.getItem(key))}catch{}
if(data){
 ;({players,n,secs,letters,decks,previous,final}=data)
 ready(true)
 $('#letter').textContent=data.letter
 if(data.mode==='rolling')roll(data.rollResult)
 else if(data.mode!=='ready'){
  mix.disabled=true
  left=data.mode==='running'?Math.ceil((data.deadline-Date.now())/1000):data.left
  if(data.mode==='score'||left<=0){stop(true);if(players.length)board()}
  else{show();pause();$('#hint').textContent='Write 8 answers';if(data.mode==='running')go.click()}
 }else if(n===1)board(true)
}else{ready();board(true)}
