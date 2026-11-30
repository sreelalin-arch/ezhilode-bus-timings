function startApp(D){
  var $=function(i){return document.getElementById(i)};
  var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var mins=function(t){var a=t.split(':');return +a[0]*60+ +a[1]};
  var fmt=function(t){var m=mins(t),h=Math.floor(m/60),mm=m%60,ap=h>=12?'PM':'AM';h=h%12||12;return h+':'+(mm<10?'0':'')+mm+' '+ap};
  var M=D.meta||{},buses=D.buses,pa=M.placeAliases||{},ba=M.busNameAliases||{},SD=M.sides||[],SM=M.placeSides||{};
  var name={};SD.forEach(function(s){name[s.id]=s});
  var L=function(s){return name[s]?name[s].en:s};
  buses.forEach(function(b){
    b.places=b.places.map(function(p){return pa[p]||p});
    if(b.busName&&ba[b.busName])b.busName=ba[b.busName];
    var o=[];b.places.forEach(function(p){(SM[p]||[]).forEach(function(s){if(o.indexOf(s)<0)o.push(s)})});
    b.sides=b.sides||o;
  });
  var view='',lastMin=-1;
  $('upd').textContent=M.lastUpdated||'';

  // clock (India time) drawn as seven-segment digits
  var SEG={0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg'};
  var R={a:[1,0,8,2],g:[1,8,8,2],d:[1,16,8,2],b:[8,1,2,7],c:[8,9,2,7],f:[0,1,2,7],e:[0,9,2,7]};
  function dig(d){var s='<svg viewBox="0 0 10 18">';for(var k in R){var r=R[k];s+='<rect class="'+(SEG[d].indexOf(k)>=0?'on':'off')+'" x="'+r[0]+'" y="'+r[1]+'" width="'+r[2]+'" height="'+r[3]+'" rx="1"/>'}return s+'</svg>'}
  var COL='<svg viewBox="0 0 4 18"><rect class="on" x="1" y="5" width="2" height="2" rx="1"/><rect class="on" x="1" y="11" width="2" height="2" rx="1"/></svg>';
  function clockNow(){
    try{var o={};new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){o[x.type]=x.value});return {h:+o.hour,m:+o.minute,s:+o.second}}
    catch(e){var d=new Date();return {h:d.getHours(),m:d.getMinutes(),s:d.getSeconds()}}
  }
  function parts(){var v=$('now').value;if(v){var a=v.split(':');return {h:+a[0],m:+a[1],s:0}}return clockNow()}
  function nowMins(){var c=parts();return c.h*60+c.m}
  function tick(force){
    var c=parts(),p=function(x){return (x<10?'0':'')+x},hs=p(c.h%12||12),ms=p(c.m),ss=p(c.s);
    var wd,ds;try{var T={timeZone:'Asia/Kolkata'};wd=new Intl.DateTimeFormat('en-GB',Object.assign({weekday:'long'},T)).format(new Date());ds=new Intl.DateTimeFormat('en-GB',Object.assign({day:'numeric',month:'long',year:'numeric'},T)).format(new Date())}catch(e){wd='';ds=new Date().toDateString()}
    $('clock').innerHTML='<div class="tm">'+(c.h%12||12)+':'+ms+'<span class="ap">'+(c.h>=12?'PM':'AM')+'</span></div><div class="dt"><b>'+wd+'</b><span>'+ds+'</span></div>';
    var m=c.h*60+c.m;if(force||m!==lastMin){lastMin=m;render()}
  }

  function note(b,v){
    var i=b.sides.indexOf(v);if(i<0||b.sides.length<2)return '';
    var pre=b.sides.slice(0,i),post=b.sides.slice(i+1),t=[];
    if(pre.length)t.push('via '+pre.map(L).join(', '));
    if(post.length)t.push('also goes on to '+post.map(L).join(', '));
    return t.join(' · ');
  }
  function byTime(a,b){return mins(a.time)-mins(b.time)||a.id-b.id}

  // search dropdown for the current page
  function addGroup(sel,label,items,pre){
    if(!items.length)return;var g=document.createElement('optgroup');g.label=label;
    items.forEach(function(v){var o=document.createElement('option');o.value=pre+'::'+v;o.textContent=v;g.appendChild(o)});sel.appendChild(g);
  }
  function pool(){return view==='all'||!view?buses:buses.filter(function(b){return b.sides.indexOf(view)>=0})}
  function buildQ(){
    var sel=$('q'),prev=sel.value;sel.innerHTML='<option value="">All</option>';
    var pl=[],bn=[],op=[];
    pool().forEach(function(b){b.places.forEach(function(p){if(pl.indexOf(p)<0)pl.push(p)});if(b.busName&&bn.indexOf(b.busName)<0)bn.push(b.busName);if(b.operator&&op.indexOf(b.operator)<0)op.push(b.operator)});
    pl.sort(function(a,b){return a.localeCompare(b,'ml')});bn.sort();op.sort();
    addGroup(sel,'Destinations / places',pl,'p');addGroup(sel,'Bus names',bn,'b');addGroup(sel,'Operators',op,'o');
    sel.value=prev;if(sel.value!==prev)sel.value='';
  }
  function match(b){
    var q=$('q').value,f=$('from').value?mins($('from').value):null,t=$('to').value?mins($('to').value):null,m=mins(b.time);
    if(f!==null&&m<f)return false;if(t!==null&&m>t)return false;
    if(q){var k=q.split('::'),x=k[1];
      if(k[0]==='p'&&b.places.indexOf(x)<0)return false;
      if(k[0]==='b'&&b.busName!==x)return false;
      if(k[0]==='o'&&b.operator!==x)return false;}
    return true;
  }

  function row(b,n,v,missed,nid){
    var m=mins(b.time),past=m<n,soon=m-n>=0&&m-n<=5,ms=missed[b.id];
    var ex=[b.busName,b.operator].filter(Boolean).join(' · ');
    var sn=v==='all'?(b.sides.length?b.sides.map(L).join(' · '):'Side not assigned yet'):note(b,v);
    var det='<div><strong>Passes Ezhilode:</strong> '+fmt(b.time)+'</div><div><strong>Route / places:</strong> '+esc(b.places.join(' → '))+'</div>'+
      (b.busName?'<div><strong>Bus name:</strong> '+esc(b.busName)+'</div>':'')+(b.operator?'<div><strong>Operator:</strong> '+esc(b.operator)+'</div>':'')+
      (b.sides.length?'<div><strong>Sides:</strong> '+esc(b.sides.map(L).join(', '))+'</div>':'')+
      '<div><strong>Status:</strong> '+(b.status==='verified'?'Verified':'Unverified')+'</div>'+
      (b.flags&&b.flags.length?'<div class="muted">To confirm: '+b.flags.map(esc).join('; ')+'</div>':'');
    return '<li class="'+(ms?'missed ':'')+(past&&!ms?'past ':'')+(soon?'soon':'')+'"><details><summary><span class="t">'+fmt(b.time)+'</span><span class="p">'+esc(b.places.join(' | '))+(ex?' <span class="muted">'+esc(ex)+'</span>':'')+(sn?'<span class="sn">'+esc(sn)+'</span>':'')+'</span>'+
      (ms?'<span class="badge r">passed</span>':soon?'<span class="badge g">within 5 min</span>':b.id===nid?'<span class="badge n">Next</span>':'')+
      (b.status==='verified'?'<span class="badge v">Verified</span>':'<span class="badge u">Unverified</span>')+'</summary><div class="det">'+det+'</div></details></li>';
  }

  function tiles(n){
    var h='';
    SD.forEach(function(s){
      var p=buses.filter(function(b){return b.sides.indexOf(s.id)>=0}),nx=p.filter(function(b){return mins(b.time)>=n}).sort(byTime)[0];
      h+='<button class="tile'+(nx&&mins(nx.time)-n<=5?' soon':'')+'" data-go="'+s.id+'"><span class="sm">Towards</span><span class="en">'+esc(s.en)+'</span><span class="ml">'+esc(s.ml)+'</span><span class="nx">'+(!p.length?'Timings coming soon':nx?'Next '+fmt(nx.time):'No more buses today')+'</span></button>';
    });
    $('tiles').innerHTML=h+'<button class="tile wide" data-go="all"><span class="en">Full timetable</span><span class="nx">All buses, morning to night</span></button>';
  }

  function render(){
    var n=nowMins(),v=view;
    $('home').hidden=!!v;$('page').hidden=!v;$('dock').hidden=!v;
    if(!v){tiles(n);return}
    var p=pool();
    $('ptitle').textContent=v==='all'?'Full timetable':'Towards '+L(v);
    if(!p.length){$('next').hidden=true;$('count').textContent='';$('list').innerHTML='<li class="empty">Timings coming soon.</li>';return}
    $('next').hidden=false;
    var nb=p.filter(function(b){return mins(b.time)>=n}).sort(byTime)[0];
    if(nb){
      var dd=mins(nb.time)-n,when=dd===0?'now':dd<60?'in '+dd+' min':'in '+Math.floor(dd/60)+' h '+(dd%60)+' min';
      $('next').classList.toggle('soon',dd<=5);
      $('next').innerHTML='<div class="muted">Next bus'+(v==='all'?'':' towards '+esc(L(v)))+'</div><div class="big">'+fmt(nb.time)+' <span class="muted">('+when+')</span></div><div>'+esc(nb.places.join(' | '))+' '+(nb.busName||nb.operator?'<span class="muted">'+esc([nb.busName,nb.operator].filter(Boolean).join(' · '))+'</span>':'')+'</div>'+(v==='all'?'':'<div class="muted">'+esc(note(nb,v))+'</div>');
    }else{$('next').classList.remove('soon');$('next').innerHTML='<div class="muted">Next bus</div><div>No more buses in the timetable today.</div>'}
    var missed={};
    if(v!=='all')p.filter(function(b){return mins(b.time)<n}).sort(function(a,b){return byTime(b,a)}).slice(0,3).forEach(function(b){missed[b.id]=1});
    var list=p.filter(match);
    if(v!=='all'&&!$('from').value&&!$('to').value)list=list.filter(function(b){return mins(b.time)>=n||missed[b.id]});
    var dir=$('sort').value==='asc'?1:-1;list.sort(function(a,b){return dir*byTime(a,b)});
    $('count').textContent=list.length+' buses';
    if(!list.length){$('list').innerHTML='<li class="empty">No buses match your filters.</li>';return}
    var h='',hr=-1;
    list.forEach(function(b){
      if(v==='all'){var x=Math.floor(mins(b.time)/60);if(x!==hr){hr=x;h+='<li class="hh">'+fmt(('0'+x).slice(-2)+':00')+'</li>'}}
      h+=row(b,n,v,missed,nb&&nb.id);
    });
    $('list').innerHTML=h;
  }

  function route(){var h=location.hash.replace('#','');view=(h==='all'||name[h])?h:'';buildQ();window.scrollTo(0,0);tick(true)}
  function setSheet(o){$('sheet').classList.toggle('open',o);$('scrim').classList.toggle('open',o);$('sheet').setAttribute('aria-hidden',o?'false':'true');document.body.style.overflow=o?'hidden':''}
  $('tiles').addEventListener('click',function(e){var t=e.target.closest('[data-go]');if(t)location.hash=t.getAttribute('data-go')});
  $('back').addEventListener('click',function(){if(history.length>1)history.back();else location.hash=''});
  window.addEventListener('hashchange',route);
  ['q','sort','from','to','now'].forEach(function(id){$(id).addEventListener('input',function(){tick(true)})});
  $('reset').addEventListener('click',function(){['q','from','to','now'].forEach(function(id){$(id).value=''});$('sort').value='asc';tick(true)});
  $('openSheet').addEventListener('click',function(){setSheet(true)});
  ['closeSheet','apply','scrim'].forEach(function(id){$(id).addEventListener('click',function(){setSheet(false)})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')setSheet(false)});
  document.addEventListener('visibilitychange',function(){if(!document.hidden)tick(true)});
  window.addEventListener('focus',function(){tick(true)});
  route();
  setInterval(tick,1000);
}

window.addEventListener('error',function(e){var l=document.getElementById('list');if(l)l.insertAdjacentHTML('afterbegin','<li class="empty">Error: '+String(e.message)+'</li>')});
fetch('data/buses.json').then(function(r){if(!r.ok)throw new Error('data/buses.json '+r.status);return r.json()}).then(startApp).catch(function(err){document.getElementById('list').innerHTML='<li class="empty">Could not load timetable data. '+String(err&&err.message||err)+'</li>'});
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0&&location.hostname!=='appassets.androidplatform.net'){navigator.serviceWorker.register('sw.js')}
