let api,db,base,version,revision=0,dirty=false,busy=false,other,timer,userId,ready=false
const note=s=>$('notice').textContent=s
const message=s=>$('message').textContent=s
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
const equal=(a,b)=>stable(a)===stable(b)
function merge(original,mine,theirs){
 const out={daily:{},monthly:{},thread:{}}
 function choose(a,b,c){
  if(equal(a,b))return c
  if(equal(a,c)||equal(b,c))return b
  throw Error('Conflict')
 }
 out.ideas=choose(original.ideas,mine.ideas,theirs.ideas)
 for(const group of ['daily','monthly','thread']){
  for(const key of new Set([original,mine,theirs].flatMap(o=>Object.keys(o[group])))){
   const v=choose(original[group][key],mine[group][key],theirs[group][key])
   if(v!==undefined)out[group][key]=v
  }
 }
 return out
}
function openStore(id){
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('unfurling-'+id,1)
 req.onupgradeneeded=()=>req.result.createObjectStore('cache')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>{db=req.result;resolve()}
 })
}
function store(key,value,remove=false){
 return new Promise((resolve,reject)=>{
 const tx=db.transaction('cache',remove||value!==undefined?'readwrite':'readonly')
 const s=tx.objectStore('cache'),r=remove?s.clear():value===undefined?s.get(key):s.put(value,key)
 tx.oncomplete=()=>resolve(r.result);tx.onabort=()=>reject(tx.error)
 })
}
function persist(){return store('state',{data,base,version,dirty})}
function save(){
 const at=++revision;dirty=true;note('Saving…')
 persist().then(()=>{if(at===revision&&dirty)note('Saved on device · waiting to sync')})
 .catch(()=>note('Device save failed. Export a backup now.'))
 later()
}
function later(){clearTimeout(timer);timer=setTimeout(sync,1400)}
async function readRow(name){
 const {data:row,error}=await api.from('unfurling').select('version,body').eq('name',name).single()
 if(error)throw Error('Unable to read your private data. Check your connection, account and SQL setup.')
 return row
}
async function writeRow(name,v,body){
 const {data:row,error}=await api.from('unfurling').update({version:v+1,body}).eq('name',name).eq('version',v).select('version').maybeSingle()
 if(error)throw error
 return row
}
function redraw(){
 const t=document.activeElement,id=t?.id,start=t?.selectionStart,end=t?.selectionEnd
 render()
 if(id&&$(id)?.tagName==='TEXTAREA'){$(id).focus({preventScroll:true});$(id).setSelectionRange(start,end)}
}
async function sync(){
 if(!ready||busy||other)return
 if(!navigator.onLine){note(dirty?'Offline · sync pending':'Offline · device copy');return}
 busy=true
 try{
 const remote=await readRow('writing')
 valid(remote.body)
 if(remote.version!==version){
   let next
   try{next=dirty?merge(base,data,remote.body):remote.body}
   catch{other=remote;$('conflict').hidden=false;note('Conflicting entries · review both copies');window.scrollTo(0,0);return}
   const changed=!equal(next,data)
   base=remote.body;version=remote.version;data=structuredClone(next)
   dirty=!equal(data,base)
   if(changed)redraw()
   await persist()
 }
 if(dirty){
   const at=revision,snapshot=structuredClone(data)
   const row=await writeRow('writing',version,snapshot)
   if(!row){later();return}
   version=row.version;base=snapshot;dirty=revision!==at
   await persist()
 }
 note(dirty?'Changes waiting to sync':'Synced · '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}))
 }catch{note('Sync unavailable · export a backup before signing out')}
 finally{busy=false}
}
function decide(local){
 if(!other||!confirm('This replaces the other copy. Have you exported both?'))return
 base=other.body;version=other.version;other=null;$('conflict').hidden=true
 if(!local){data=structuredClone(base);redraw()}
 save()
}
$('localFile').onclick=()=>exportData()
$('cloudFile').onclick=()=>exportData(other.body,'Cloud')
$('useLocal').onclick=()=>decide(true)
$('useCloud').onclick=()=>decide(false)
$('sync').onclick=sync
$('download').onclick=()=>exportData()
$('retry').onclick=()=>location.reload()
$('logout').onclick=async()=>{
 if(dirty||busy||other){alert('Wait until sync completes or resolve edits first.');return}
 if(!confirm('Remove this device’s saved copy and sign out? Your synced journal stays in Supabase.'))return
 ready=false;$('journal').hidden=true
 await store('',undefined,true)
 localStorage.removeItem(deviceKey)
 const {error}=await api.auth.signOut({scope:'local'})
 if(error){alert('Sign-out failed. Reconnect and try again.')}
 location.reload()
}
function start(p,state){
 data=valid(state.data);base=state.base;version=state.version;dirty=state.dirty
 display(p);ready=true;note('Device copy · checking sync');sync()
}
async function connect(id){
 userId=id
 await openStore(id)
 const state=await store('state'),p=await store('profile')
 if(state&&p){start(p,state);return}
 const template=await readRow('companion')
 if(!template.version){
  $('setup').hidden=false;message('One-time setup. Import your private photos and prompts here.')
  $('file').onchange=async e=>{
   try{
    const p=checkProfile(JSON.parse(await e.target.files[0].text()))
    message('Saving your private companion…')
    if(!await writeRow('companion',0,p))throw Error()
    location.reload()
   }catch(err){console.error(err);message('Import failed. Check Companion.json and your connection, then retry.');$('retry').hidden=false}
  }
  return
 }
 const row=state?null:await readRow('writing')
 await store('profile',checkProfile(template.body))
 const initial=state||{base:row.body,data:structuredClone(row.body),version:row.version,dirty:false}
 await store('state',initial);start(template.body,initial)
}
const deviceKey='unfurling-owner-'+PROJECT_URL
async function boot(){
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(PROJECT_URL)||!PUBLIC_KEY.startsWith('sb_publishable_')){
  message('Setup needed. Add the Supabase project URL and publishable key in config.js.');return
 }
 api=supabase.createClient(PROJECT_URL,PUBLIC_KEY,{auth:{flowType:'pkce',storageKey:'unfurling-'+PROJECT_URL.split('.')[0].slice(8)}})
 const saved=localStorage.getItem(deviceKey)
 if(!navigator.onLine&&saved){await connect(saved);return}
 const {data:{session}}=await api.auth.getSession()
 if(session){
  localStorage.setItem(deviceKey,session.user.id)
  await connect(session.user.id);return
 }
 message('Sign in on a trusted device. A local copy stays available offline until you sign out.')
 $('login').hidden=false;$('google').hidden=!GOOGLE_LOGIN
 $('google').onclick=async()=>{await api.auth.signInWithOAuth({provider:'google',options:{redirectTo:new URL('./',location.href).href}})}
 $('login').onsubmit=async e=>{
  e.preventDefault();message('Signing in…')
  const {error}=await api.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value})
  if(error){message('Could not sign in. Check your details and connection.');return}
  location.reload()
 }
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>message('Offline launch unavailable.'))
window.addEventListener('online',sync);window.addEventListener('offline',sync)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
setInterval(()=>{if(!document.hidden)sync()},60000)
boot().catch(e=>{message(e.message||'Could not open the journal.');$('retry').hidden=false})
