const $=id=>document.getElementById(id),main=$('main')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const months='January February March April May June July August September October November December'.split(' ')
const now=new Date(),inYear=now.getFullYear()===2027
let page='Home',selectedThread=0,selectedMonth=inYear?now.getMonth():0
let selectedDay=inYear?'2027-'+String(selectedMonth+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0'):'2027-01-01'
let profile,threads,themes,photos,photoAlt,data
function status(s){if($('status'))$('status').textContent=s}
function readingList(){return profile.books.map(([title,books])=>'<h4>'+esc(title)+'</h4><ul>'+books.map(b=>'<li>'+esc(b)+'</li>').join('')+'</ul>').join('')}
function checkProfile(p){
 if(p.photos.length!==5||p.threads.length!==5||p.themes.length!==12||!p.books.length||p.prompts?.length!==14||
 ![p.cover,...p.photos].every(src=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src)))throw Error('Choose the original Companion.json')
 return p
}
function display(p){
 profile=checkProfile(p)
 threads=p.threads.map(t=>t.map(esc));themes=p.themes.map(esc);photos=p.photos;photoAlt=p.photoAlt.map(esc)
 document.documentElement.style.setProperty('--cover','url("'+p.cover+'")')
 $('intro').innerHTML=p.intro.map(t=>'<p>'+esc(t)+'</p>').join('')
 document.querySelector('footer').textContent=p.footer
 $('welcome').hidden=true;$('tools').hidden=false;$('journal').hidden=false
 render()
}
