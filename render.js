// ছবি, motion, overlay ও subtitle আঁকা
const W=1280,H=720,$=id=>document.getElementById(id),C=$('c'),X=C.getContext('2d');
const FONT='"Noto Sans Bengali","Hind Siliguri","Kalpurush",sans-serif';
const LOOKS={info:{tint:'rgba(20,60,120,.10)'},story:{tint:'rgba(140,90,30,.16)'},horror:{tint:'rgba(60,0,0,.22)'}};
const MOTIONS=['zoomin','zoomout','panleft','panright'];
let scenes=[],t=0;
const sub={on:true,x:50,y:90,size:34};
const total=()=>scenes.reduce((a,s)=>a+s.dur,0);
const rr=(x,y,w,h,r)=>{X.beginPath();X.roundRect?X.roundRect(x,y,w,h,r):X.rect(x,y,w,h)};
function wrap(txt,maxW){const w=txt.split(/\s+/),o=[];let l='';for(const x of w){const q=l?l+' '+x:x;if(X.measureText(q).width>maxW&&l){o.push(l);l=x}else l=q}if(l)o.push(l);return o}
function chunk(s){
  if(s._k===s.narr)return s._c;
  const w=s.narr.split(/\s+/).filter(Boolean),o=[];let l='';
  for(const x of w){if(l&&(l+' '+x).length>62){o.push(l);l=x}else l=l?l+' '+x:x}
  if(l)o.push(l);const L=o.map(x=>x.length),S=L.reduce((a,b)=>a+b,0)||1;let c=0;s._cw=L.map(x=>(c+=x)/S);s._k=s.narr;s._c=o;return o;
}
function cover(img,z,px,py){const r=Math.max(W/img.width,H/img.height)*z,w=img.width*r,h=img.height*r;X.drawImage(img,(W-w)/2+px*(w-W)/2,(H-h)/2+py*(h-H)/2,w,h)}
function sceneAt(){let a=0;for(let i=0;i<scenes.length;i++){if(t<a+scenes[i].dur)return[i,t-a];a+=scenes[i].dur}const i=scenes.length-1;return[i,scenes[i].dur]}
function drawSub(s,lt){
  if(!sub.on||!s.narr.trim())return;
  const ch=chunk(s);if(!ch.length)return;
  const r=lt/s.dur;let i=s._cw.findIndex(v=>r<=v);if(i<0)i=ch.length-1;
  X.font=`600 ${sub.size}px ${FONT}`;X.textAlign='center';X.textBaseline='middle';
  const lh=sub.size*1.35,lines=wrap(ch[i],W-200),bh=lines.length*lh+18,mw=Math.max(...lines.map(l=>X.measureText(l).width))+44;
  const cx=Math.min(W-mw/2-10,Math.max(mw/2+10,sub.x/100*W)),cy=Math.min(H-bh/2-10,Math.max(bh/2+10,sub.y/100*H));
  X.fillStyle='rgba(0,0,0,.6)';rr(cx-mw/2,cy-bh/2,mw,bh,12);X.fill();
  X.fillStyle='#fff';lines.forEach((l,j)=>X.fillText(l,cx,cy-bh/2+9+lh/2+j*lh));
}
function draw(){
  if(t<0)t=0;
  X.fillStyle='#000';X.fillRect(0,0,W,H);
  if(!scenes.length){X.fillStyle='#97a0b5';X.font=`32px ${FONT}`;X.textAlign='center';X.fillText('scene যোগ করুন',W/2,H/2);return}
  const [i,lt]=sceneAt(),s=scenes[i],u=Math.min(1,lt/s.dur),look=LOOKS[s.look]||LOOKS.info;
  let z=1.12,px=0;
  if(s.motion==='zoomin')z=1.05+.2*u;
  if(s.motion==='zoomout')z=1.25-.2*u;
  if(s.motion==='panleft'){z=1.2;px=.8-1.6*u}
  if(s.motion==='panright'){z=1.2;px=-.8+1.6*u}
  if(s.img)cover(s.img,z,px,0);
  else{
    const g=X.createLinearGradient(0,0,W,H);g.addColorStop(0,'#1c2333');g.addColorStop(1,'#0b0f18');X.fillStyle=g;X.fillRect(0,0,W,H);
    X.fillStyle='#8fa0bd';X.font=`28px ${FONT}`;X.textAlign='center';X.textBaseline='middle';
    wrap('ছবি যোগ করুন: '+(s.image||''),W-300).forEach((l,k)=>X.fillText(l,W/2,H/2-30+k*40));
  }
  X.fillStyle=look.tint;X.fillRect(0,0,W,H);
  const vg=X.createRadialGradient(W/2,H/2,H*.4,W/2,H/2,H*.95);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');X.fillStyle=vg;X.fillRect(0,0,W,H);
  if(s.look==='horror'&&Math.sin(t*23)>.96){X.fillStyle='rgba(0,0,0,.35)';X.fillRect(0,0,W,H)}
  drawSub(s,lt);
  const f=Math.max(0,1-lt/.4,1-(s.dur-lt)/.4);
  if(f>0){X.fillStyle='rgba(0,0,0,'+f+')';X.fillRect(0,0,W,H)}
  $('bar').firstChild.style.width=(total()?Math.min(100,t/total()*100):0)+'%';
}
