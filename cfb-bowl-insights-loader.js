/* CFB Hub · Bowl Insights loader (additive preview, Dec 31 2026).
   Adds a "Bowl Insights" item to the existing Hub sidebar and opens the view inside the Hub at index.html#bowl-insights.
   Nothing new is downloaded until the view is opened (or the sidebar item is tapped), so initial page load is unchanged. */
(function(){'use strict';
var HASH='#bowl-insights', loading=null, active=false, saved=null;
var onIndex=/(^|\/)(index\.html)?$/.test(location.pathname);
function addNav(){
 var side=document.querySelector('aside.sl-side'); if(!side) return false;
 if(side.querySelector('a[data-bi-nav]')) { mark(side); return true; }
 var links=[].slice.call(side.querySelectorAll('a'));
 var after=links.filter(function(a){return /#bowls$/.test(a.getAttribute('href')||'')})[0] || links.filter(function(a){return /^Matchups$/.test(a.textContent.trim())})[0];
 if(!after) return false;
 var a=document.createElement('a'); a.href=onIndex?'#bowls':'index.html#bowls'; a.textContent='Bowl Insights'; a.setAttribute('data-bi-nav','1');
 after.parentNode.insertBefore(a, after.nextSibling);
 a.addEventListener('click', function(){ load(); });
 mark(side); return true;
}
function mark(side){
 var on=onIndex && (location.hash==='#bowls' || location.hash.indexOf('#bowl-game-')===0 || location.hash===HASH);
 [].forEach.call(side.querySelectorAll('a'), function(a){
  if(a.hasAttribute('data-bi-nav')){ if(on){a.className='cur';a.setAttribute('aria-current','page')} else {a.classList.remove('cur');a.removeAttribute('aria-current')} }
  else if(on && a.classList.contains('cur')){ a.classList.remove('cur'); a.removeAttribute('aria-current'); }
 });
}
function load(){
 if(loading) return loading;
 loading=new Promise(function(res,rej){
  var css=document.createElement('link'); css.rel='stylesheet'; css.href='cfb-bowl-hub.css?v=0102a'; document.head.appendChild(css);
  var s=document.createElement('script'); s.src='cfb-bowl-hub.js?v=0102a'; s.onload=res; s.onerror=rej; document.body.appendChild(s);
 });
 return loading;
}
function root(){
 var r=document.getElementById('bowl-insights-view');
 if(!r){ r=document.createElement('div'); r.id='bowl-insights-view'; r.hidden=true; var w=document.querySelector('.w'); (w||document.body).appendChild(r); }
 return r;
}
function setInsightsHeading(hh){
 if(!hh) return;
 var wk=document.getElementById('wk');
 var n=wk?wk.textContent:'';
 if(hh.textContent.indexOf('Bowl Insights')!==0 || !wk){
  hh.innerHTML='Bowl Insights<span id="wk" hidden></span>';
  wk=document.getElementById('wk'); if(wk) wk.textContent=n;
 }
 if(wk) wk.hidden=true;
}
function show(){
 if(!onIndex) return;
 var r=root();
 if(!active){
  saved={h2:document.getElementById('ixh')?document.getElementById('ixh').innerHTML:null, sub:document.getElementById('ixs')?document.getElementById('ixs').innerHTML:null};
  active=true;
 }
 var mv=document.getElementById('mainview'), bv=document.getElementById('bowlview');
 if(mv) mv.hidden=true; if(bv) bv.hidden=true;
 r.hidden=false; document.body.classList.add('bi-on');
 /* the existing view router also reacts to hash changes and can re-show its own view; keep it hidden while Bowl Insights is open */
 [0,60,250,800].forEach(function(ms){ setTimeout(function(){ if(location.hash!==HASH) return; if(mv) mv.hidden=true; if(bv) bv.hidden=true; r.hidden=false;
  var hh=document.getElementById('ixh'), ss=document.getElementById('ixs');
  setInsightsHeading(hh);
  if(ss) ss.textContent='Matchup, availability, coaching, travel, season form and player projections for today\'s and upcoming bowl and playoff games. Times ET.';
  var sd=document.querySelector('aside.sl-side'); if(sd) mark(sd);
 }, ms); });
 var h=document.getElementById('ixh'), s=document.getElementById('ixs');
 setInsightsHeading(h);
 if(s) s.textContent='Matchup, availability, coaching, travel, season form and player projections for today\'s and upcoming bowl and playoff games. Times ET.';
 load().then(function(){ if(window.CFBBowlInsights) window.CFBBowlInsights.mount(r); }).catch(function(){ r.innerHTML='<p class="mut">Bowl Insights could not load. Try reloading the page.</p>'; });
 window.scrollTo(0,0);
}
function hide(){
 if(!active) return;
 active=false;
 var r=document.getElementById('bowl-insights-view'); if(r) r.hidden=true;
 document.body.classList.remove('bi-on');
 /* let the existing view router restore whichever view the new hash belongs to */
 setTimeout(function(){
  if(location.hash===HASH) return;
  var h=document.getElementById('ixh'), s=document.getElementById('ixs');
  var wkNow=document.getElementById('wk'); var wkVal=wkNow?wkNow.textContent:'';
  if(location.hash!=='#bowls'){
   var weekH=saved && saved.h2 && saved.h2.indexOf('Week ')===0 ? saved.h2 : 'Week <span id="wk"></span> Matchups, Starters &amp; Player Props';
   if(h) h.innerHTML=weekH;
   if(s && saved && saved.sub!=null && saved.h2 && saved.h2.indexOf('Week ')===0) s.innerHTML=saved.sub;
  }
  var wkBack=document.getElementById('wk');
  if(wkBack){ if(!wkBack.textContent && wkVal) wkBack.textContent=wkVal; wkBack.hidden=false; }
  if(window.CFBBowlInsights) window.CFBBowlInsights.unmount();
 },0);
}
function route(){
 if(onIndex && location.hash===HASH){ location.replace('#bowls'); return; }
 if(onIndex && (location.hash==='#bowls' || location.hash.indexOf('#bowl-game-')===0)) load();
 hide();
 var side=document.querySelector('aside.sl-side'); if(side) setTimeout(function(){mark(side)},0);
}
function boot(){
 var tries=0; (function wait(){ if(addNav()||tries++>40) return; setTimeout(wait,100); })();
 var side=document.querySelector('aside.sl-side');
 if(window.MutationObserver){ new MutationObserver(function(){ addNav(); }).observe(document.body,{childList:true,subtree:true}); }
 route();
}
window.addEventListener('hashchange', route);
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
