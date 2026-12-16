(()=>{
'use strict';
// Only paste a full campaign link issued by App Store Connect into the last field.
// Empty entries always use the next safe fallback. The middle names are planning labels.
const store = 'https://apps.apple.com/app/id6816222222';
const routes = [
  ['', '', 'web_home', ''],
  ['guides/lock-screen-note/', '', 'web_lock', ''],
  ['guides/remember-parking/', '', 'web_park', ''],
  ['guides/home-screen-widgets/', '', 'web_widget', ''],
  ['guides/customize-mote/', '', 'web_custom', ''],
  ['guides/remember-parking/', 'rd', 'rd_park_w1', ''],
  ['guides/remember-parking/', 'x', 'x_park_w1', ''],
  ['guides/home-screen-widgets/', 'tg', 'tg_widget_w1', ''],
  ['press/', '', 'web_press', '']
];
function approved(value) {
  try {
    const u = new URL(value);
    const validPath = /^\/(?:[a-z]{2}\/)?app\/(?:[a-zA-Z0-9%-]+\/)?id6816222222\/?$/;
    return u.origin === 'https://apps.apple.com' && !u.username && !u.password && !u.hash &&
      validPath.test(u.pathname) && /^\d+$/.test(u.searchParams.get('pt') || '') &&
      Boolean(u.searchParams.get('ct')?.trim());
  } catch { return false; }
}
function storeLink(path, src, list=routes) {
  for (const key of [src, '']) {
    const target = list.find(([route, tag]) => route === path && tag === key)?.[3];
    if (approved(target)) return target;
  }
  return store;
}
function tagged(path, src) {
  return Boolean(src && routes.some(([route, tag]) => route === path && tag === src));
}
// Progressive enhancement. The static pages work independently of this script.
(() => {
  const {path} = document.body.dataset;
  const source = new URL(location.href).searchParams.get('src');
  const badge = storeLink(path,source);
  for (const link of document.querySelectorAll('[data-store]')) link.href = badge;
  for (const link of document.querySelectorAll('[data-path]')) {
    const dest = link.dataset.path;
    if (dest === path) continue;
    if (tagged(dest, source)) {
      const url = new URL(link.href);
      url.searchParams.set('src', source);
      link.href = url.href;
    }
  }
  const all = (selector, parent=document) => Array.from(parent.querySelectorAll(selector));
  const examples = document.querySelector('[data-examples]');
  const options = all('[data-select]');
  const cards = all('[data-example]');
  const status = document.querySelector('[data-status]');
  const find = id => cards.find(card=>card.id===id);
  const copyButtons = all('[data-copy]');
  for (const b of copyButtons) b.dataset.label=b.querySelector('span').textContent;
  let resetTimer, attempt = 0;
  function reset() {
    ++attempt;
    clearTimeout(resetTimer);
    for(const b of copyButtons) b.querySelector('span').textContent=b.dataset.label;
    if (status) {status.textContent='';delete status.dataset.confirmed}
  }
  function choose(card) {
    for(const el of cards) el.hidden=el!==card;
    for(const el of options) el.setAttribute('aria-pressed',String(el.dataset.select===card.id));
  }
  if (examples) {
    function goToHash() {
      const sample = find(location.hash.slice(1));
      if (sample) {
        choose(sample);
        examples.scrollIntoView({block:'start'});
      } else if (!location.hash) choose(cards[0]);
    }
    for (const b of options) b.addEventListener('click',()=>{
      const card=find(b.dataset.select);
      if(!card) return;
      choose(card);
      history.replaceState(history.state,'','#'+card.id);
    });
    window.addEventListener('hashchange',goToHash);
    window.addEventListener('popstate',goToHash);
    window.addEventListener('pageshow',e=>{if(e.persisted)goToHash()});
    // The browser cannot scroll to a hidden example until it has been selected.
    for(const link of all('a[href^="#"]')) {
      if (find(link.hash.slice(1))) link.addEventListener('click',()=>{
        choose(find(link.hash.slice(1)));
        if (location.hash===link.hash) examples.scrollIntoView({block:'start'});
      });
    }
    choose(find(location.hash.slice(1))||cards[0]);
    if (find(location.hash.slice(1))) requestAnimationFrame(goToHash);
  }
  for (const group of all('.how-choices, .swatches')) {
    const buttons = all('button[aria-controls]',group);
    for (const button of buttons) button.addEventListener('click',()=>{
      for (const item of buttons) {
        const active=item===button;
        item.setAttribute('aria-pressed',String(active));
        document.getElementById(item.getAttribute('aria-controls')).hidden=!active;
      }
    });
  }
  async function copy(button,text) {
    reset();
    const request=attempt;
    try {
      await navigator.clipboard.writeText(text);
      if(request!==attempt)return;
      button.querySelector('span').textContent='Copied';
      status.dataset.confirmed='';
      status.textContent='Copied';
      resetTimer=setTimeout(reset,2000);
    } catch {
      if(request!==attempt)return;
      status.textContent='Select the text above to copy it.';
    }
  }
  for(const b of copyButtons) {
    b.addEventListener('click',()=>copy(b,document.getElementById(b.dataset.copy).textContent.trim()));
  }
  // Only the first phone rotates. Sample notes keep their own selection and URL.
  function rotateNotes(slot){
    const notes=all('.lock-note',slot);
    const button=document.querySelector('.rotation-toggle');
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let current=0,visible=false,paused=motion.matches,timer;
    function next(){
      notes[current].setAttribute('aria-hidden','true');
      current=(current+1)%notes.length;
      notes[current].setAttribute('aria-hidden','false');
    }
    function sync(){
      clearInterval(timer);
      if(visible && !paused && !document.hidden)timer=setInterval(next,4000);
      button.classList.toggle('paused',paused);
      button.setAttribute('aria-label',paused?'Play note rotation':'Pause note rotation');
    }
    button.addEventListener('click',()=>{paused=!paused;sync()});
    document.addEventListener('visibilitychange',sync);
    motion.addEventListener('change',()=>{paused=motion.matches;sync()});
    sync();
    button.hidden=false;
    return inView=>{visible=inView;sync()};
  }
  if (examples && 'IntersectionObserver' in window) {
    const hero=document.querySelector('.hero-preview .note-slot');
    const setVisible=rotateNotes(hero);
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        const visible=entry.intersectionRatio>=.35;
        if(entry.target===hero)setVisible(visible);
        else if(visible)observer.unobserve(entry.target);
        if(visible)entry.target.classList.add('in-view');
      }
    },{threshold:.35});
    for(const note of all('.note-slot')){
      note.classList.add('note-arrival');
      observer.observe(note);
    }
  }
  function enhancePlayer(player){
    const get=selector=>player.querySelector(selector);
    const video=get('video'),bar=get('.playback'),play=get('[data-play]');
    const seek=get('input'),time=get('[data-time]'),captions=get('[data-captions]');
    const track=video.textTracks[0],fullscreen=get('[data-fullscreen]');
    const error=get('[role=status]');
    const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
    const updateTime=t=>{
      seek.value=t;
      time.textContent=clock(t);
      seek.setAttribute('aria-valuetext',clock(t)+' of '+clock(seek.max));
    };
    const updatePlayback=()=>{
      play.classList.toggle('active', !video.paused);
      play.setAttribute('aria-label',video.paused?'Play':'Pause');
    };
    const toggle=async()=>{
      if(!video.paused)return video.pause();
      error.hidden=true;
      try{await video.play()}
      catch(e){if(e.name!=='AbortError')error.hidden=false}
    };
    for(const el of [play,video])el.addEventListener('click',toggle);
    for(const event of ['play','pause','ended'])video.addEventListener(event,updatePlayback);
    video.addEventListener('error',()=>{error.hidden=false});
    // A seek before the first play also needs to load the MP4 metadata.
    let pendingSeek;
    video.addEventListener('loadedmetadata',()=>{
      if(pendingSeek!=null){
        video.currentTime=pendingSeek;
        pendingSeek=null;
      }
    });
    video.addEventListener('timeupdate',()=>{
      if(pendingSeek==null)updateTime(video.currentTime);
    });
    function seekTo(t){
      updateTime(t);
      if(video.readyState) video.currentTime=t;
      else {
        pendingSeek=t;
        if(video.networkState!==video.NETWORK_LOADING)video.load();
      }
    }
    seek.addEventListener('input',()=>seekTo(seek.valueAsNumber));
    seek.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
      event.preventDefault();
      const t=seek.valueAsNumber+(event.key==='ArrowLeft'?-1:1);
      seekTo(Math.min(Number(seek.max),Math.max(0,t)));
    });
    if(track){
      const updateCaptions=()=>captions.setAttribute('aria-pressed',String(track.mode==='showing'));
      captions.addEventListener('click',()=>{
        track.mode=track.mode==='showing'?'disabled':'showing';
        updateCaptions();
      });
      video.textTracks.addEventListener('change',updateCaptions);
      updateCaptions();
    }else captions.hidden=true;
    // Some embedded browsers block fullscreen. In that case fill the available
    // window, keep the controls and focus together, and retain the article's place.
    const outside=[];
    const updateFullscreen=()=>{
      const active=document.fullscreenElement===player||player.classList.contains('full-window');
      fullscreen.classList.toggle('active',active);
      fullscreen.setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen');
    };
    function fullWindow(active){
      if(active){
        player.parentElement.style.height=player.parentElement.offsetHeight+'px';
        for(let node=player;node!==document.body;node=node.parentElement){
          for(const other of node.parentElement.children){
            if(other!==node&&!other.inert){other.inert=true;outside.push(other)}
          }
        }
      }else{
        player.parentElement.style.height='';
        for(const other of outside.splice(0))other.inert=false;
      }
      player.classList.toggle('full-window',active);
      document.documentElement.classList.toggle('watching',active);
      fullscreen.focus({preventScroll:true});
      updateFullscreen();
    }
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&player.classList.contains('full-window'))fullWindow(false);
    });
    document.addEventListener('fullscreenchange',updateFullscreen);
    fullscreen.addEventListener('click',async()=>{
      if(player.classList.contains('full-window'))return fullWindow(false);
      try{
        if(document.fullscreenElement===player)await document.exitFullscreen();
        else if(document.fullscreenEnabled)await player.requestFullscreen();
        else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();
        else fullWindow(true);
      }catch{
        if(!document.fullscreenElement)fullWindow(true);
      }
    });
    updateTime(0);
    video.controls=false;
    bar.hidden=false;
  }
  for(const player of all('.player'))enhancePlayer(player);
  for (const control of all('[data-enhance]')) control.hidden=false;
  document.documentElement.classList.add('enhanced');
})();

})();
