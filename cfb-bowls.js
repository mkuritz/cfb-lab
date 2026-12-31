/* CFB Hub bowl-season layer (additive). Loaded by index.html and power.html.
   - Bowl cards get dark-pill "Matchup" buttons and clickable team pills that open in-Hub pop-ups.
   - Team pop-ups reuse the existing player side panel styling and link to the team's Power row and bowl games.
   - Live scores: data/live_results.json (same origin, if published) is read first, then the shared live feed.
   - power.html#t<id>: highlights and scrolls to the team row on load and on hash change (clears a conference filter hiding it). */
(function(){
'use strict';
if(!window.CFB)return;
var E=CFB.E,PS=null,LIVE=null,TIMER=null,D=null;
var SHARED_LIVE="https://betlab.sportslabshq.com/data/live_stats.json";
CFB.data(function(d){D=d});
function gj(u){return fetch(u,{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).catch(function(){return null})}
function loadPS(){if(window.CFB_PS&&window.CFB_PS.games)return Promise.resolve(window.CFB_PS);if(PS)return Promise.resolve(PS);return gj("data/postseason.json").then(function(j){PS=j&&j.games?j:null;return PS})}
function loadLive(){
 /* data/live_results.json is not published on CFB Hub today, so it is only requested when the page is opened
    with ?live_results=1 (preview/mock) - normal loads never request a missing file. Otherwise the shared live feed is used. */
 var first=/(?:^|[?&])live_results=1(?:&|$)/.test(location.search)?gj("data/live_results.json?t="+Date.now()):Promise.resolve(null);
 return first.then(function(j){
  if(j&&j.g)return j;
  return gj(SHARED_LIVE+"?t="+Math.floor(Date.now()/30000));
 }).then(function(j){if(j&&j.g)LIVE=j;return LIVE});
}
/* Overlay live/final state onto postseason games. Feed row: [state, detail, awayAb, awayScore, homeAb, homeScore, kickoff]. */
function applyLive(P,L){
 if(!P||!P.games||!L||!L.g)return 0;
 var n=0;
 P.games.forEach(function(g){
  var r=L.g["cfb|"+g.id];
  if(!r||!Array.isArray(r))return;
  var st=r[0],det=r[1],aAb=r[2],aSc=r[3],hAb=r[4],hSc=r[5];
  if(g.a&&g.h&&!g.a.tbd&&!g.h.tbd&&aAb&&hAb&&String(aAb)===String(g.h.ab)&&String(hAb)===String(g.a.ab)){var t=aSc;aSc=hSc;hSc=t}
  var live=st==="in",done=st==="post";
  if(!live&&!done)return;
  if(g.done&&!done)return;            /* never move a final game back to live */
  var as_=parseInt(aSc,10),hs=parseInt(hSc,10);
  var nx={live:live,done:done||!!g.done,st:det||g.st,as_:isFinite(as_)?as_:g.as_,hs:isFinite(hs)?hs:g.hs};
  if(Object.keys(nx).some(function(k){return g[k]!==nx[k]})){Object.keys(nx).forEach(function(k){g[k]=nx[k]});n++}
  g.live_src=true;
 });
 return n;
}
function anyUnderway(P){
 if(!P||!P.games)return false;var now=Date.now();
 return P.games.some(function(g){if(g.live)return true;if(g.done)return false;var t=Date.parse(g.t);return isFinite(t)&&t<=now&&now-t<5*3600e3});
}
function panel(label){
 var old=document.getElementById("cfb-modal-ov");if(old)old.remove();
 var ov=document.createElement("div");ov.id="cfb-modal-ov";ov.className="cfb-bowl-ov";
 ov.innerHTML='<div id="cfb-modal" role="dialog" aria-modal="true" aria-label="'+E(label)+'"><button type="button" class="xbtn" id="cfb-modal-x" aria-label="Close">✕</button><p class="mut">Loading…</p></div>';
 document.body.appendChild(ov);
 ov.onclick=function(e){if(e.target===ov)ov.remove()};
 ov.querySelector("#cfb-modal-x").onclick=function(){ov.remove()};
 return ov.querySelector("#cfb-modal");
}
function setBody(box,h){box.innerHTML='<button type="button" class="xbtn" id="cfb-modal-x" aria-label="Close">✕</button>'+h;box.querySelector("#cfb-modal-x").onclick=function(){var ov=document.getElementById("cfb-modal-ov");if(ov)ov.remove()}}
function etT(t){var d=new Date(t);return d.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",timeZone:"America/New_York"})+" · "+d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",timeZone:"America/New_York"})+" ET"}
function sp(v){return v==null?"—":(v>0?"+":"")+(+v).toFixed(1)}
function powerOf(id){return D&&D.power?(D.power.find(function(r){return String(r.id)===String(id)})||null):null}
function powerRank(id){if(!D||!D.power)return null;for(var i=0;i<D.power.length;i++)if(String(D.power[i].id)===String(id))return i+1;return null}
function teamPill(s){
 if(!s||s.tbd||!s.id)return '<span class="bw-tpill tbd">TBD</span>';
 return '<button type="button" class="bw-tpill" data-cfb-team="'+E(s.id)+'">'+(s.logo?'<img src="'+E(s.logo)+'" alt="" onerror="this.style.visibility=\'hidden\'">':'')+(s.rk?'<span class="ap-tag">#'+s.rk+'</span>':'')+E(s.nm)+'</button>';
}
function statusPill(g){
 if(g.live)return '<span class="bw-pill live">● Live</span>';
 if(g.done)return '<span class="bw-pill fin">Final</span>';
 return '';
}
function lineTxt(g){
 if(g.ours_sp==null)return (g.h.tbd||g.a.tbd)?"Posts once both teams are set":"No rating for this matchup yet";
 var fv=g.ours_sp>=0?g.h:g.a,mag=Math.abs(g.ours_sp);
 return mag<0.05?"Pick'em":E(fv.ab)+" -"+mag.toFixed(1);
}
function openBowl(gid){
 var box=panel("Bowl matchup");
 Promise.all([loadPS(),CFB.data?new Promise(function(r){CFB.data(r)}):null]).then(function(a){
  var P=a[0];var g=P&&P.games.find(function(x){return String(x.id)===String(gid)});
  if(!g){setBody(box,'<p class="mut">This game is not on the bowl schedule.</p>');return}
  var played=g.done||g.live;
  var hp=g.ours_p;
  function side(s,sc,p){
   return '<div class="bw-mside">'+teamPill(s)+'<span class="mut sm">'+E(s.rec||"")+'</span><b class="bw-msc">'+(played?sc:(p==null?"—":Math.round(p*100)+"%"))+'</b></div>';
  }
  var h='<div class="bw-mhead">'+statusPill(g)+(g.stage==="cfp"?'<span class="bw-pill cfp">Playoff · '+E(g.rnd)+'</span>':'<span class="bw-pill">Bowl</span>')+'</div>'
   +'<div class="bw-mtitle">'+E(g.name||(g.stage==="cfp"?"College Football Playoff":"Bowl game"))+'</div>'
   +'<div class="mut sm">'+(g.live?E(g.st):g.done?E(g.st||"Final")+" · "+etT(g.t):etT(g.t))+(g.tv&&g.tv.length?" · "+E(g.tv.join(", ")):"")+'</div>'
   +'<div class="bw-mteams">'+side(g.a,g.as_,hp==null?null:1-hp)+'<div class="mut sm bw-mat">'+(g.neu?"vs":"@")+'</div>'+side(g.h,g.hs,hp)+'</div>'
   +'<div class="m-grid">'
   +'<div class="m-tile"><div class="l">Our line</div><div class="v">'+lineTxt(g)+'</div><div class="s">'+(g.neu?"Neutral site":E(g.h.ab)+" hosts")+'</div></div>'
   +'<div class="m-tile"><div class="l">Our '+E(g.h.tbd?"home":""+g.h.ab)+' win</div><div class="v">'+(hp==null?"—":(hp*100).toFixed(1)+"%")+'</div><div class="s">From team ratings</div></div>'
   +'<div class="m-tile"><div class="l">Venue</div><div class="v" style="font-size:13px">'+E(g.venue||"—")+'</div><div class="s">'+E(g.loc||"")+(g.indoor?" · Indoor":"")+'</div></div>'
   +'</div>'
   +'<div class="bw-macts">'+(g.a.tbd?"":'<a class="bw-tpill" href="power.html#t'+E(g.a.id)+'">'+E(g.a.ab)+' in Power Rankings →</a>')+(g.h.tbd?"":'<a class="bw-tpill" href="power.html#t'+E(g.h.id)+'">'+E(g.h.ab)+' in Power Rankings →</a>')+'</div>'
   +'<p class="mut sm" style="margin-top:10px">Tap a team for its rating, record and bowl schedule. Book prices and player props are not on bowl games yet.</p>';
  setBody(box,h);
 });
}
function availTag(p){
 /* Dec 31 2026: keep the row, tag availability so bowl opt-outs, draft declarations, portal departures and injuries are not shown as active. */
 var elig=(p&&p.elig)||"",lab="",bad=true;
 if(elig==="out"||elig==="exclude")lab="OUT";
 else if(elig==="flag")lab=p.inj||"Listed";
 else if(elig==="conflict")lab="Conflict";
 else if(elig==="expired")lab="Prior report expired";
 else if(elig==="unknown")lab="Unknown";
 else if(elig==="cleared"){lab="Cleared";bad=false}
 else if(elig==="available"){lab="Available";bad=false}
 if(!lab)return "";
 return ' <span class="role-pill '+(bad?"bn":"st")+'">'+E(lab)+'</span>';
}
function openTeam(id){
 id=String(id);
 var box=panel("Team");
 Promise.all([loadPS(),new Promise(function(r){CFB.data(r)})]).then(function(a){
  var P=a[0],T=(D.teams||{})[id];
  if(!T){setBody(box,'<p class="mut">Team not found.</p>');return}
  var pw=powerOf(id),rk=powerRank(id);
  var gs=P?P.games.filter(function(g){return String(g.a.id)===id||String(g.h.id)===id}):[];
  var players=(D.players||[]).filter(function(p){return String(p.t)===id&&p.pos!=="TEAM"&&!String(p.id).startsWith("-")});
  var lead=players.slice().sort(function(x,y){return ((y.pyd||0)+(y.ryd||0)+(y.reyd||0))-((x.pyd||0)+(x.ryd||0)+(x.reyd||0))}).slice(0,5);
  var h='<div style="display:flex;gap:14px;align-items:center">'+(T.logo?'<img src="'+E(T.logo)+'" alt="" style="width:60px;height:60px">':'')
   +'<div><div style="font-size:21px;font-weight:900">'+(pw&&pw.ap?'<span class="ap-tag">#'+pw.ap+'</span>':'')+E(T.nm)+'</div><div class="mut sm" style="margin-top:3px">'+E(T.conf||"FBS")+(pw&&pw.rec?" · "+E(pw.rec):"")+(rk?" · Power #"+rk:"")+'</div></div></div>'
   +'<div class="m-grid">'
   +'<div class="m-tile"><div class="l">Rating</div><div class="v">'+(pw?sp(pw.rat):"—")+'</div><div class="s">Points vs avg FBS</div></div>'
   +'<div class="m-tile"><div class="l">Off EPA/play</div><div class="v">'+(pw&&pw.off!=null?sp(pw.off):"—")+'</div><div class="s">Opponent-adjusted</div></div>'
   +'<div class="m-tile"><div class="l">Def EPA/play</div><div class="v">'+(pw&&pw.de!=null?sp(pw.de):"—")+'</div><div class="s">Higher = better</div></div>'
   +'<div class="m-tile"><div class="l">Power rank</div><div class="v">'+(rk?"#"+rk:"—")+'</div><div class="s">'+(pw&&pw.inj_rk&&pw.inj_rk!==rk?"Inj-adj #"+pw.inj_rk:"Sports Labs")+'</div></div>'
   +'</div>';
  if(gs.length){
   h+='<h3 class="bw-mh">Bowl &amp; Playoff schedule</h3>'+gs.map(function(g){
    var me=String(g.h.id)===id,op=me?g.a:g.h,played=g.done||g.live;
    var res=played?(g.done?( (me?g.hs>g.as_:g.as_>g.hs)?"W ":"L "):"")+(me?g.hs+"–"+g.as_:g.as_+"–"+g.hs):"";
    return '<div class="bw-tgame"><span>'+statusPill(g)+' <b>'+E(g.name||"College Football Playoff")+'</b><div class="mut sm">'+(g.live?E(g.st):etT(g.t))+' · '+(me?(g.neu?"vs ":"vs "):"@ ")+E(op.tbd?"TBD":op.nm)+'</div></span><span><b>'+E(res)+'</b> <button type="button" class="bw-tpill" data-cfb-bowl="'+E(g.id)+'">Matchup</button></span></div>';
   }).join("");
  }
  if(lead.length){
   h+='<h3 class="bw-mh">Top players by total yards</h3><div class="bw-macts">'+lead.map(function(p){return '<a href="#" class="bw-tpill" data-cfb-player="'+E(p.id)+'">'+E(p.nm)+' <span class="mut">'+E(p.pos||"")+'</span>'+availTag(p)+'</a>'}).join("")+'</div>';
  }
  h+='<div class="bw-macts" style="margin-top:14px"><a class="bw-tpill" href="power.html#t'+E(id)+'">Power Rankings row →</a><a class="bw-tpill" href="index.html#bowls">Bowls &amp; CFP →</a></div>';
  setBody(box,h);
 });
}
CFB.openTeamModal=openTeam;CFB.openBowlModal=openBowl;CFB.applyLive=applyLive;CFB.loadLive=loadLive;

/* Decorate bowl cards (called by index after each bowl render). */
function decorate(){
 var body=document.getElementById("bowlbody");if(!body)return Promise.resolve();
 return loadPS().then(function(P){
  if(!P)return;
  var cards=body.querySelectorAll(".bw-card");
  cards.forEach(function(c){
   if(c.getAttribute("data-bw-wired"))return;
   var g=P.games.find(function(x){return String(x.id)===String(c.getAttribute("data-bw-id"))});
   if(!g)return;
   c.setAttribute("data-bw-wired",g.id);
   var rows=c.querySelectorAll(".row");
   [g.a,g.h].forEach(function(s,i){
    var row=rows[i];if(!row)return;
    var b=row.querySelector("b");if(!b)return;
    var wrap=document.createElement("span");wrap.className="bw-tslot";wrap.innerHTML=teamPill(s);
    b.replaceWith(wrap);
   });
   var head=c.querySelector(".bw-head");
   if(head){
    if(g.done&&!head.querySelector(".fin"))head.insertAdjacentHTML("afterbegin",'<span class="bw-pill fin">Final</span> ');
    var btn=document.createElement("button");btn.type="button";btn.className="bw-tpill bw-mbtn";btn.setAttribute("data-cfb-bowl",g.id);btn.textContent="Matchup";
    head.appendChild(btn);
   }
   if(g.live){c.classList.add("bw-islive")}
  });
  /* results rows */
  var rl=document.getElementById("bwresl");
  if(rl)rl.querySelectorAll(".bw-rrow").forEach(function(r){
   if(r.getAttribute("data-bw-wired"))return;
   var t=(r.children[1]||{}).textContent||"";
   var txt=r.textContent.replace(/\s+/g," ");
   var g=P.games.find(function(x){return x.done&&(x.name||(x.stage==="cfp"?"College Football Playoff":"Bowl game"))===t.trim()&&txt.indexOf(x.a.nm)>-1&&txt.indexOf(x.h.nm)>-1});
   if(!g)return;r.setAttribute("data-bw-wired",g.id);
   var b=document.createElement("button");b.type="button";b.className="bw-tpill bw-mbtn";b.setAttribute("data-cfb-bowl",g.id);b.textContent="Matchup";
   r.appendChild(b);
  });
 });
}
CFB.decorateBowls=decorate;
CFB.refreshBowlLive=function(redraw){
 return Promise.all([loadPS(),loadLive()]).then(function(a){
  var n=applyLive(a[0],a[1]);
  if(n&&typeof redraw==="function")redraw();
  return n;
 });
};
CFB.scheduleBowlLive=function(redraw){
 if(TIMER){clearTimeout(TIMER);TIMER=null}
 loadPS().then(function(P){
  if(!anyUnderway(P))return;
  TIMER=setTimeout(function(){CFB.refreshBowlLive(redraw).then(function(){CFB.scheduleBowlLive(redraw)})},45000);
 });
};

document.addEventListener("click",function(e){
 var t=e.target.closest("[data-cfb-team]");
 if(t){e.preventDefault();e.stopPropagation();openTeam(t.getAttribute("data-cfb-team"));return}
 var b=e.target.closest("[data-cfb-bowl]");
 if(b){e.preventDefault();e.stopPropagation();openBowl(b.getAttribute("data-cfb-bowl"));return}
 var a=e.target.closest('a[href^="power.html#t"]');
 if(a&&/power\.html$/.test(location.pathname)){ /* team link inside power page: highlight instead of reload */
  var m=/power\.html#t(\d+)/.exec(a.getAttribute("href"));
  if(m){e.preventDefault();if(location.hash!=="#t"+m[1])history.replaceState(null,"","#t"+m[1]);focusPower();}
 }
},true);

/* power.html#t<id> */
function focusPower(){
 var m=/^#t(\d+)/.exec(location.hash);if(!m)return;
 var id=m[1];
 function go(){
  var el=document.getElementById("t"+id);
  if(!el){
   var cf=document.getElementById("cf");
   if(cf&&cf.value){cf.value="";cf.dispatchEvent(new Event("change"));el=document.getElementById("t"+id)}
  }
  if(!el){
   var tb=document.querySelector('#tb button[data-t="pr"]');
   if(tb&&!tb.classList.contains("on")){tb.click();el=document.getElementById("t"+id)}
  }
  document.querySelectorAll(".cfb-t-hl").forEach(function(x){x.classList.remove("cfb-t-hl")});
  if(el){
   el.classList.add("cfb-t-hl");
   var bar=document.getElementById("v2bar"),off=(bar?bar.getBoundingClientRect().height:0)+16;
   var y=el.getBoundingClientRect().top+window.pageYOffset-off-Math.max(0,(window.innerHeight-off)/2-el.offsetHeight/2);
   window.scrollTo({top:Math.max(0,y),behavior:"smooth"});
  }
  if(D&&D.teams&&D.teams[id])openTeam(id);
 }
 if(D)go();else CFB.data(function(d){D=d;setTimeout(go,0)});
}
CFB.focusPower=focusPower;
if(/power\.html$/.test(location.pathname)){
 window.addEventListener("hashchange",focusPower);
 if(/^#t\d+/.test(location.hash)){CFB.data(function(d){D=d;setTimeout(focusPower,60)})}
}
})();
