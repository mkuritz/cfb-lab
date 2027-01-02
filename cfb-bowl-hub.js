/* CFB Hub · Bowl hub interactive preview (Dec 31 2026). Preview only.
   Adds a slate overview to Bowls & CFP and opens a bowl game in the standard matchup card layout,
   with Edges & Angles and the bowl-specific views underneath. Does not change existing bowl cards. */
(function(){'use strict';
var BI=null, HUB=null, filt='all', sort='time', gameId=null, tab='edges';
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
// Jan 2 2027: neutral source labels at render time (no sportsbook or data-source names on the page). Display only; data unchanged.
function NS(s){
 s=String(s==null?'':s);
 if(!s) return s;
 if(/accuweather/i.test(s)) return 'Game weather forecast';
 if(/^cfbd\b/i.test(s)) return s.replace(/^cfbd\b/i,'Season');
 var m=s.match(/^(.*?)\s+(opt-outs|injury report)\s+(tracker|page)\b(.*)$/i);
 if(m && !/^(bowl|team)/i.test(m[1])) s='Bowl '+m[2].toLowerCase()+' '+m[3].toLowerCase()+m[4];
 s=s.replace(/cfb-lab-engine injury log/gi,'Injury log').replace(/https?:\/\/\S+/g,'').replace(/\s+\u00b7\s*$/,'').replace(/\s{2,}/g,' ').trim();
 s=s.split(/;\s*/).map(function(x){return /sports betting dime/i.test(x)?'Bowl tracker':x}).join('; ');
 return s;
}
function n1(v){return v==null||isNaN(v)?'—':(+v).toFixed(1)}
function pc(v){return v==null||isNaN(v)?'—':Math.round(v*100)+'%'}
function updatedEt(t){
 if(!t) return 'Updated time unavailable';
 var d=new Date(t); if(isNaN(d)) return 'Updated time unavailable';
 var day=d.toLocaleDateString('en-US',{weekday:'short',timeZone:'America/New_York'});
 var tm=d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'});
 return 'Updated '+day+' '+tm+' ET';
}
function etDay(t){return new Date(t).toLocaleDateString('en-CA',{timeZone:'America/New_York'})}
function etT(t){var d=new Date(t);return d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'America/New_York'})+' · '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+' ET'}
function todayET(){return new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'})}
function addDays(iso,n){var d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function both(g){return g&&g.a&&g.h&&!g.a.tbd&&!g.h.tbd&&g.a.id&&g.h.id}
function modelHomeBet(g){return g.ours_sp==null?null:-g.ours_sp} /* ours_sp = home rating edge; betting home spread is the opposite sign */
function favText(aAb,hAb,homeBet){
 if(homeBet==null||isNaN(homeBet)) return '—';
 if(Math.abs(homeBet)<0.05) return "Pick'em";
 return homeBet<0 ? hAb+' '+homeBet.toFixed(1) : aAb+' '+(-homeBet).toFixed(1);
}
function edgePts(g){
 var m=g.market; if(!m||m.home_spread==null||g.ours_sp==null) return null;
 return m.home_spread - modelHomeBet(g); /* + means market home spread is higher than ours, so our line leans home */
}
function outCount(t){return ((t&&t.avail)||[]).filter(function(r){return r.avail==='out'}).length}
function optCount(t){return ((t&&t.avail)||[]).filter(function(r){return r.avail==='out'&&(r.tag==='opt-out'||r.tag==='portal')}).length}
function wxIcon(g){
 if(g.indoor) return '🏟️ Dome';
 var w=g.wx; if(!w) return '';
 var bits=[];
 if(w.temp!=null) bits.push(Math.round(w.temp)+'°F');
 if(w.gust!=null) bits.push('gust '+Math.round(w.gust));
 if(w.precip) bits.push('precip '+w.precip+'%');
 return bits.length?'🌤️ '+bits.join(' · '):'';
}
function load(){
 var a=BI?Promise.resolve(BI):fetch('data/bowl_insights.json?t='+Math.floor(Date.now()/60000),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(j){BI=j;return j});
 var b=HUB?Promise.resolve(HUB):(window.CFB&&CFB.data?new Promise(function(res){CFB.data(function(d){HUB=d;res(d)})}):fetch('data/cfb.json').then(function(r){return r.json()}).then(function(j){HUB=j;return j}));
 return Promise.all([a,b]);
}
function upcoming(){return (BI.games||[]).filter(function(g){return true})}
function passes(g){
 var day=etDay(g.t), td=todayET();
 if(filt==='today' && day!==td) return false;
 if(filt==='tomorrow' && day!==addDays(td,1)) return false;
 if(filt==='cfp' && g.stage!=='cfp' && !/playoff|cfp|orange|sugar|championship/i.test((g.name||'')+' '+(g.rnd||''))) return false;
 return true;
}
function sorted(list){
 var L=list.slice();
 if(sort==='edge') L.sort(function(a,b){return Math.abs(edgePts(b)||0)-Math.abs(edgePts(a)||0)});
 else if(sort==='outs') L.sort(function(a,b){return (outCount(b.a)+outCount(b.h))-(outCount(a.a)+outCount(a.h))});
 else L.sort(function(a,b){return a.t<b.t?-1:1});
 return L;
}
function card(g){
 var a=g.a||{}, h=g.h||{};
 var our=both(g)?favText(a.ab,h.ab,modelHomeBet(g)):'TBD';
 var mkt=both(g)&&g.market?favText(a.ab,h.ab,g.market.home_spread):'No current line';
 var ed=edgePts(g);
 var outs=outCount(a)+outCount(h);
 var impact=outs>=12?'High':outs>=5?'Medium':outs?'Low':'None listed';
 var hi=[];
 if(ed!=null && Math.abs(ed)>=1.5) hi.push('Line gap '+Math.abs(ed).toFixed(1));
 if(outs) hi.push(outs+' listed out');
 return '<button type="button" class="bh-card" data-bh-game="'+E(g.id)+'">'+
  '<div class="k">'+E(etT(g.t))+'</div>'+
  '<div class="t">'+E(a.ab||'TBD')+' vs '+E(h.ab||'TBD')+'</div>'+
  '<div class="mut sm">'+E(g.name||'College Football Playoff')+'</div>'+
  '<div class="bh-meta"><span class="bh-badge">Our '+E(our)+'</span><span class="bh-badge">Mkt '+E(mkt)+'</span>'+
  '<span class="bh-badge">'+(ed==null?'Edge —':'Edge '+Math.abs(ed).toFixed(1)+' pts')+'</span>'+
  '<span class="bh-badge'+(impact==='High'?' hot':'')+'">Availability '+E(impact)+'</span>'+
  (wxIcon(g)?'<span class="bh-badge wx">'+E(wxIcon(g))+'</span>':'')+'</div>'+
  (hi.length?'<div class="bh-note" style="margin-top:6px">'+E(hi.join(' · '))+'</div>':'')+
  '</button>';
}
function overviewHtml(){
 var list=sorted(upcoming().filter(passes));
 function pill(id,label,on){return '<button type="button" class="bh-pill'+(on?' on':'')+'" data-bh-filter="'+id+'">'+label+'</button>'}
 return '<div class="bh-h">Bowl slate overview</div><p class="mut sm bh-sub">Tap a game to open the standard matchup view, then Edges &amp; Angles. Existing bowl cards stay below. Times ET.</p>'+
  '<div class="bh-filters">'+pill('all','All',filt==='all')+pill('today','Today',filt==='today')+pill('tomorrow','Tomorrow',filt==='tomorrow')+pill('cfp','CFP',filt==='cfp')+
  pill('edge','Biggest edge',sort==='edge')+pill('outs','Most opt-outs',sort==='outs')+'</div>'+
  '<div class="bh-grid">'+(list.map(card).join('')||'<p class="mut">No games match this filter.</p>')+'</div>'+
  '<p class="bh-note">'+updatedEt(BI.generated)+'. Market lines are the current book lines, not the Dec 13 Bet Lab CFB desk lines. Rankings use the latest AP rank.</p>';
}
function placeOverview(){
 var body=document.getElementById('bowlbody'); if(!body) return;
 var box=document.getElementById('bh-overview');
 if(!box){ box=document.createElement('section'); box.id='bh-overview'; body.insertAdjacentElement('afterend', box); }
 box.innerHTML=overviewHtml();
}
function olOf(tid){return ((HUB&&HUB.ol)||[]).find(function(r){return String(r.id)===String(tid)})||null}
function unit(name,tid){var u=HUB&&HUB.units&&HUB.units[name]; return u&&u[String(tid)]!=null?u[String(tid)]:null}
function logo(t){return t&&t.logo?'<img class="tl" src="'+E(t.logo)+'" alt="" style="width:26px;height:26px;vertical-align:middle">':''}
function ap(t){return t&&t.ap?'<span class="ap-tag">#'+E(t.ap)+'</span>':''}
function standardCard(g){
 var a=g.a,h=g.h, hp=g.ours_p;
 var m=g.market;
 var homeBet=modelHomeBet(g);
 function rw(t,p){return '<div class="row">'+logo(t)+'<b><a href="power.html#t'+E(t.id)+'" style="color:inherit;text-decoration:none">'+ap(t)+E(t.nm)+'</a></b><span class="mut sm">'+E(t.conf||'')+'</span><span style="font-weight:800">'+(p==null?'—':Math.round(p*100)+'%')+'</span></div>'}
 var fake={a:String(a.id), h:String(h.id), wx:null, badges:[]};
 var viz=(window.CFB&&CFB.gameVizHtml)?CFB.gameVizHtml(fake):'';
 var wx=wxIcon(g);
 if(wx) viz += '<div class="cbadges"><span class="cbadge wx">'+E(wx)+'</span></div>';
 var book=m&&m.home_spread!=null?(m.home_spread>0?'+':'')+(+m.home_spread).toFixed(1):'—';
 var ours=homeBet==null?'—':(homeBet>0?'+':'')+homeBet.toFixed(1);
 var fair=m&&m.home_nv!=null?m.home_nv:null;
 var props=starterProps(g);
 return '<div class="card gm"><div class="mut sm">'+E(etT(g.t))+(g.neu?' · Neutral':'')+' · '+E(g.name||'')+'</div>'+
  rw(a, hp==null?null:1-hp)+rw(h, hp)+viz+
  '<div class="cmp"><div><div class="l">Our spread ('+E(h.ab)+')</div><b>'+ours+'</b></div><div><div class="l">Book spread</div><b>'+book+'</b></div><div><div class="l">Total</div><b>'+(m&&m.total!=null?m.total:'—')+'</b></div><div><div class="l">Our '+E(h.ab)+' win</div><b>'+pc(hp)+'</b></div><div><div class="l">Book fair</div><b>'+pc(fair)+'</b></div><div><div class="l">Edge</div><b>'+(edgePts(g)==null?'—':Math.abs(edgePts(g)).toFixed(1)+' pts')+'</b></div></div>'+
  props+'</div>';
}
function starterProps(g){
 var rows=[];
 ['a','h'].forEach(function(s){
  (((g[s]||{}).props||{}).rows||[]).forEach(function(r){ if(!r.out) rows.push(Object.assign({team:g[s].ab}, r)); });
 });
 rows.sort(function(a,b){return (b.use||0)-(a.use||0)});
 rows=rows.slice(0,4);
 if(!rows.length) return '<p class="mut sm" style="margin-top:8px">No starter projections for this game.</p>';
 return '<div class="gm-props-mini" style="margin-top:8px"><div class="mut" style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.04em">Top Starter Player Props</div>'+
  rows.map(function(r){
   var bits=[];
   if(r.proj&&r.proj.pass_yds!=null) bits.push(n1(r.proj.pass_yds)+' pass yds');
   if(r.proj&&r.proj.rush_yds!=null) bits.push(n1(r.proj.rush_yds)+' rush yds');
   if(r.proj&&r.proj.rec!=null) bits.push(n1(r.proj.rec)+' rec');
   if(r.proj&&r.proj.rec_yds!=null) bits.push(n1(r.proj.rec_yds)+' rec yds');
   return '<div class="gp-row"><span>'+(r.aid?'<a href="#" class="plink" data-cfb-player="'+E(r.aid)+'" style="color:inherit;font-weight:700">'+E(r.nm)+'</a>':E(r.nm))+' <span class="mut">('+E(r.team)+' '+E(r.pos)+')</span>'+(r.questionable?' <span class="bh-tag">Questionable</span>':'')+'</span><span><b>'+E(bits.join(' · ')||'—')+'</b> <span class="mut sm">Projection only · unpriced</span></span></div>';
  }).join('')+'</div>';
}
function barPair(label, av, hv, aAb, hAb, max){
 if(av==null||hv==null) return '';
 max=max||Math.max(av,hv,1);
 var wa=Math.max(4, Math.round(av/max*100)), wh=Math.max(4, Math.round(hv/max*100));
 return '<div style="margin:6px 0"><div class="mut sm">'+E(label)+'</div><div style="display:grid;grid-template-columns:52px 1fr 42px;gap:6px;align-items:center"><span>'+E(aAb)+'</span><div style="background:#1a2740;border-radius:99px;height:10px"><div style="width:'+wa+'%;height:10px;border-radius:99px;background:#4ea3ff"></div></div><span>'+E(av)+'</span></div>'+
  '<div style="display:grid;grid-template-columns:52px 1fr 42px;gap:6px;align-items:center"><span>'+E(hAb)+'</span><div style="background:#1a2740;border-radius:99px;height:10px"><div style="width:'+wh+'%;height:10px;border-radius:99px;background:#8ee04a"></div></div><span>'+E(hv)+'</span></div></div>';
}
function lineChart(g){
 var a=g.a,h=g.h,m=g.market;
 var ours=modelHomeBet(g);
 var cur=m&&m.home_spread!=null?+m.home_spread:null;
 var op=m&&m.open_home_spread!=null?parseFloat(String(m.open_home_spread).replace('+','')):null;
 var vals=[ours,cur,op].filter(function(v){return v!=null&&!isNaN(v)});
 if(!vals.length) return '<p class="mut">No line data.</p>';
 var lo=Math.min.apply(null,vals)-1, hi=Math.max.apply(null,vals)+1;
 function x(v){return 40+(v-lo)/(hi-lo)*280}
 function mark(v,y,col,lab,ty){ if(v==null||isNaN(v)) return ''; return '<circle cx="'+x(v)+'" cy="'+y+'" r="7" fill="'+col+'"></circle><text x="'+x(v)+'" y="'+ty+'" fill="#d7e3f4" font-size="11" text-anchor="middle">'+E(lab)+'</text><text x="'+x(v)+'" y="'+(ty+13)+'" fill="#d7e3f4" font-size="11" text-anchor="middle">'+E(favText(a.ab,h.ab,v))+'</text>'; }
 return '<svg class="bh-svg" viewBox="0 0 360 150" role="img" aria-label="Our line versus market and opener"><line x1="40" y1="96" x2="320" y2="96" stroke="#2a3a55" stroke-width="4"/>'+
  mark(ours,96,'#4ea3ff','Ours',18)+mark(cur,96,'#ffd089','Market',48)+mark(op,96,'#93a4bd','Open',128)+'</svg>'+
  '<p class="bh-note">Betting spread from the home side. Our line uses team ratings (positive model edge means the home team is favored). Market and opener are the current book lines.</p>';
}
function availBars(g){
 function stack(t){
  var rows=(t.avail||[]).filter(function(r){return r.avail==='out'});
  var c={ 'opt-out':0, portal:0, injury:0, suspended:0 };
  rows.forEach(function(r){ var k=c[r.tag]!=null?r.tag:'injury'; c[k]++; });
  var tot=Math.max(1, rows.length);
  var parts=[['opt-out','#ffd089'],['portal','#c4a5ff'],['injury','#ff8b9a'],['suspended','#93a4bd']];
  var x=0, w=280;
  var rects=parts.map(function(p){ var ww=c[p[0]]/tot*w; var s='<rect x="'+x+'" y="8" width="'+ww+'" height="18" fill="'+p[1]+'" data-bh-jump="who"></rect>'; x+=ww; return s; }).join('');
  var miss=t.missing||{};
  return '<div style="margin:8px 0"><b>'+E(t.nm)+'</b> <span class="mut sm">'+rows.length+' listed out · rushing share missing '+(miss.rush_share==null?'—':pc(miss.rush_share))+' · receiving share missing '+(miss.rec_share==null?'—':pc(miss.rec_share))+'</span>'+
   '<svg class="bh-svg" viewBox="0 0 280 34" data-bh-jump="who">'+rects+'</svg>'+
   '<div class="bh-note">Opted out '+c['opt-out']+' · portal '+c.portal+' · injured/out '+c.injury+' · suspended '+c.suspended+'. Tap the bar to open Who\'s playing.</div></div>';
 }
 return stack(g.a)+stack(g.h);
}
function seasonChart(g){
 var a=g.a,h=g.h;
 var html='';
 if(a.eff&&h.eff){
  html+=barPair('Offensive PPA', a.eff.off_ppa, h.eff.off_ppa, a.ab, h.ab, 0.5);
  html+=barPair('Defensive PPA (lower is better)', a.eff.def_ppa, h.eff.def_ppa, a.ab, h.ab, 0.4);
  html+=barPair('Success rate', a.eff.off_sr, h.eff.off_sr, a.ab, h.ab, 0.7);
 }
 function trend(t){
  var gs=((t.season||{}).games)||[];
  if(gs.length<2) return '';
  var pts=gs.map(function(x,i){ var m=x.me-x.op; var xx=20+i*(300/Math.max(1,gs.length-1)); var yy=70-m*1.2; return xx+','+yy; }).join(' ');
  return '<div class="mut sm">'+E(t.nm)+' weekly margin</div><svg class="bh-svg" viewBox="0 0 340 110"><polyline fill="none" stroke="#4ea3ff" stroke-width="2" points="'+pts+'"/></svg>';
 }
 return html+trend(a)+trend(h);
}
function propRanges(g){
 var html='';
 ['a','h'].forEach(function(s){
  var t=g[s];
  html+='<h4>'+E(t.nm)+'</h4>';
  (((t.props||{}).rows)||[]).forEach(function(r){
   var val=null, lab='';
   if(r.proj){
    if(r.proj.pass_yds!=null){val=r.proj.pass_yds; lab='pass yds'}
    else if(r.proj.rush_yds!=null){val=r.proj.rush_yds; lab='rush yds'}
    else if(r.proj.rec_yds!=null){val=r.proj.rec_yds; lab='rec yds'}
   }
   if(r.out){
    html+='<div class="bh-out">'+(r.aid?'<a href="#" data-cfb-player="'+E(r.aid)+'">'+E(r.nm)+'</a>':E(r.nm))+' <span class="bh-tag">OUT</span> <span class="mut sm">projection 0 · excluded</span></div>';
    return;
   }
   if(val==null) return;
   var lo=Math.max(0,val*0.75), hi=val*1.25;
   var max=Math.max(hi,1);
   html+='<div style="margin:6px 0">'+(r.aid?'<a href="#" data-cfb-player="'+E(r.aid)+'">'+E(r.nm)+'</a>':E(r.nm))+' <span class="mut sm">'+E(r.pos)+' · '+E(lab)+' · projection only · unpriced</span>'+
    '<div style="position:relative;background:#1a2740;border-radius:99px;height:12px;margin-top:4px"><div style="position:absolute;left:'+(lo/max*100)+'%;width:'+((hi-lo)/max*100)+'%;height:12px;border-radius:99px;background:#2d5f8a"></div><div style="position:absolute;left:'+(val/max*100)+'%;width:3px;height:12px;background:#fff"></div></div>'+
    '<div class="bh-note">Median '+n1(val)+' · range '+n1(lo)+'–'+n1(hi)+' (projection band, not a priced line)</div></div>';
  });
 });
 return html;
}
function trenchBlock(g){
 var a=olOf(g.a.id), h=olOf(g.h.id);
 if(!a||!h) return '';
 var html='<div id="bh-trench">';
 html+=barPair('Pass block percentile', a.pb, h.pb, g.a.ab, g.h.ab, 100);
 html+=barPair('Run block percentile', a.rb, h.rb, g.a.ab, g.h.ab, 100);
 html+=barPair('Sack rate allowed %', a.skr, h.skr, g.a.ab, g.h.ab);
 html+=barPair('Stuff rate %', a.stuff, h.stuff, g.a.ab, g.h.ab);
 html+=barPair('Line yards/carry', a.ly, h.ly, g.a.ab, g.h.ab, 6);
 html+=barPair('Havoc allowed %', a.havA, h.havA, g.a.ab, g.h.ab);
 html+=barPair('Pass rush percentile', unit('Pass rush', g.a.id), unit('Pass rush', g.h.id), g.a.ab, g.h.ab, 100);
 html+=barPair('Run defense percentile', unit('Run defense', g.a.id), unit('Run defense', g.h.id), g.a.ab, g.h.ab, 100);
 html+='<p class="bh-note">From CFB Hub O-Line and unit ratings. Pass block is opponent-adjusted sack rate allowed; run block uses line yards and stuff rate.</p></div>';
 return html;
}
function angles(g){
 if(!both(g)) return '<div class="card"><p class="mut">Teams are not set yet. Angles appear once both teams are known.</p></div>';
 var a=g.a,h=g.h, rows=[];
 var ao=olOf(a.id), ho=olOf(h.id);
 if(ao&&ho){
  var aEdge=(ao.rb||0)-(unit('Run defense', h.id)||50);
  var hEdge=(ho.rb||0)-(unit('Run defense', a.id)||50);
  var lean=aEdge-hEdge>8?a.nm+' run game':hEdge-aEdge>8?h.nm+' run game':'No clear trench lean';
  rows.push({id:'trench', title:'Trench matchup', lean:lean, text:a.ab+' run block '+ao.rb+' vs '+h.ab+' run defense '+(unit('Run defense',h.id)??'—')+'; '+h.ab+' run block '+ho.rb+' vs '+a.ab+' run defense '+(unit('Run defense',a.id)??'—')+'. Sack rate allowed '+a.ab+' '+ao.skr+'%, '+h.ab+' '+ho.skr+'%. Stuff rate '+a.ab+' '+ao.stuff+'%, '+h.ab+' '+ho.stuff+'%.'});
 }
 var aoN=outCount(a), hoN=outCount(h);
 rows.push({id:'who', title:'Key absences', lean:(aoN===hoN?'Even absence count':(aoN>hoN?h.nm:a.nm)+' faces fewer listed outs'), text:a.nm+' '+aoN+' listed out (rushing share missing '+(a.missing&&a.missing.rush_share!=null?pc(a.missing.rush_share):'—')+', receiving '+(a.missing&&a.missing.rec_share!=null?pc(a.missing.rec_share):'—')+'). '+h.nm+' '+hoN+' listed out (rushing '+(h.missing&&h.missing.rush_share!=null?pc(h.missing.rush_share):'—')+', receiving '+(h.missing&&h.missing.rec_share!=null?pc(h.missing.rec_share):'—')+'). Out players are excluded from props and their usage is partly redistributed.'});
 var ctx=[];
 if(g.wx&&g.wx.temp!=null) ctx.push(Math.round(g.wx.temp)+'°F'+(g.wx.gust!=null?', gust '+Math.round(g.wx.gust):'')+(g.wx.precip?', precip '+g.wx.precip+'%':''));
 if(g.indoor) ctx.push('Indoor');
 ['a','h'].forEach(function(s){ var t=g[s]; if(t.coach&&t.coach.status&&t.coach.status!=='none') ctx.push(t.nm+': '+t.coach.text); if(t.travel_mi!=null) ctx.push(t.ab+' travel '+t.travel_mi+' mi'); if(t.rest_days!=null) ctx.push(t.ab+' '+t.rest_days+' days since last game'); });
 if(ctx.length) rows.push({id:'context', title:'Weather, travel, rest and coaching', lean:'Context only', text:ctx.join(' · ')});
 var ed=edgePts(g);
 if(ed!=null){
  var side=ed>0?h.nm:a.nm;
  var open=g.market&&g.market.open_home_spread!=null?favText(a.ab,h.ab,parseFloat(String(g.market.open_home_spread).replace('+',''))):'—';
  rows.push({id:'market', title:'Market read', lean:Math.abs(ed)>=1.5?'Our line leans '+side:'Within 1.5 points of the market', text:'Our line '+favText(a.ab,h.ab,modelHomeBet(g))+', market '+favText(a.ab,h.ab,g.market.home_spread)+', opener '+open+'. Gap '+Math.abs(ed).toFixed(1)+' points.'});
 }
 var strat=[];
 if(ed!=null){
  var side2=ed>0.5?h.nm:(ed<-0.5?a.nm:'No side');
  var tier=Math.abs(ed)>=3?'Higher':Math.abs(ed)>=1.5?'Medium':'Low';
  strat.push('<div class="bh-angle"><b>Side lean: '+E(side2)+'</b><span class="bh-lean">Lean · '+tier+' confidence · not Highlighted</span><div class="mut sm">Based on our ratings line versus the current market line. Our line does not yet fully price bowl absences.</div></div>');
 }
 strat.push('<div class="bh-angle"><b>Total: no lean posted</b><span class="bh-lean neu">Projection only</span><div class="mut sm">A current market total is '+(g.market&&g.market.total!=null?E(g.market.total):'not available')+'. We do not have a separate bowl total model here, so no total lean is claimed.</div></div>');
 var propBits=[];
 ['a','h'].forEach(function(s){ (((g[s].props||{}).rows)||[]).filter(function(r){return !r.out}).slice(0,2).forEach(function(r){ propBits.push(r.nm); }); });
 strat.push('<div class="bh-angle" data-bh-jump="props"><b>Player props: projection only</b><span class="bh-lean neu">Unpriced · not Highlighted</span><div class="mut sm">No current bowl player-prop price was found, so projections'+(propBits.length?' for '+E(propBits.slice(0,3).join(', ')):'')+' are not Highlighted.</div></div>');
 return '<div class="card" id="bh-edges"><h3>Edges &amp; Angles</h3><p class="bh-note">Data-backed read for this game. Tap a row to open the supporting view.</p><div class="bh-angles">'+
  rows.map(function(r){return '<button type="button" class="bh-angle" data-bh-jump="'+r.id+'"><b>'+E(r.title)+'</b><span class="bh-lean'+(r.lean==='Context only'||r.lean.indexOf('No ')===0?' neu':'')+'">'+E(r.lean)+'</span><div class="mut sm">'+E(r.text)+'</div></button>'}).join('')+
  '</div><h3 style="margin-top:12px">Strategy summary</h3>'+strat.join('')+'</div>';
}
function whoHtml(g){
 function side(t){
  var rows=t.avail||[];
  return '<div class="card"><h3>'+E(t.nm)+' · Who\'s playing</h3><p class="mut sm">Availability last checked '+E(t.avail_checked||'—')+'</p>'+
   (rows.length?rows.map(function(r){
    var tag=r.avail==='out'?(r.tag==='opt-out'?'Opted out (NFL Draft)':r.tag==='portal'?'Transfer portal':r.tag==='suspended'?'Suspended':'Injured / out'):(r.avail==='questionable'?'Questionable / undecided':'Reported playing');
    return '<div style="padding:6px 0;border-top:1px solid #1c2a40">'+(r.aid?'<a href="#" data-cfb-player="'+E(r.aid)+'">'+E(r.n)+'</a>':E(r.n))+' <span class="mut sm">'+E(r.pos||'')+'</span> '+(r.avail==='out'?'<span class="bh-tag">OUT</span> ':'')+'<span class="bh-badge">'+E(tag)+'</span><div class="bh-note">'+E(NS(r.src)||'')+(r.date?' · '+E(r.date):'')+(r.conf==='unconfirmed'?' · unconfirmed':'')+'</div></div>';
   }).join(''):'<p class="mut">No bowl absences reported in the sources checked.</p>')+'</div>';
 }
 return side(g.a)+side(g.h);
}
function contextHtml(g){
 return '<div class="bi-grid" style="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">'+['a','h'].map(function(s){var t=g[s];return '<div class="card"><h3>'+E(t.nm)+'</h3><p>Travel: '+(t.travel_mi==null?'—':E(t.travel_mi)+' mi')+'</p><p>Days since last game: '+(t.rest_days==null?'—':E(t.rest_days))+'</p><p>'+E((t.coach&&t.coach.text)||'No coaching note')+'</p><p class="bh-note">'+E(NS(t.coach&&t.coach.src)||'')+'</p></div>'}).join('')+'</div>'+
  (g.wx?'<div class="card"><h3>Weather</h3><p>'+E(wxIcon(g)||'—')+'</p><p class="bh-note">'+E(NS(g.wx.src)||'')+'</p></div>':'');
}
function historyHtml(g){
 function rec(t){ var b=t.bowl_hist; if(!b) return ''; return '<div class="card"><h3>'+E(t.nm)+' bowl history</h3><p>Straight up '+E((b.su||[]).join('-'))+' · ATS '+E((b.ats||[]).join('-'))+'</p></div>'; }
 return rec(g.a)+rec(g.h);
}
function gameHtml(g){
 var tabs=[['edges','Edges & Angles'],['who','Who\'s playing'],['context','Coaching, travel & rest'],['season','Season form'],['history','Bowl history'],['props','Player props'],['charts','Charts']];
 var body='';
 if(tab==='who') body=whoHtml(g);
 else if(tab==='context') body=contextHtml(g);
 else if(tab==='season') body='<div class="card" id="bh-season"><h3>Season form &amp; efficiency</h3>'+seasonChart(g)+'</div>';
 else if(tab==='history') body=historyHtml(g);
 else if(tab==='props') body='<div class="card" id="bh-props"><h3>Player props</h3><p class="bh-note">Projection only when unpriced. Players marked OUT are excluded.</p>'+propRanges(g)+'</div>';
 else if(tab==='charts') body='<div class="card" id="bh-market"><h3>Our line vs market vs opener</h3>'+lineChart(g)+'</div><div class="card"><h3>Availability impact</h3>'+availBars(g)+'</div><div class="card"><h3>Trench matchup</h3>'+trenchBlock(g)+'</div><div class="card" id="bh-season2"><h3>Season form</h3>'+seasonChart(g)+'</div><div class="card"><h3>Prop projection ranges</h3>'+propRanges(g)+'</div>';
 else body=angles(g)+'<div class="card" id="bh-market"><h3>Our line vs market vs opener</h3>'+lineChart(g)+'</div><div class="card"><h3>Trench matchup</h3>'+(trenchBlock(g)||'<p class="mut">Trench data not available.</p>')+'</div>';
 return '<button type="button" class="bh-pill bh-back" data-bh-back="1">← Bowls &amp; CFP</button>'+
  (both(g)?standardCard(g):'<div class="card"><p class="mut">Teams are not set for this game yet.</p></div>')+
  '<div class="bh-tabs">'+tabs.map(function(t){return '<button type="button" class="bh-pill'+(tab===t[0]?' on':'')+'" data-bh-tab="'+t[0]+'">'+t[1]+'</button>'}).join('')+'</div>'+body;
}
function setMatchHeading(){
 var hh=document.getElementById('ixh'); if(!hh) return;
 var wk=document.getElementById('wk'); var n=wk?wk.textContent:'';
 if(hh.getAttribute('data-bh-head')!=='1' || hh.textContent.indexOf('Bowl matchup')!==0){
  hh.setAttribute('data-bh-saved', hh.innerHTML);
  hh.innerHTML='Bowl matchup<span id="wk" hidden></span>';
  hh.setAttribute('data-bh-head','1');
  wk=document.getElementById('wk'); if(wk) wk.textContent=n;
 }
 wk=document.getElementById('wk'); if(wk) wk.hidden=true;
 var ss=document.getElementById('ixs');
 if(ss){
  if(ss.getAttribute('data-bh-sub')!=='1'){ ss.setAttribute('data-bh-saved', ss.innerHTML); ss.setAttribute('data-bh-sub','1'); }
  ss.textContent='Standard matchup view for this bowl or playoff game, plus Edges & Angles, availability, coaching, travel and player projections. Times ET.';
 }
}
function restoreMatchHeading(){
 var hh=document.getElementById('ixh'); if(!hh || hh.getAttribute('data-bh-head')!=='1') return;
 if((location.hash||'')==='#bowls'){ hh.removeAttribute('data-bh-head'); return; }
 var saved=hh.getAttribute('data-bh-saved');
 if(saved && saved.indexOf('Week ')===0) hh.innerHTML=saved;
 hh.removeAttribute('data-bh-head');
 var wk=document.getElementById('wk'); if(wk) wk.hidden=false;
 var ss=document.getElementById('ixs');
 if(ss && ss.getAttribute('data-bh-sub')==='1'){
  if((location.hash||'')!=='#bowls' && ss.getAttribute('data-bh-saved')) ss.innerHTML=ss.getAttribute('data-bh-saved');
  ss.removeAttribute('data-bh-sub');
 }
}
function gameRoot(){
 var r=document.getElementById('bh-game');
 if(!r){ r=document.createElement('div'); r.id='bh-game'; r.hidden=true; var w=document.querySelector('.w'); (w||document.body).appendChild(r); }
 return r;
}
function showGame(id){
 gameId=id;
 var g=(BI.games||[]).find(function(x){return String(x.id)===String(id)});
 var mv=document.getElementById('mainview'), bv=document.getElementById('bowlview'), bi=document.getElementById('bowl-insights-view');
 if(mv) mv.hidden=true; if(bv) bv.hidden=true; if(bi) bi.hidden=true;
 setMatchHeading();
 [0,80,300,900].forEach(function(ms){ setTimeout(function(){ if((location.hash||'').indexOf('#bowl-game-')!==0) return; if(mv) mv.hidden=true; if(bv) bv.hidden=true; setMatchHeading(); }, ms); });
 var r=gameRoot(); r.hidden=false;
 r.innerHTML=g?gameHtml(g):'<p class="mut">Game not found.</p>';
 
 window.scrollTo(0,0);
}
function hideGame(){
 var r=document.getElementById('bh-game'); if(r) r.hidden=true;
 gameId=null;
 restoreMatchHeading();
}
function route(){
 var hs=location.hash||'';
 if(hs==='#bowl-insights'){ location.replace('#bowls'); return; }
 load().then(function(){
  if(!BI) return;
  if(hs.indexOf('#bowl-game-')===0){ showGame(hs.slice('#bowl-game-'.length)); return; }
  hideGame();
  if(hs==='#bowls' || hs===''){
   setTimeout(placeOverview, 50);
   setTimeout(placeOverview, 400);
  }
 });
}
document.addEventListener('click', function(e){
 var f=e.target.closest('[data-bh-filter]');
 if(f){ var id=f.getAttribute('data-bh-filter'); if(id==='edge'||id==='outs') sort=sort===id?'time':id; else filt=id; placeOverview(); return; }
 var c=e.target.closest('[data-bh-game]');
 if(c){ e.preventDefault(); location.hash='#bowl-game-'+c.getAttribute('data-bh-game'); return; }
 var b=e.target.closest('[data-bh-back]');
 if(b){ location.hash='#bowls'; return; }
 var t=e.target.closest('[data-bh-tab]');
 if(t){ tab=t.getAttribute('data-bh-tab'); if(gameId) showGame(gameId); return; }
 var j=e.target.closest('[data-bh-jump]');
 if(j){
  var to=j.getAttribute('data-bh-jump');
  if(to==='trench'){ tab='charts'; }
  else if(to==='market'){ tab='charts'; }
  else if(to==='who') tab='who';
  else if(to==='context') tab='context';
  else if(to==='props') tab='props';
  if(gameId) showGame(gameId);
 }
});
document.addEventListener('click', function(e){
 var b=e.target.closest && e.target.closest('[data-cfb-bowl]');
 if(!b) return;
 var id=b.getAttribute('data-cfb-bowl');
 if(!id) return;
 e.preventDefault();
 location.hash='#bowl-game-'+id;
 setTimeout(function(){ var ov=document.getElementById('cfb-modal-ov'); if(ov) ov.remove(); }, 0);
}, true);
window.addEventListener('hashchange', route);
route();
})();
