const el=id=>document.getElementById(id)
function add(parent,tag,text='',click){let e=document.createElement(tag);e.textContent=text;if(click)e.onclick=click;parent.append(e);return e}
const players=[el('sv'),el('dm')], synth=window.speechSynthesis, irina=el('irina')
let voice=null, speaking=null
function clearSpeech(){speaking=null;irina.textContent='▶ Послушать Ирину'}
function stopSpeech(){if(speaking){clearSpeech(); synth.cancel()}}
for(const audio of players)audio.onplay=()=>{
  stopSpeech()
  for(const other of players)if(other!==audio)other.pause()
}
function discoverVoice(){
  voice=synth.getVoices().find(v=>v.localService && /^ru[-_]RU$/i.test(v.lang) && /^Microsoft Irina( |$)/i.test(v.name))
  irina.hidden=!voice
  el('availability').textContent=voice?'Плагин Moodle Read aloud · Русский голос — Ирина.':'Голос Microsoft Irina для Read aloud недоступен в этом браузере. Ниже можно послушать обе записи JET Audio.'
}
if(synth && window.SpeechSynthesisUtterance){
  synth.addEventListener('voiceschanged',discoverVoice)
  discoverVoice()
  irina.onclick=()=>{
    if(speaking)return stopSpeech()
    if(!voice)return
    players.forEach(a=>a.pause())
    const u=new SpeechSynthesisUtterance(Array.from(el('passage').children,p=>p.textContent).join(' '))
    u.voice=voice;u.lang=voice.lang;u.rate=1
    u.onend=()=>{if(speaking===u)clearSpeech()}
    u.onerror=()=>{if(speaking===u){clearSpeech();el('availability').textContent='Браузер не смог воспроизвести голос Ирины. Обе записи JET Audio доступны ниже.'}}
    speaking=u
    irina.textContent='■ Остановить Ирину'
    synth.speak(u)
  }
  window.addEventListener('pagehide',stopSpeech)
}
const controls=[
['Режим чтения',17,70,291,36,'В режиме «Текущая глава» плеер остановится в конце главы. Если выбрать всю книгу, он сам перелистнёт страницу и продолжит чтение.'],
['Предыдущая глава',63,159,34,36,'Вернитесь к предыдущей главе.'],
['−10 с',103,159,34,36,'Пропустили фразу? Вернитесь на 10 секунд назад.'],
['Воспроизведение',143,157,40,40,'Нажмите ▶, чтобы начать слушать. Нажмите ещё раз для паузы.'],
['+10 с',189,159,34,36,'Перемотайте запись на 10 секунд вперёд.'],
['Следующая глава',229,159,34,36,'Перейдите к следующей главе.'],
['Перемотка',17,228,291,27,'Передвиньте ползунок к нужному моменту записи.'],
['Голос',17,269,122,36,'Выберите Светлану или Дмитрия. Оба голоса можно послушать выше.'],
['Скорость',146,269,123,36,'Меняйте темп чтения от 0,75× до 2×.'],
['Стоп',275,269,34,36,'Остановите воспроизведение.'],
['Подсветка',17,314,120,21,'В тексте подсвечивается фрагмент, который вы слышите.'],
['Следовать за чтением',149,314,161,21,'Страница прокручивается вслед за голосом.'],
['Питание',230,14,35,36,'Включите или выключите озвучивание книги.'],
['Свернуть',275,14,34,36,'Сверните панель, чтобы освободить место на экране.']]
function explain(k){for(let btn of el('shot').querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.title===controls[k][0]));el('modes').value=k;el('hint').textContent=controls[k][5]}
controls.forEach(([name,x,y,w,h],k)=>{
const btn=add(el('shot'),'button','',()=>explain(k))
btn.title=name;btn.setAttribute('aria-label',name)
Object.assign(btn.style,{left:x/326*100+'%',top:y/351*100+'%',width:w/326*100+'%',height:h/351*100+'%'})
add(el('modes'),'option',name).value=k})
el('modes').onchange=e=>explain(+e.target.value)
explain(0)
const book=el('book'),original=book.textContent,notes=[],msg=el('msg'),comment=el('comment')
book.style.whiteSpace='pre-line'
let selected=null,style=0,palette=['#c7def5','#e0e7ef','#d6d5f3','#efdae6','transparent']
;['Голубой','Серо-синий','Сиреневый','Розовый','Зачеркнуть'].forEach((name,k)=>{
let b=add(el('colors'),'button',k===4?'З̶а̶ч̶е̶р̶к̶н̶у̶т̶ь̶':'',()=>{style=k;for(let x of el('colors').children)x.style.outline=x===b?'2px solid #172c40':'none'})
b.title=name;b.setAttribute('aria-label',name);if(k<4){b.className='dot';b.style.background=palette[k]}})
el('colors').firstChild.click()
document.addEventListener('selectionchange',()=>{
let s=getSelection();if(!s.rangeCount||s.isCollapsed)return
let r=s.getRangeAt(0);if(!book.contains(r.commonAncestorContainer))return
let p=r.cloneRange();p.selectNodeContents(book);p.setEnd(r.startContainer,r.startOffset)
let a=p.toString().length,b=a+r.toString().length
if(original.slice(a,b).trim()){selected={a,b};msg.textContent='«'+original.slice(a,b)+'»'}})
function render(){
book.replaceChildren();el('list').replaceChildren();let pos=0
for(let n of notes){book.append(original.slice(pos,n.a));let quote=original.slice(n.a,n.b),m=add(book,'span',quote);m.style.background=palette[n.style];if(n.style===4)m.style.textDecoration='line-through';pos=n.b
let d=add(el('list'),'div');d.className='note';m.onclick=()=>focusNote(d)
add(d,'b','«'+quote+'»');add(d,'div',n.text);add(d,'button','К тексту',()=>focusNote(m));add(d,'button','Удалить',()=>{notes.splice(notes.indexOf(n),1);render();msg.textContent='Заметка удалена'})}
book.append(original.slice(pos))}
function focusNote(x){x.scrollIntoView({block:'center'});x.animate([{backgroundColor:'#91b8e3'},{}],1200)}
el('save').onclick=()=>{
if(!selected)return msg.textContent='Сначала выделите слова в книге.'
if(notes.some(n=>n.a<selected.b&&n.b>selected.a))return msg.textContent='Здесь уже есть заметка. Выберите другой фрагмент.'
notes.push({...selected,style,text:comment.value.trim()});notes.sort((x,y)=>x.a-y.a);selected=null;comment.value='';render();msg.textContent='Готово! Нажмите на отмеченный текст, чтобы найти заметку.'}

// Keep the selected text and the note controls together on narrow screens.
const narrow=matchMedia('(max-width: 800px)')
const sheet=document.createElement('dialog')
document.body.append(sheet)
sheet.setAttribute('aria-label','Новая заметка')
const noteCSS=add(document.head,'style',`
#quickNote{position:fixed;z-index:1000;right:5vw;box-shadow:0 3px 14px #172c4040;min-height:44px}
#quickNote[hidden],#notes [hidden]{display:none}
dialog[aria-label="Новая заметка"]{border:0;border-radius:16px;padding:18px;width:min(92vw,440px);max-height:85dvh;color:#172c40;font:16px/1.5 "Noto Sans",system-ui;overflow:auto}
dialog::backdrop{background:#172c404d}
dialog #msg{border-left:3px solid #9db4ca;padding:6px 10px;max-height:16dvh;overflow:auto;margin:0 0 12px}
dialog #save{width:100%;margin-bottom:8px}
dialog .cancelNote{background:#e9eef4;color:#172c40;width:100%}
@media(max-width:800px){#notes .stage{gap:10px}#notes .card h3{margin:12px 0}#notes .card{padding:16px}#notes .card small{display:none}#notes .stage>div:nth-child(2)>h3,#notes .stage>div:nth-child(2)>p:not(#msg){display:none}}
`)
const quick=add(document.body,'button','＋ В заметки',openNote)
quick.id='quickNote'
quick.hidden=true
const formHost=el('save').parentElement
const controlsNote=[el('colors'),comment,el('save'),msg]
const inlineHint=add(book.parentElement,'p','Выделите фразу и нажмите «＋ В заметки».')
inlineHint.className='muted'
book.before(inlineHint)
const cancelNote=add(sheet,'button','Отмена',()=>sheet.close())
cancelNote.className='cancelNote'
function layoutNote(){
  inlineHint.hidden=!narrow.matches
  if(!narrow.matches && sheet.open)sheet.close()
  if(sheet.open)return
  for(const item of controlsNote)item.hidden=narrow.matches && item!==msg
  if(!narrow.matches)quick.hidden=true
  if(narrow.matches && !selected)msg.textContent='Заметки видны только вам до обновления страницы.'
}
function placeQuick(){
  if(!narrow.matches || sheet.open || !selected){quick.hidden=true;return}
  const rect=book.getBoundingClientRect()
  if(rect.bottom<0 || rect.top>innerHeight){quick.hidden=true;return}
  const sel=getSelection()
  const range=sel.rangeCount && !sel.isCollapsed && book.contains(sel.anchorNode)?sel.getRangeAt(0):null
  const area=range?range.getBoundingClientRect():rect
  const y=area.bottom+48
  quick.style.top=(y+64<innerHeight?Math.max(14,y):Math.max(14,area.top-96))+'px'
  quick.hidden=false
}
function openNote(){
  if(selected)msg.textContent='«'+original.slice(selected.a,selected.b)+'»'
  if(!selected || sheet.open)return
  quick.hidden=true
  for(const item of [msg,el('colors'),comment,el('save')]){item.hidden=false;sheet.insertBefore(item,cancelNote)}
  sheet.showModal()
  getSelection().removeAllRanges()
}
sheet.addEventListener('close',()=>{
  for(const item of controlsNote)formHost.insertBefore(item,el('list'))
  selected=null
  comment.value=''
  const status=msg.textContent
  layoutNote()
  if(status.startsWith('Готово!'))msg.textContent=status
})
el('save').addEventListener('click',()=>{if(sheet.open && !selected)sheet.close()})
document.addEventListener('selectionchange',()=>{
  if(sheet.open||!narrow.matches)return
  const sel=getSelection()
  if(sel.isCollapsed || !book.contains(sel.anchorNode)||!book.contains(sel.focusNode)){
    quick.hidden=true
    return
  }
  if(selected){msg.textContent='Заметки видны только вам до обновления страницы.';placeQuick()}
})
quick.addEventListener('pointerdown',e=>{e.preventDefault();if(selected)msg.textContent='«'+original.slice(selected.a,selected.b)+'»'})
document.addEventListener('scroll',()=>{if(!quick.hidden)placeQuick()},{passive:true})
narrow.addEventListener('change',layoutNote)
layoutNote()
