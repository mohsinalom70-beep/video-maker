// ভয়েস, মিউজিক, ভলিউম ও ফোনের TTS
const voice=new Audio(),music=new Audio();music.loop=true;
const au={v:1,m:.35,mOn:true,tts:true};
let fade=1;
let actx=null,dest=null,vGain=null,mGain=null;
function initAudio(){
  if(!actx){
    actx=new (window.AudioContext||window.webkitAudioContext)();dest=actx.createMediaStreamDestination();
    vGain=actx.createGain();mGain=actx.createGain();
    actx.createMediaElementSource(voice).connect(vGain);actx.createMediaElementSource(music).connect(mGain);
    [vGain,mGain].forEach(g=>{g.connect(dest);g.connect(actx.destination)});
  }
  actx.resume();applyVol();
}
function applyVol(){if(vGain){vGain.gain.value=au.v;mGain.gain.value=au.mOn?au.m*fade:0}}
function playAudio(at){
  if(voice.src){voice.currentTime=at;voice.play().catch(()=>{})}
  if(music.src){music.currentTime=music.duration?at%music.duration:0;music.play().catch(()=>{})}
}
function pauseAudio(){voice.pause();music.pause();if(window.speechSynthesis)speechSynthesis.cancel()}
function say(text){
  if(voice.src||!au.tts||!window.speechSynthesis||!text.trim())return;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='bn-BD';u.volume=au.v;speechSynthesis.speak(u);
}
