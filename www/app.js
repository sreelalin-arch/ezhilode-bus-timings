function startApp(D){
  var buses = D.buses, showPast=false;
  var meta=D.meta||{},pa=meta.placeAliases||{},ba=meta.busNameAliases||{};
  buses.forEach(function(b){b.places=b.places.map(function(p){return pa[p]||p});if(b.busName&&ba[b.busName])b.busName=ba[b.busName]});
  var $ = function(id){return document.getElementById(id)};
  var esc = function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var mins = function(t){var a=t.split(':');return +a[0]*60+ +a[1]};
  var fmt = function(t){var m=mins(t),h=Math.floor(m/60),mm=m%60,ap=h>=12?'PM':'AM';h=h%12||12;return h+':'+(mm<10?'0':'')+mm+' '+ap};

  $('range').textContent='';

  // direction dropdown (from data; new directions appear automatically)
  var def=(D.meta&&D.meta.defaultDirection)||'';
  var dirOf=function(b){return b.direction||def};
  var dirs=[];
  buses.forEach(function(b){var d=dirOf(b);if(d&&dirs.indexOf(d)<0)dirs.push(d)});
  if(dirs.length>1){var a0=document.createElement('option');a0.value='';a0.textContent='All directions';$('dir').appendChild(a0)}
  dirs.forEach(function(d){var o=document.createElement('option');o.value=d;o.textContent=d+' side';$('dir').appendChild(o)});
  $('dir').value=dirs[0]||'';

  // search dropdown: places, bus names, operators
  function addGroup(sel,label,items,prefix){
    if(!items.length)return;
    var g=document.createElement('optgroup');g.label=label;
    items.forEach(function(v){var o=document.createElement('option');o.value=prefix+'::'+v;o.textContent=v;g.appendChild(o)});
    sel.appendChild(g);
  }
  function buildQ(){
    var sel=$('q'),prev=sel.value,dr=$('dir').value;
    sel.innerHTML='<option value="">All</option>';
    var pool=buses.filter(function(b){return !dr||dirOf(b)===dr});
    var pl=[],bn=[],op=[];
    pool.forEach(function(b){b.places.forEach(function(p){if(pl.indexOf(p)<0)pl.push(p)});if(b.busName&&bn.indexOf(b.busName)<0)bn.push(b.busName);if(b.operator&&op.indexOf(b.operator)<0)op.push(b.operator)});
    pl.sort(function(a,b){return a.localeCompare(b,'ml')});bn.sort();op.sort();
    addGroup(sel,'Destinations / places',pl,'p');addGroup(sel,'Bus names',bn,'b');addGroup(sel,'Operators',op,'o');
    sel.value=prev;if(sel.value!==prev)sel.value='';
  }

  // clock: always India time (IST) so phone and PC agree, whatever their timezone setting
  var lastMin=-1;
  function clockNow(){
    try{
      var o={};
      new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){o[x.type]=x.value});
      return {h:+o.hour,m:+o.minute,s:+o.second,ist:true};
    }catch(e){var d=new Date();return {h:d.getHours(),m:d.getMinutes(),s:d.getSeconds(),ist:false}}
  }
  function tick(){
    var c=clockNow(),p=function(n){return (n<10?'0':'')+n};
    var h12=c.h%12||12,ap=c.h>=12?'PM':'AM';
    $('clock').textContent=$('now').value?'Preview time: '+fmt($('now').value):'Current time: '+h12+':'+p(c.m)+':'+p(c.s)+' '+ap+(c.ist?' IST':' (device time)');
    var m=c.h*60+c.m;
    if(!$('now').value&&m!==lastMin){lastMin=m;render()}
  }

  function nowMins(){
    var v=$('now').value;
    if(v) return mins(v);
    var c=clockNow(); return c.h*60+c.m;
  }

  function filtered(){
    var q=$('q').value, dr=$('dir').value;
    var f=$('from').value?mins($('from').value):null, t=$('to').value?mins($('to').value):null;
    var out=buses.filter(function(b){
      var m=mins(b.time);
      if(dr && dirOf(b)!==dr) return false;
      if(q){var k=q.split('::'),v=k[1];
        if(k[0]==='p'&&b.places.indexOf(v)<0) return false;
        if(k[0]==='b'&&b.busName!==v) return false;
        if(k[0]==='o'&&b.operator!==v) return false;}
      if(f!==null && m<f) return false;
      if(t!==null && m>t) return false;
      return true;
    });
    var dir=$('sort').value==='asc'?1:-1;
    out.sort(function(a,b){return dir*(mins(a.time)-mins(b.time))||dir*(a.id-b.id)});
    return out;
  }

  function title(b){
    var s=b.places.join(' | ');
    var extra=[b.busName,b.operator].filter(Boolean).join(' · ');
    return esc(s)+(extra?' <span class="muted">'+esc(extra)+'</span>':'');
  }
  function badge(b){return b.status==='verified'?'<span class="badge v">Verified</span>':'<span class="badge u">Unverified</span>'}

  function render(){
    var n=nowMins();
    var drs=$('dir').value;var nextBus=buses.filter(function(b){return mins(b.time)>=n&&(!drs||dirOf(b)===drs)}).sort(function(a,b){return mins(a.time)-mins(b.time)||a.id-b.id})[0];
    if(nextBus){
      var diff=mins(nextBus.time)-n;$('next').classList.toggle('soon',diff<=5);
      var when=diff===0?'now':diff<60?'in '+diff+' min':'in '+Math.floor(diff/60)+' h '+(diff%60)+' min';
      $('next').innerHTML='<div class="muted">Next bus'+(drs?' towards '+esc(drs):'')+'</div><div class="big">'+fmt(nextBus.time)+' <span class="muted">('+when+')</span></div><div>'+title(nextBus)+' '+badge(nextBus)+'</div>';
    } else {
      $('next').classList.remove('soon');$('next').innerHTML='<div class="muted">Next bus</div><div>No more buses in the timetable today.</div>';
    }
    var list=filtered();if(!showPast&&!$('from').value&&!$('to').value)list=list.filter(function(b){return mins(b.time)>=n});
    $('count').textContent=list.length+' of '+buses.length+' buses';
    if(!list.length){$('list').innerHTML='<li class="empty">No buses to show. Try "Show earlier" or change the filters.</li>';return}
    $('list').innerHTML=list.map(function(b){
      var isNext=nextBus&&b.id===nextBus.id, past=mins(b.time)<n, soon=mins(b.time)-n>=0&&mins(b.time)-n<=5;
      var det='<div><strong>Passes Ezhilode:</strong> '+fmt(b.time)+'</div>'+(dirOf(b)?'<div><strong>Towards:</strong> '+esc(dirOf(b))+' side</div>':'')+
        '<div><strong>Route / places:</strong> '+esc(b.places.join(' → '))+'</div>'+
        (b.busName?'<div><strong>Bus name:</strong> '+esc(b.busName)+'</div>':'')+
        (b.operator?'<div><strong>Operator:</strong> '+esc(b.operator)+'</div>':'')+
        '<div><strong>Status:</strong> '+(b.status==='verified'?'Verified':'Unverified')+'</div>'+
        (b.flags&&b.flags.length?'<div class="muted">To confirm: '+b.flags.map(esc).join('; ')+'</div>':'');
      return '<li class="'+(past?'past':'')+(soon?' soon':'')+'"><details><summary><span class="t">'+fmt(b.time)+'</span><span class="p">'+title(b)+'</span>'+(soon?'<span class="badge g">within 5 min</span>':isNext?'<span class="badge n">Next</span>':'')+badge(b)+'</summary><div class="det">'+det+'</div></details></li>';
    }).join('');
  }

  $('dir').addEventListener('input',function(){buildQ();render()});
  ['q','sort','from','to','now'].forEach(function(id){$(id).addEventListener('input',function(){render();tick()})});
  $('reset').addEventListener('click',function(){['q','from','to','now'].forEach(function(id){$(id).value=''});$('sort').value='asc';$('dir').value=dirs[0]||'';buildQ();render();tick()});
  document.addEventListener('visibilitychange',function(){if(!document.hidden){render();tick()}});
  window.addEventListener('focus',function(){render();tick()});
  function setSheet(o){$('sheet').classList.toggle('open',o);$('scrim').classList.toggle('open',o);$('sheet').setAttribute('aria-hidden',o?'false':'true');document.body.style.overflow=o?'hidden':''}
  $('openSheet').addEventListener('click',function(){setSheet(true)});
  ['closeSheet','apply','scrim'].forEach(function(id){$(id).addEventListener('click',function(){setSheet(false)})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')setSheet(false)});
  $('togglePast').addEventListener('click',function(){showPast=!showPast;$('togglePast').textContent=showPast?'Hide earlier':'Show earlier';render()});
  buildQ();render();tick();
  setInterval(tick,1000);
}

fetch('data/buses.json').then(function(r){return r.json()}).then(startApp).catch(function(){document.getElementById('list').innerHTML='<li class="empty">Could not load timetable data.</li>'});
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0){navigator.serviceWorker.register('sw.js')}
