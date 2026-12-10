// সংযোগ, scene তালিকা, চালানো ও export
let playing=false,last=0,rec=null,chunks=[],cur=-1;
const showErr=e=>{const b=$('err');b.style.display='block';b.textContent='ত্রুটি: '+(e&&e.message||e)};
const safe=()=>{try{draw()}catch(e){playing=false;$('play').textContent='চালান';showErr(e)}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>({narr:String(s.narration||s.narr||s.sub||''),image:String(s.image||''),kw:String(s.kw||s.keywords||''),
  dur:Math.max(2,Math.min(20,+s.dur||6)),motion:MOTIONS.includes(s.motion)?s.motion:'zoomin',look:$('look').value,img:null,url:'',tr:(s.tr&&typeof s.tr==='object'&&!Array.isArray(s.tr))?Object.fromEntries(Object.entries(s.tr).map(([k,v])=>[k,String(v)])):{}});
function autoFit(){
  const V=voice.duration;if(!voice.src||!V||!isFinite(V)||!scenes.length)return false;
  const L=scenes.map(s=>Math.max(8,s.narr.length)),S=L.reduce((a,b)=>a+b,0);
  scenes.forEach((s,i)=>s.dur=Math.round(V*L[i]/S*10)/10);scenes[scenes.length-1].dur+=1;return true;
}
const sync=()=>{autoFit();refresh()};
let wl=null;
async function keepAwake(){try{if(navigator.wakeLock)wl=await navigator.wakeLock.request('screen')}catch(_){}}
function releaseAwake(){try{wl&&wl.release()}catch(_){}wl=null}
function parse(txt){
  const a=txt.indexOf('{'),b=txt.lastIndexOf('}'),a2=txt.indexOf('['),b2=txt.lastIndexOf(']');let o;
  try{o=JSON.parse(txt.slice(a,b+1))}catch(_){try{o=JSON.parse(txt.slice(a2,b2+1))}catch(e){return null}}
  const arr=Array.isArray(o)?o:o.scenes;return Array.isArray(arr)?arr:null;
}
$('mk').onclick=()=>{
  const topic=$('topic').value.trim();if(!topic){alert('আগে বিষয় বা স্ক্রিপ্ট লিখুন');return}
  const ps=buildPrompts(topic,$('look').value,+$('mins').value||6,Math.max(1,+$('parts').value||6),[...document.querySelectorAll('#plangs input:checked')].map(i=>i.value));$('pl').innerHTML='';
  ps.forEach((p,i)=>{const d=document.createElement('div');d.className='row';d.innerHTML=`<button class="g">অংশ ${i+1} কপি করুন</button>`;
    d.firstChild.onclick=async e=>{if(await copyText(p))e.target.textContent='কপি হয়েছে ✓';else prompt('কপি করুন',p)};$('pl').appendChild(d)});
};
$('add').onclick=()=>{if(tryTr($('js').value)){$('js').value='';refresh();return}const arr=parse($('js').value);if(!arr){alert('JSON ঠিক নেই। Claude-এর পুরো উত্তরটা paste করুন।');return}arr.forEach(s=>scenes.push(norm(s)));$('js').value='';sync()};
$('demo').onclick=()=>{[['দূরে অন্ধকার রেললাইনে একটা ট্রেনের বাতি দেখা যাচ্ছে।','রাতের রেললাইনে দূর থেকে আসা ট্রেনের আলো'],['ট্রেনটা কাছে এলে বুঝলাম, এটা সেই ট্রেন যা চল্লিশ বছর আগে ব্রিজ ভেঙে পানিতে পড়েছিল।','পুরোনো মরচে ধরা ট্রেন স্টেশনে এসে থেমেছে']].forEach(x=>scenes.push(norm({narration:x[0],image:x[1],dur:6})));refresh()};
$('clr').onclick=()=>{if(confirm('সব scene মুছবেন?')){stop();scenes=[];t=0;refresh()}};
function refresh(){
  const L=$('list');L.innerHTML='';
  scenes.forEach((s,i)=>{
    const d=document.createElement('div');d.className='sc';
    d.innerHTML=`${s.url?`<img src="${s.url}" alt="">`:''}<small>ছবি: ${esc(s.image)} ${s.kw?'· '+esc(s.kw):''}</small>
<input data-k="img" type="file" accept="image/*">
<div class="row"><select data-k="motion">${MOTIONS.map(m=>`<option ${m==s.motion?'selected':''}>${m}</option>`).join('')}</select><input data-k="dur" type="number" min="2" max="20" value="${s.dur}"><button class="g" data-k="del">মুছুন</button></div>
<textarea data-k="narr">${esc(s.narr)}</textarea>`;
    const q=k=>d.querySelector('[data-k='+k+']');
    q('img').onchange=e=>{const f=e.target.files[0];if(!f)return;s.url=URL.createObjectURL(f);const im=new Image();im.onload=()=>{s.img=im;refresh()};im.src=s.url};
    q('motion').onchange=e=>s.motion=e.target.value;q('dur').onchange=e=>{s.dur=Math.max(2,+e.target.value||6);upd()};
    q('narr').oninput=e=>{s.narr=e.target.value;upd()};q('narr').onchange=()=>sync();q('del').onclick=()=>{scenes.splice(i,1);sync()};
    L.appendChild(d);
  });upd();safe();
}
function upd(){buildScript();langNote();const T=total();$('info').textContent=`${scenes.length}টা scene · ${Math.floor(T/60)} মিনিট ${Math.round(T%60)} সেকেন্ড`}
function loop(){
  if(!playing)return;
  const n=performance.now();t+=Math.min(.1,Math.max(0,(n-last)/1000));last=n;
  if(t>=total()){t=total();stop();safe();if(rec)setTimeout(()=>rec&&rec.stop(),400);return}
  const [i]=sceneAt();if(i!==cur){cur=i;say(scenes[i].narr)}
  fade=Math.max(0,Math.min(1,t,(total()-t)/3));applyVol();
  if(rec)$('rec').textContent='export হচ্ছে… '+Math.round(t/total()*100)+'%';
  safe();if(playing)requestAnimationFrame(loop);
}
function start(){if(!scenes.length){alert('আগে scene যোগ করুন');return}initAudio();if(t>=total())t=0;playing=true;last=performance.now();cur=-1;$('play').textContent='থামান';playAudio(t);requestAnimationFrame(loop)}
function stop(){playing=false;$('play').textContent='চালান';pauseAudio()}
$('play').onclick=()=>playing?stop():start();
$('rst').onclick=()=>{stop();t=0;safe()};
$('vf').onchange=e=>{const f=e.target.files[0];if(f)voice.src=URL.createObjectURL(f)};
voice.onloadedmetadata=()=>{$('vst').textContent='✓ ভয়েস লোড হয়েছে ('+mmss(voice.duration)+')';if(autoFit())refresh()};
$('mf').onchange=e=>{const f=e.target.files[0];if(f)music.src=URL.createObjectURL(f)};
$('vv').oninput=e=>{au.v=e.target.value/100;applyVol()};$('mv').oninput=e=>{au.m=e.target.value/100;applyVol()};
$('mon').onchange=e=>{au.mOn=e.target.checked;applyVol()};$('tts').onchange=e=>au.tts=e.target.checked;
$('son').onchange=e=>{sub.on=e.target.checked;safe()};$('sx').oninput=e=>{sub.x=+e.target.value;safe()};
$('sy').oninput=e=>{sub.y=+e.target.value;safe()};$('ss').oninput=e=>{sub.size=+e.target.value;safe()};
async function saveNative(blob,name,mime){
  try{
    if(!Android.begin(name,mime))throw new Error('ফাইল খোলা যায়নি');
    const SZ=1<<20;
    for(let o=0;o<blob.size;o+=SZ){
      const b64=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result.split(',')[1]);fr.readAsDataURL(blob.slice(o,o+SZ))});
      if(!Android.chunk(b64))throw new Error('সেভ করা যায়নি');
    }
    Android.finish();
  }catch(e){showErr(e)}
}
$('rec').onclick=()=>{
  if(rec)return;if(!scenes.length){alert('আগে scene যোগ করুন');return}
  if(!window.MediaRecorder){alert('এই ব্রাউজারে export চলবে না');return}
  if(!voice.src&&!confirm('ভয়েস MP3 নেই। ফোনের TTS ভিডিওতে রেকর্ড হবে না। তবুও চালাবেন?'))return;
  initAudio();
  const tracks=[...C.captureStream(30).getVideoTracks(),...dest.stream.getAudioTracks()];
  const mt=($('fmt').value==='mp4'?['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm']:['video/webm;codecs=vp9','video/webm','video/mp4']).find(m=>MediaRecorder.isTypeSupported(m))||'';
  chunks=[];rec=new MediaRecorder(new MediaStream(tracks),{mimeType:mt,videoBitsPerSecond:6e6});
  rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  rec.onstop=async()=>{
    const mime=rec.mimeType||'video/webm',ext=mime.includes('mp4')?'mp4':'webm',blob=new Blob(chunks,{type:mime}),name='video-'+Date.now()+'.'+ext;
    rec=null;releaseAwake();$('rec').textContent='ভিডিও তৈরি করে সেভ করুন';
    if(window.Android&&Android.begin){await saveNative(blob,name,mime.split(';')[0])}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();alert('ভিডিও ডাউনলোড হয়েছে। ফোনের Downloads ফোল্ডার বা গ্যালারিতে দেখুন।')}
  };
  t=0;rec.start(1000);$('rec').textContent='export হচ্ছে… 0%';keepAwake();start();
};
$('cp').onclick=async()=>{if(await copyText($('scr').value))$('cp').textContent='কপি হয়েছে ✓';else{$('scr').select();document.execCommand('copy')}};
$('auto').onclick=()=>{
  if(!voice.src){alert('আগে ভয়েস MP3 দিন');return}
  if(!autoFit()){alert('scene নেই, অথবা ভয়েস এখনো লোড হয়নি');return}
  refresh();
};

// ---- script, ভাষা, ট্যাপ করে মেলান ----
async function copyText(t){
  try{if(window.Android&&Android.copy)return Android.copy(t);await navigator.clipboard.writeText(t);return true}catch(_){return false}
}
const CARTESIA_URL='https://cartesia.ai';
$('cart').onclick=async()=>{
  if(!scenes.length){alert('আগে scene যোগ করুন');return}
  buildScript();const ok=await copyText($('scr').value);
  $('cart').textContent=ok?'script কপি হয়েছে ✓ সাইট খুলছে…':'সাইট খুলছে…';
  setTimeout(()=>{$('cart').textContent='Cartesia AI-তে গিয়ে ভয়েস তৈরি করুন ↗'},3000);
  if(window.Android&&Android.openUrl)Android.openUrl(CARTESIA_URL);else window.open(CARTESIA_URL,'_blank');
};
const mmss=x=>{x=Math.round(x||0);return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')};
function buildScript(){
  const m=$('smode').value,sep=m==='para'?'\n\n':m==='line'?'\n':' ';
  const txt=scenes.map(s=>s.narr.trim()).filter(Boolean).join(sep);
  $('scr').value=txt;$('scnt').textContent=[...txt].length+' অক্ষর';
}
$('smode').onchange=buildScript;$('regen').onclick=buildScript;
$('txt').onclick=()=>{
  if(window.Android){alert('অ্যাপে "script কপি করুন" বোতাম ব্যবহার করুন');return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('scr').value],{type:'text/plain'}));a.download='script.txt';a.click();
};
$('slang').innerHTML=Object.entries(LANGS).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
$('plangs').innerHTML=Object.entries(LANGS).filter(([k])=>k!=='bn').map(([k,v])=>`<label class="chk"><input type="checkbox" value="${k}"> ${v[0]}</label>`).join('');
function langNote(){
  const l=sub.lang;if(l==='bn'){$('lmsg').textContent='';return}
  const miss=scenes.filter(s=>!(s.tr&&s.tr[l])).length;
  $('lmsg').textContent=miss?`${miss}টা scene-এ ${LANGS[l][0]} অনুবাদ নেই, সেখানে বাংলা দেখাবে।`:'';
}
$('slang').onchange=e=>{sub.lang=e.target.value;langNote();safe()};
$('trp').onclick=async()=>{
  const l=sub.lang;if(l==='bn'||!scenes.length){alert('আগে scene যোগ করুন এবং বাংলা ছাড়া একটা ভাষা বেছে নিন');return}
  const p=`নিচের ${scenes.length}টা লাইন ${LANGS[l][1]} ভাষায় অনুবাদ করো। লাইনের সংখ্যা ও ক্রম হুবহু একই রাখো, কোনো লাইন বাদ বা জোড়া দিও না।\nশুধু JSON দাও, আর কিছু না:\n{"lang":"${l}","lines":["অনুবাদ ১","অনুবাদ ২"]}\n\nলাইন:\n`+scenes.map((s,i)=>(i+1)+'. '+s.narr).join('\n');
  if(await copyText(p))$('trp').textContent='কপি হয়েছে ✓';else prompt('কপি করুন',p)
};
function tryTr(txt){
  const a=txt.indexOf('{'),b=txt.lastIndexOf('}');if(a<0||b<a)return false;
  try{const o=JSON.parse(txt.slice(a,b+1));
    if(o&&o.lang&&Array.isArray(o.lines)){
      o.lines.forEach((t,i)=>{if(scenes[i]){scenes[i].tr=scenes[i].tr||{};scenes[i].tr[o.lang]=String(t)}});
      if(LANGS[o.lang]){sub.lang=o.lang;$('slang').value=o.lang}return true;
    }
  }catch(_){}
  return false;
}
let tapOn=false,tapT=[];
function tapMsg(){const i=tapT.length;$('tapinfo').textContent='চলছে: লাইন '+i+'/'+scenes.length+(i<scenes.length?' · পরের লাইন শুরু হলেই বোতাম চাপুন → '+scenes[i].narr.slice(0,40):'')}
function endTap(ok){
  tapOn=false;voice.pause();$('tap').textContent='ট্যাপ করে মেলান';$('tapinfo').textContent='';
  if(ok){const V=voice.duration;scenes.forEach((s,i)=>{if(i>=tapT.length)return;const e=i+1<tapT.length?tapT[i+1]:V;s.dur=Math.max(1,Math.round((e-tapT[i])*10)/10)});if(tapT.length>=scenes.length)scenes[scenes.length-1].dur+=1;refresh()}
}
$('tap').onclick=()=>{
  if(tapOn){tapT.push(voice.currentTime);if(tapT.length>=scenes.length)endTap(true);else tapMsg();return}
  if(!voice.src||!isFinite(voice.duration)){alert('আগে ভয়েস MP3 দিন');return}
  if(scenes.length<2){alert('কমপক্ষে ২টা scene লাগবে');return}
  stop();initAudio();tapOn=true;tapT=[0];voice.currentTime=0;voice.play().catch(()=>{});
  $('tap').textContent='পরের লাইন শুরু ▶ (চাপুন)';tapMsg();
};
voice.onended=()=>{if(tapOn)endTap(true)};
refresh();
