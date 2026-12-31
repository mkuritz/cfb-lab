/* CFB Hub · Bowl Insights view (additive preview, Dec 31 2026). Loaded only when #bowl-insights is opened.
   Reads data/bowl_insights.json (built from CFBD, ESPN and the engine's logged bowl outs). Display only. */
(function(){'use strict';
var D=null, loading=null, sel=null, tab='matchup', root=null, timer=null;
var TABS=[['matchup','Matchup'],['who','Who\'s playing'],['context','Coaching, travel & rest'],['season','Season form & efficiency'],['history','Bowl history'],['props','Player props']];
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function n1(v){return v==null||isNaN(v)?'—':(+v).toFixed(1)}
function sp(v){return v==null||isNaN(v)?'—':(v>0?'+':'')+(+v).toFixed(1)}
function pc(v){return v==null||isNaN(v)?'—':Math.round(v*100)+'%'}
function etT(t){var d=new Date(t);return d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'America/New_York'})+' · '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+' ET'}
function etFull(t){if(!t)return '—';if(/^\d{4}-\d{2}-\d{2}$/.test(t)){var q=new Date(t+'T12:00:00Z');return q.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})}var d=new Date(t);if(isNaN(d))return E(t);return d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'})+', '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+' ET'}
function load(force){
 if(D&&!force) return Promise.resolve(D);
 if(loading&&!force) return loading;
 loading=fetch('data/bowl_insights.json?t='+Math.floor(Date.now()/60000),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(j){if(j)D=j;return D}).catch(function(){return D});
 return loading;
}
function pname(r){
 var nm=E(r.n||r.nm);
 return r.aid?'<a href="#" class="bi-pname" data-cfb-player="'+E(r.aid)+'">'+nm+'</a>':'<span>'+nm+'</span>';
}
function tagLabel(t){return {'opt-out':'Opted out (NFL Draft)','portal':'Transfer portal','injury':'Injured / out','suspended':'Suspended','questionable':'Questionable / undecided','available':'Reported playing','out':'Out'}[t]||t}
function srcHtml(r){
 var s=r.src||''; var links=(r.srcs||[]).filter(function(u){return /^https?:/.test(u)});
 var h=E(s);
 if(links.length) h+=' · '+links.map(function(u,i){return '<a href="'+E(u)+'" target="_blank" rel="noopener">source'+(links.length>1?' '+(i+1):'')+'</a>'}).join(' ');
 return h+(r.date?' · '+E(r.date):'')+(r.conf==='unconfirmed'?' · <span class="bi-tag unc">Unconfirmed</span>':(r.conf==='confirmed'?' · Confirmed':''));
}
function teamBtn(t){
 if(!t||t.tbd) return '<b class="mut">TBD</b>';
 return '<button type="button" class="bw-tpill" data-cfb-team="'+E(t.id)+'">'+(t.logo?'<img src="'+E(t.logo)+'" alt="">':'')+(t.ap?'<span class="ap-tag">#'+E(t.ap)+'</span>':'')+E(t.nm)+'</button>';
}
function lineTxt(fav, spFav){return fav+' -'+Math.abs(+spFav).toFixed(1)}
function spreadText(a,h,homeSp){
 if(homeSp==null) return '—';
 if(Math.abs(homeSp)<0.05) return 'Pick\'em';
 return homeSp<0?lineTxt(h.ab,-homeSp):lineTxt(a.ab,-homeSp);
}
function gameLabel(g){
 var a=g.a&&!g.a.tbd?g.a.ab:'TBD', h=g.h&&!g.h.tbd?g.h.ab:'TBD';
 return a+' vs '+h;
}
function gameStrip(){
 return '<div class="bi-games" role="tablist" aria-label="Bowl games">'+D.games.map(function(g){
  var d=new Date(g.t);
  return '<button type="button" role="tab" data-bi-game="'+E(g.id)+'" class="'+(g.id===sel?'on':'')+'" aria-selected="'+(g.id===sel)+'"><span>'+E(gameLabel(g))+'<small>'+E(g.name)+' · '+d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'})+'</small></span></button>';
 }).join('')+'</div>';
}
function tabsHtml(){
 return '<div class="bi-tabs" role="tablist" aria-label="Insight">'+TABS.map(function(t){return '<button type="button" role="tab" data-bi-tab="'+t[0]+'" class="'+(tab===t[0]?'on':'')+'" aria-selected="'+(tab===t[0])+'">'+E(t[1])+'</button>'}).join('')+'</div>';
}
function header(g){
 var a=g.a,h=g.h;
 return '<div class="bi-card"><div class="bi-head"><div><div class="bi-title">'+E(g.name)+(g.rnd&&g.stage==='cfp'?' · '+E(g.rnd):'')+'</div><div class="mut sm">'+etT(g.t)+(g.tv&&g.tv.length?' · '+E(g.tv.join(', ')):'')+' · '+E(g.venue||'')+(g.loc?', '+E(g.loc):'')+(g.indoor?' · Indoor':'')+'</div></div>'+
  '<a class="bi-link" href="index.html#bowls">Bowls &amp; CFP schedule →</a></div>'+
  '<div class="bi-teams"><div class="bi-team">'+(a&&a.logo?'<img src="'+E(a.logo)+'" alt="">':'')+'<div>'+teamBtn(a)+'<div class="mut sm">'+E(a&&a.rec||'')+(a&&a.conf?' · '+E(a.conf):'')+'</div></div></div><div class="mut">vs</div>'+
  '<div class="bi-team r">'+(h&&h.logo?'<img src="'+E(h.logo)+'" alt="">':'')+'<div>'+teamBtn(h)+'<div class="mut sm">'+E(h&&h.rec||'')+(h&&h.conf?' · '+E(h.conf):'')+'</div></div></div></div></div>';
}
function tbdNote(g){return '<div class="bi-card"><p class="mut">Teams are not set for this game yet. Insights appear once both teams are known.</p></div>'}
function bothSet(g){return g.a&&g.h&&!g.a.tbd&&!g.h.tbd}

function matchup(g){
 if(!bothSet(g)) return tbdNote(g);
 var a=g.a,h=g.h,m=g.market;
 var model=spreadText(a,h,g.ours_sp);
 var mk=m?spreadText(a,h,m.home_spread):'No current line';
 var why=[];
 if(g.ours_sp!=null&&m&&m.home_spread!=null){
  var diff=m.home_spread-g.ours_sp;
  var side=diff>0?h.nm:a.nm;
  why.push('Our line has '+E(model)+' from team ratings; the current market line is '+E(mk)+'.');
  if(Math.abs(diff)>=0.5) why.push('That is '+Math.abs(diff).toFixed(1)+' points apart, with our line leaning toward '+E(side)+' compared with the market.');
  else why.push('Our line and the market are within half a point.');
 }
 var outs=function(t){return (t.avail||[]).filter(function(r){return r.avail==='out'}).length};
 why.push('Our line does not yet adjust for bowl absences. Listed out: '+E(a.nm)+' '+outs(a)+', '+E(h.nm)+' '+outs(h)+' (see Who\'s playing).');
 if(a.power_rat!=null&&h.power_rat!=null) why.push('Season ratings: '+E(a.nm)+' '+sp(a.power_rat)+', '+E(h.nm)+' '+sp(h.power_rat)+' (points vs average FBS, opponent-adjusted).');
 var tiles='<div class="bi-grid">'+
  '<div class="bi-tile"><div class="l">Our line</div><div class="v">'+E(model)+'</div><div class="s">Team ratings'+(g.neu?', neutral site':'')+'</div></div>'+
  '<div class="bi-tile"><div class="l">Market line</div><div class="v">'+E(mk)+'</div><div class="s">'+(m?E(m.provider||'')+' via ESPN'+(m.open_home_spread!=null?' · opened '+E(spreadText(a,h,parseFloat(m.open_home_spread))):''):'Not posted')+'</div></div>'+
  '<div class="bi-tile"><div class="l">Market total</div><div class="v">'+(m&&m.total!=null?E(m.total):'—')+'</div><div class="s">'+(m?'Current posted total':'Not posted')+'</div></div>'+
  '<div class="bi-tile"><div class="l">Our win chance</div><div class="v">'+(g.ours_p==null?'—':pc(1-g.ours_p)+' / '+pc(g.ours_p))+'</div><div class="s">'+E(a.ab)+' / '+E(h.ab)+'</div></div>'+
  '<div class="bi-tile"><div class="l">Market win chance</div><div class="v">'+(m&&m.home_nv!=null?pc(1-m.home_nv)+' / '+pc(m.home_nv):'—')+'</div><div class="s">'+E(a.ab)+' / '+E(h.ab)+' · no-vig moneyline'+(m&&m.away_ml?' ('+E(m.away_ml)+' / '+E(m.home_ml)+')':'')+'</div></div>'+
  '<div class="bi-tile"><div class="l">Weather</div><div class="v">'+(g.indoor?'Indoor':(g.wx&&g.wx.temp!=null?E(g.wx.temp)+'°F':'—'))+'</div><div class="s">'+(g.indoor?'Dome':(g.wx?'Gusts '+E(g.wx.gust)+' mph · precip '+E(g.wx.precip)+'% · ESPN/AccuWeather':'Not available'))+'</div></div>'+
  '</div>';
 return '<div class="bi-card"><h3>Model vs market</h3>'+tiles+'<div class="bi-why"><b>Why our line:</b> '+why.join(' ')+'</div>'+
  '<p class="bi-note">Market line and prices: '+(m?E(m.src)+', read '+etFull(m.fetched):'no current line found')+'. Bet Lab CFB desk lines are not used.</p></div>'+availSummary(g);
}
function availSummary(g){
 return '<div class="bi-card"><h3>Availability snapshot</h3><div class="bi-two">'+['a','h'].map(function(s){var t=g[s];
  var out=(t.avail||[]).filter(function(r){return r.avail==='out'});
  var q=(t.avail||[]).filter(function(r){return r.avail==='questionable'});
  return '<div><b>'+E(t.nm)+'</b><div class="mut sm">'+out.length+' listed out · '+q.length+' questionable or undecided</div>'+
   '<div style="margin-top:6px">'+out.slice(0,6).map(function(r){return '<span class="bi-tag '+E(r.tag)+'" style="margin:2px 4px 2px 0">'+E(r.n)+' · '+E(tagLabel(r.tag))+'</span>'}).join('')+(out.length>6?'<span class="mut sm">+'+(out.length-6)+' more</span>':'')+'</div>'+
   '<div class="bi-src">Availability last checked '+etFull(t.avail_checked)+'</div></div>'}).join('')+'</div></div>';
}
function prodTxt(p){
 if(!p) return '<span class="mut">No season stats matched</span>';
 var a=[];
 if(p.pyd) a.push(Math.round(p.pyd)+' pass yds');
 if(p.ryd) a.push(Math.round(p.ryd)+' rush yds');
 if(p.rec) a.push(Math.round(p.rec)+' rec, '+Math.round(p.reyd||0)+' yds');
 if(p.tkl) a.push(Math.round(p.tkl)+' tackles'+(p.sck?', '+p.sck+' sacks':''));
 if(p.td) a.push(p.td+' TD');
 return a.length?a.join(' · '):'<span class="mut">No recorded production</span>';
}
function who(g){
 if(!bothSet(g)) return tbdNote(g);
 return '<div class="bi-two">'+['a','h'].map(function(s){var t=g[s];
  var rows=t.avail||[];
  var body=rows.length?'<div class="bi-scroll"><table><thead><tr><th>Player</th><th>Status</th><th>2026 season production</th></tr></thead><tbody>'+rows.map(function(r){
    return '<tr class="'+(r.avail==='out'?'bi-out':'')+'"><td>'+pname(r)+' <span class="mut sm">'+E(r.pos||'')+'</span>'+(r.role?'<div class="mut sm">'+E(r.role)+'</div>':'')+'<span class="bi-src">'+srcHtml(r)+'</span>'+(r.detail&&r.detail!==r.status?'<span class="bi-src">'+E(r.detail)+'</span>':'')+(r.also?'<span class="bi-src">Also listed: '+E(r.also.join('; '))+'</span>':'')+'</td>'+
     '<td><span class="bi-tag '+E(r.avail==='out'?r.tag:r.avail)+'">'+E(r.avail==='out'?tagLabel(r.tag):(r.avail==='questionable'?tagLabel('questionable'):'Reported playing'))+'</span>'+(r.avail==='out'?'<div class="mut sm">'+E(r.status||'')+'</div>':'<div class="mut sm">'+E(r.status||'')+'</div>')+'</td>'+
     '<td>'+prodTxt(r.prod)+'</td></tr>'}).join('')+'</tbody></table></div>':'<p class="mut">No bowl absences reported in the sources checked.</p>';
  var ms=t.missing||{};
  var po=(t.portal_other||[]);
  return '<div class="bi-card"><div class="bi-head"><h3>Who\'s playing · '+E(t.nm)+'</h3><span class="bi-checked">Last checked '+etFull(t.avail_checked)+'</span></div>'+
   '<div class="bi-grid"><div class="bi-tile"><div class="l">Listed out</div><div class="v">'+E(ms.n_out||0)+'</div><div class="s">Opt-outs, portal, injuries, suspensions</div></div>'+
   '<div class="bi-tile"><div class="l">Rushing yds missing</div><div class="v">'+pc(ms.rush_share)+'</div><div class="s">Share of team season rushing yards</div></div>'+
   '<div class="bi-tile"><div class="l">Receiving yds missing</div><div class="v">'+pc(ms.rec_share)+'</div><div class="s">Share of team season receiving yards</div></div></div>'+
   body+
   (po.length?'<details style="margin-top:8px"><summary class="mut sm" style="cursor:pointer">'+po.length+' other transfer-portal entries from '+E(t.nm)+' (CFBD) · bowl status not reported</summary><div class="mut sm" style="margin-top:6px">'+po.map(function(x){return E(x.n)+' ('+E(x.pos||'')+', entered '+E(x.date)+')'}).join(' · ')+'</div><div class="bi-src">Entering the portal does not by itself mean a player sits out the bowl. These are listed for awareness only and are not treated as out.</div></details>':'')+
   '</div>'}).join('')+'</div>'+
   '<p class="bi-note">Sources: engine logged bowl outs (cfb-lab-engine injury log), CFB Hub injury data, CFBD transfer portal, and team/media reports. Each row cites its source and date. Questionable, doubtful and undecided players are not treated as out. Players can sit or announce late, even on game day.</p>';
}
function context(g){
 if(!bothSet(g)) return tbdNote(g);
 return '<div class="bi-two">'+['a','h'].map(function(s){var t=g[s];var c=t.coach||{};
  return '<div class="bi-card"><h3>'+E(t.nm)+'</h3><div class="bi-grid">'+
   '<div class="bi-tile"><div class="l">Travel</div><div class="v">'+(t.travel_mi!=null?E(t.travel_mi)+' mi':'—')+'</div><div class="s">'+E(t.home_stadium||'Home stadium')+' to '+E(g.venue||'venue')+'</div></div>'+
   '<div class="bi-tile"><div class="l">Days since last game</div><div class="v">'+(t.rest_days!=null?E(t.rest_days):'—')+'</div><div class="s">Last played '+E(t.season&&t.season.last_date||'—')+'</div></div>'+
   '<div class="bi-tile"><div class="l">Head coach</div><div class="v" style="font-size:14px">'+E((t.coach_rows||[]).map(function(x){return x.name}).join(' / ')||'—')+'</div><div class="s">'+(c.status==='interim'?'Interim coach for this game':c.status==='staff'?'Staff change':'No head-coach change found')+'</div></div></div>'+
   '<div class="bi-why">'+E(c.text||'')+'<span class="bi-src">'+E(c.src||'')+(c.date?' · '+E(c.date):'')+'</span></div>'+
   ((t.coach_rows||[]).length>1?'<div class="mut sm">CFBD lists more than one head coach for 2026: '+t.coach_rows.map(function(x){return E(x.name)+' ('+E(x.games)+' games, hired '+E(x.hire)+')'}).join('; ')+'</div>':'')+
   '</div>'}).join('')+'</div>';
}
function season(g){
 if(!bothSet(g)) return tbdNote(g);
 var a=g.a,h=g.h;
 function row(lbl,fa,fh,fmt){fmt=fmt||n1;return '<tr><td>'+E(fmt(fa))+'</td><th style="text-align:center">'+lbl+'</th><td class="n">'+E(fmt(fh))+'</td></tr>'}
 var ea=a.eff||{}, eh=h.eff||{};
 var rows=row('Points scored / game',a.season.pf,h.season.pf)+row('Points allowed / game',a.season.pa,h.season.pa)+
  row('Offense PPA / play',ea.off_ppa,eh.off_ppa,function(v){return v==null?'—':(+v).toFixed(3)})+row('Defense PPA / play',ea.def_ppa,eh.def_ppa,function(v){return v==null?'—':(+v).toFixed(3)})+
  row('Offense success rate',ea.off_sr,eh.off_sr,pc)+row('Defense success rate',ea.def_sr,eh.def_sr,pc)+
  row('Offense explosiveness',ea.off_expl,eh.off_expl)+row('Defensive havoc',ea.havoc_def,eh.havoc_def,pc)+
  row('Pass offense PPA',ea.pass_off,eh.pass_off,function(v){return v==null?'—':(+v).toFixed(3)})+row('Rush offense PPA',ea.rush_off,eh.rush_off,function(v){return v==null?'—':(+v).toFixed(3)})+
  row('Pass defense PPA',ea.pass_def,eh.pass_def,function(v){return v==null?'—':(+v).toFixed(3)})+row('Rush defense PPA',ea.rush_def,eh.rush_def,function(v){return v==null?'—':(+v).toFixed(3)})+
  row('Season margin / game',a.season.season_margin,h.season.season_margin,sp)+row('Last 4 margin / game',a.season.last4.margin,h.season.last4.margin,sp);
 function form(t){return '<div><b>'+E(t.nm)+'</b> <span class="mut sm">'+E(t.season.n)+' games</span><div class="bi-form">'+t.season.games.map(function(x){return '<span class="'+(x.w?'w':'l')+'" title="'+E(x.d+' '+x.ha+' '+x.opp+' '+x.me+'-'+x.op)+'">'+(x.w?'W':'L')+'</span>'}).join('')+'</div><div class="mut sm">Last 4: '+t.season.last4.w+'-'+t.season.last4.l+'</div></div>'}
 return '<div class="bi-card"><h3>Full 2026 season comparison</h3><div class="bi-scroll"><table><thead><tr><th>'+E(a.nm)+'</th><th></th><th class="n">'+E(h.nm)+'</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="bi-note">Season totals from CFBD (all 2026 games played, including conference title games and earlier playoff rounds) and CFBD advanced stats. Lower defensive PPA is better.</p></div>'+
  '<div class="bi-card"><h3>Game-by-game results</h3><div class="bi-two">'+form(a)+form(h)+'</div></div>'+keyPlayers(g);
}
function keyPlayers(g){
 return '<div class="bi-card"><h3>Key player matchups · players available for this game</h3><div class="bi-two">'+['a','h'].map(function(s){var t=g[s];var o=g[s==='a'?'h':'a'];
  var rows=((t.props||{}).rows||[]).filter(function(r){return !r.out}).slice(0,6);
  return '<div><b>'+E(t.nm)+'</b> <span class="mut sm">vs '+E(o.nm)+' defense</span>'+(rows.length?'<table><thead><tr><th>Player</th><th class="n">Season</th><th class="n">Usage</th></tr></thead><tbody>'+rows.map(function(r){
    var se=r.season||{}; var st=r.pos==='QB'?Math.round(se.pyd||0)+' pass yds':(r.pos==='RB'?Math.round(se.ryd||0)+' rush yds':Math.round(se.rec||0)+' rec, '+Math.round(se.reyd||0)+' yds');
    return '<tr><td>'+pname(r)+' <span class="mut sm">'+E(r.pos)+'</span>'+(r.questionable?' <span class="bi-tag questionable">Questionable</span>':'')+'</td><td class="n">'+st+'</td><td class="n">'+(r.use!=null?E(r.use)+'%':'—')+'</td></tr>'}).join('')+'</tbody></table>':'<p class="mut">No player data.</p>')+'</div>'}).join('')+'</div><p class="bi-note">Players listed out for this bowl are left out here. Tap a name to open the player profile.</p></div>';
}
function rec(x){if(!x)return '—';return x[0]+'-'+x[1]+(x.length>2&&x[2]?'-'+x[2]:'')}
function history(g){
 if(!bothSet(g)) return tbdNote(g);
 return '<div class="bi-two">'+['a','h'].map(function(s){var t=g[s];var b=t.bowl_hist||{su:[0,0],ats:[0,0,0],games:[]};var c=t.conf_hist;
  return '<div class="bi-card"><h3>'+E(t.nm)+' bowl history</h3><div class="bi-grid">'+
   '<div class="bi-tile"><div class="l">Bowl record</div><div class="v">'+rec(b.su)+'</div><div class="s">Straight up, 2021-22 to 2026-27 bowls</div></div>'+
   '<div class="bi-tile"><div class="l">Bowl vs spread</div><div class="v">'+rec(b.ats)+'</div><div class="s">Against the closing spread</div></div>'+
   (c?'<div class="bi-tile"><div class="l">'+E(c.conf)+' bowls</div><div class="v">'+rec(c.ats)+'</div><div class="s">Conference vs spread · SU '+rec(c.su)+'</div></div>':'')+'</div>'+
   (b.games.length?'<table><thead><tr><th>Season</th><th>Bowl</th><th>Opponent</th><th class="n">Score</th><th class="n">Spread</th><th class="n">ATS</th></tr></thead><tbody>'+b.games.map(function(x){return '<tr><td>'+E(x.season)+'</td><td>'+E(x.name||'')+'</td><td>'+E(x.opp)+'</td><td class="n">'+E(x.me)+'-'+E(x.op)+'</td><td class="n">'+sp(x.spread)+'</td><td class="n">'+E(x.ats||'—')+'</td></tr>'}).join('')+'</tbody></table>':'<p class="mut">No bowl games found for this program since 2021.</p>')+'</div>'}).join('')+'</div>'+
 '<p class="bi-note">Source: CFBD postseason games and closing lines, 2021 through the completed 2026 bowls ('+E(D.hist_n)+' FBS bowl and playoff games). Small samples: treat as context, not a trend signal.</p>';
}
function props(g){
 if(!bothSet(g)) return tbdNote(g);
 var priced=false;
 return '<div class="bi-card"><h3>Bowl player projections</h3><p class="bi-note">Projections use full-season per-game production and usage, adjusted for the opponent\'s season pass/rush defense and pace. Players listed out, opted out, or gone to the portal get a zero projection and are excluded; their usage is spread to teammates who are playing. <b>No current bowl player-prop prices were found</b> (ESPN listed no player props for these games, and the backup price feed has no CFB rows), so every row is projection-only and none is Highlighted.</p></div>'+
 '<div class="bi-two">'+['a','h'].map(function(s){var t=g[s];var p=t.props||{rows:[],notes:[]};
  return '<div class="bi-card"><h3>'+E(t.nm)+'</h3>'+(p.notes||[]).map(function(x){return '<div class="bi-why">'+E(x)+'</div>'}).join('')+
   '<div class="bi-scroll"><table><thead><tr><th>Player</th><th class="n">Pass yds</th><th class="n">Rush yds</th><th class="n">Rec</th><th class="n">Rec yds</th><th class="n">Anytime TD</th><th>Price</th></tr></thead><tbody>'+
   (p.rows||[]).map(function(r){var j=r.proj||{};
    return '<tr class="'+(r.out?'bi-out':'')+'"><td>'+pname(r)+' <span class="mut sm">'+E(r.pos)+'</span>'+(r.out?' <span class="bi-tag out">Out · excluded</span>':'')+(r.questionable?' <span class="bi-tag questionable">Questionable</span>':'')+'<span class="bi-src">'+E((r.why||[]).join(' '))+'</span></td>'+
     '<td class="n">'+(j.pass_yds!=null?n1(j.pass_yds):'—')+'</td><td class="n">'+(j.rush_yds!=null?n1(j.rush_yds):'—')+'</td><td class="n">'+(j.rec!=null?n1(j.rec):'—')+'</td><td class="n">'+(j.rec_yds!=null?n1(j.rec_yds):'—')+'</td><td class="n">'+(j.atd!=null?pc(j.atd):'—')+'</td><td><span class="mut sm">'+(r.out?'—':'Projection only · unpriced')+'</span></td></tr>'}).join('')+
   '</tbody></table></div></div>'}).join('')+'</div>';
}
function results(){
 var R=D.results||[]; if(!R.length) return '';
 var su=[0,0], ats=[0,0,0];
 R.forEach(function(r){ if(r.model_su==='W')su[0]++; else if(r.model_su==='L')su[1]++; if(r.model_ats==='W')ats[0]++; else if(r.model_ats==='L')ats[1]++; else if(r.model_ats==='push')ats[2]++; });
 return '<details class="bi-res"><summary>Results · completed bowls this postseason <span class="mut sm">Model SU '+su[0]+'-'+su[1]+' · vs closing spread '+ats[0]+'-'+ats[1]+(ats[2]?'-'+ats[2]:'')+'</span></summary>'+
  '<div class="bi-scroll"><table><thead><tr><th>Bowl</th><th>Matchup</th><th class="n">Our home line</th><th class="n">Closing home spread</th><th class="n">Model SU</th><th class="n">Model vs close</th></tr></thead><tbody>'+
  R.map(function(r){return '<tr><td>'+E(r.name||'')+'</td><td>'+E(r.a)+' '+E(r.as_)+' @ '+E(r.h)+' '+E(r.hs)+'</td><td class="n">'+sp(r.ours_sp)+'</td><td class="n">'+sp(r.close_home)+'</td><td class="n">'+E(r.model_su||'—')+'</td><td class="n">'+E(r.model_ats||'—')+'</td></tr>'}).join('')+
  '</tbody></table></div><p class="bi-note">Our line is the Hub\'s stored pregame team-ratings line. Closing spreads from CFBD.</p></details>';
}
function render(){
 if(!root) return;
 if(!D){root.innerHTML='<div class="bi-card"><p class="mut">Bowl Insights data is not available.</p></div>';return}
 if(!sel||!D.games.some(function(g){return g.id===sel})) sel=D.games.length?D.games[0].id:null;
 var g=D.games.filter(function(x){return x.id===sel})[0];
 var body='';
 if(g){
  body=header(g)+tabsHtml();
  body+= tab==='who'?who(g):tab==='context'?context(g):tab==='season'?season(g):tab==='history'?history(g):tab==='props'?props(g):matchup(g);
 }
 root.innerHTML='<p class="bi-note">Preview data built '+etFull(D.generated)+'. '+E(String(D.sources.availability||'').replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?Z/g,function(x){return etFull(x)}))+'.</p>'+gameStrip()+body+results();
}
function onClick(e){
 var b=e.target.closest('[data-bi-game]');
 if(b){sel=b.getAttribute('data-bi-game');render();return}
 var t=e.target.closest('[data-bi-tab]');
 if(t){tab=t.getAttribute('data-bi-tab');render();}
}
function mount(r){
 root=r;
 if(!root._biBound){root.addEventListener('click',onClick);root._biBound=true}
 load().then(function(){render()});
 if(timer) clearInterval(timer);
 timer=setInterval(function(){ if(root&&!root.hidden) load(true).then(function(){render()}); },10*60*1000);
}
function unmount(){ if(timer){clearInterval(timer);timer=null} }
window.CFBBowlInsights={mount:mount,unmount:unmount};
})();
