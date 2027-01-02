'use strict';

/* ── mobile menu ── */
const tog=document.getElementById('tog'), nav=document.getElementById('nav'), hdr=document.getElementById('hdr');

function setMenu(open){
  nav.classList.toggle('open',open);
  tog.setAttribute('aria-expanded',String(open));
  tog.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu');
}
if(tog){
  tog.addEventListener('click',()=>setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click',e=>{ if(e.target.closest('a')) setMenu(false); });
  document.addEventListener('pointerdown',e=>{ if(!hdr.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && nav.classList.contains('open')){ setMenu(false); tog.focus(); }
  });
}

/* section links scroll without leaving #name in the address bar */
function goTo(id){
  const t=document.getElementById(id);
  if(!t) return false;
  if(!t.hasAttribute('tabindex')) t.setAttribute('tabindex','-1');
  t.focus({preventScroll:true});
  t.scrollIntoView();
  return true;
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href*="#"]');
  if(!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target==='_blank') return;
  if(a.origin===location.origin && a.pathname===location.pathname && goTo(a.hash.slice(1))) e.preventDefault();
});
/* arriving from another page with /#about: land on the section, then tidy the address */
addEventListener('load',()=>{
  if(goTo(location.hash.slice(1))) history.replaceState(history.state,'',location.pathname+location.search);
});

/* services dropdown: CSS handles hover, this adds click, touch and keyboard */
document.querySelectorAll('.drop').forEach(drop=>{
  const btn=drop.querySelector('button'), show=open=>btn.setAttribute('aria-expanded',String(open));
  btn.addEventListener('click',()=>show(btn.getAttribute('aria-expanded')!=='true'));
  drop.addEventListener('pointerleave',e=>{ if(e.pointerType==='mouse' && innerWidth>900) show(false); });
  drop.addEventListener('focusout',e=>{ if(e.relatedTarget && !drop.contains(e.relatedTarget)) show(false); });
  document.addEventListener('pointerdown',e=>{ if(!drop.contains(e.target)) show(false); });
  drop.addEventListener('keydown',e=>{
    if(e.key==='Escape' && btn.getAttribute('aria-expanded')==='true'){ e.stopPropagation(); show(false); btn.focus(); }
  });
});

/* tool page screenshots: dots, auto-advance unless reduced motion, pause on hover or focus */
document.querySelectorAll('.slides').forEach(box=>{
  const imgs=[...box.querySelectorAll('img')], nav=document.createElement('div');
  let at=0;
  nav.className='dots';
  const dots=imgs.map((img,i)=>{
    const b=document.createElement('button');
    b.type='button'; b.setAttribute('aria-label',`Screenshot ${i+1} of ${imgs.length}`);
    b.addEventListener('click',()=>show(i));
    return nav.appendChild(b);
  });
  function show(n){
    at=n;
    imgs.forEach((img,i)=>img.style.opacity=i===n?1:0);
    dots.forEach((d,i)=>d.setAttribute('aria-current',String(i===n)));
  }
  box.after(nav); show(0);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    setInterval(()=>{ const s=box.parentElement; if(!s.matches(':hover') && !s.contains(document.activeElement)) show((at+1)%imgs.length); },4000);
});

/* hairline under the header once the page moves */
const edge=()=>hdr.classList.toggle('scrolled',window.scrollY>8);
window.addEventListener('scroll',edge,{passive:true});
edge();

/* service drawings and experience steps: play when scrolled into view, reset once fully out */
document.querySelectorAll('.grow').forEach(g=>{
  const svg=g.closest('svg'), part=svg?.7:innerWidth<1340?.05:.3; /* stacked steps are taller than the screen, so start early */
  new IntersectionObserver(([e])=>{
    if(e.intersectionRatio>=part) g.classList.add('play');
    else if(!e.isIntersecting) g.classList.remove('play');
  },{threshold:[0,part]}).observe(svg||g);
});

/* tools on phone: every 5 seconds the row slides to the next circle, then back again at the end */
const orbits=document.querySelector('.orbits');
if(orbits && !matchMedia('(prefers-reduced-motion:reduce)').matches){
  let dir=1, timer, seen=false;
  const slide=()=>{
    const max=orbits.scrollWidth-orbits.clientWidth;
    if(max<2) return;
    if(orbits.scrollLeft>=max-2) dir=-1; else if(orbits.scrollLeft<=2) dir=1;
    orbits.scrollBy({left:dir*orbits.firstElementChild.offsetWidth,behavior:'smooth'});
  };
  const wait=()=>{ clearInterval(timer); if(seen) timer=setInterval(slide,5000); };
  new IntersectionObserver(([e])=>{ seen=e.isIntersecting; wait(); },{threshold:.6}).observe(orbits);
  /* hold still under a finger, then a full 5 seconds again */
  orbits.addEventListener('touchstart',()=>clearInterval(timer),{passive:true});
  ['touchend','touchcancel'].forEach(t=>orbits.addEventListener(t,wait,{passive:true}));
}

initTimeConverter();

/* ── time converter: visitor zone (read from the device; nothing is sent or stored) vs Nepal ── */
function initTimeConverter(){
  const sel=document.getElementById('tzZone');
  if(!sel) return;
  const NP='Asia/Kathmandu';
  const timeIn=document.getElementById('tzTime'), dateIn=document.getElementById('tzDate'), nowBtn=document.getElementById('tzNow');
  const el=id=>document.getElementById(id);
  let live=true;
  let detected='';
  try{ detected=Intl.DateTimeFormat().resolvedOptions().timeZone||''; }catch(e){}
  if(detected){
    if(![...sel.options].some(o=>o.value===detected)){
      const o=document.createElement('option');
      o.value=detected;
      o.textContent=detected.split('/').pop().replace(/_/g,' ').replace('Katmandu','Kathmandu')+' (detected)';
      sel.insertBefore(o,sel.firstChild);
    }
    sel.value=detected;
  }
  const parts=(zone,d)=>new Intl.DateTimeFormat('en-US',{timeZone:zone,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'})
    .formatToParts(d).reduce((a,x)=>(a[x.type]=+x.value,a),{});
  const offset=(zone,d)=>{ const p=parts(zone,d); return (Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(d.getTime()/1000)*1000)/60000; };
  const fromLocal=(zone,y,m,d,h,mi)=>{
    const g=Date.UTC(y,m-1,d,h,mi);
    let t=g-offset(zone,new Date(g))*60000;
    t=g-offset(zone,new Date(t))*60000;
    return new Date(t);
  };
  const ymd=(zone,d)=>{ const p=parts(zone,d); return p.year+'-'+String(p.month).padStart(2,'0')+'-'+String(p.day).padStart(2,'0'); };
  const hhmm=(zone,d)=>{ const p=parts(zone,d); return String(p.hour).padStart(2,'0')+':'+String(p.minute).padStart(2,'0'); };
  const time=(zone,d)=>d.toLocaleTimeString('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit'});
  const date=(zone,d)=>d.toLocaleDateString('en-GB',{timeZone:zone,weekday:'short',day:'numeric',month:'short',year:'numeric'});
  const abbr=(zone,d)=>{ const p=new Intl.DateTimeFormat('en-US',{timeZone:zone,timeZoneName:'short'}).formatToParts(d).find(x=>x.type==='timeZoneName'); return p?p.value:''; };
  const dayNo=(zone,d)=>{ const p=parts(zone,d); return Date.UTC(p.year,p.month-1,p.day)/864e5; };

  function render(){
    const zone=sel.value;
    let at=new Date();
    if(live){
      if(document.activeElement!==timeIn) timeIn.value=hhmm(zone,at);
      if(document.activeElement!==dateIn) dateIn.value=ymd(zone,at);
    }else{
      if(!timeIn.value) return;
      const [h,mi]=timeIn.value.split(':').map(Number);
      const [y,mo,d]=(dateIn.value||ymd(zone,at)).split('-').map(Number);
      at=fromLocal(zone,y,mo,d,h,mi);
    }
    nowBtn.hidden=live&&(!detected||zone===detected);
    el('tzNp').textContent=time(NP,at);
    el('tzNpDate').textContent=date(NP,at);
    const delta=offset(NP,at)-offset(zone,at);
    const h=Math.floor(Math.abs(delta)/60), m=Math.abs(delta)%60;
    const days=dayNo(NP,at)-dayNo(zone,at);
    let msg=delta===0?'Same time as Nepal.':'Nepal is '+h+'h'+(m?' '+m+'m':'')+(delta>0?' ahead of':' behind')+' your time.';
    if(days>0) msg+=' It is the next day in Nepal.';
    if(days<0) msg+=' It is the previous day in Nepal.';
    el('tzDiff').textContent=msg;
    const ask='Hi Bijay, can we have a call on '+date(zone,at)+' at '+time(zone,at)+' ('+abbr(zone,at)+')? That is '+time(NP,at)+', '+date(NP,at)+' in Nepal.';
    el('tzAsk').href=el('tzAsk').href.split('?')[0]+'?text='+encodeURIComponent(ask);
  }
  sel.addEventListener('change',render);
  [timeIn,dateIn].forEach(i=>i.addEventListener('input',()=>{ if(timeIn.value&&dateIn.value){ live=false; render(); } }));
  nowBtn.addEventListener('click',()=>{ live=true; if(detected) sel.value=detected; render(); });
  render();
  setInterval(()=>{ if(!document.hidden && live) render(); },1000);
}
