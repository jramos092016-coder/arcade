// Renders the arcade grid and the Coming soon row from games.json, and wires up the filter chips.
(function(){
  var root = document.body.dataset.root || '';
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function esAttr(en, es){ return es ? ' data-es="'+esc(es)+'"' : ''; }
  var ART = {
    tidepool: '<svg viewBox="0 0 630 500" role="img" aria-label="Tidepool Mahjong placeholder art"><defs><linearGradient id="tp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd3f7"/><stop offset="1" stop-color="#1f7fb8"/></linearGradient></defs><rect width="630" height="500" fill="url(#tp-sky)"/><circle cx="520" cy="90" r="50" fill="#ffe08a"/><path d="M0 330 Q160 300 315 330 T630 330 V500 H0Z" fill="#f3d9a4"/><g>' +
      [[120,150],[230,150],[340,150],[175,250],[285,250]] .map(function(p,i){var x=p[0],y=p[1];var faces=['<circle cx="0" cy="0" r="18" fill="#ff6b5b"/>','<path d="M0 -24 L7 -6 L26 -6 L11 6 L17 24 L0 13 L-17 24 L-11 6 L-26 -6 L-7 -6Z" fill="#ffb703"/>','<g fill="#2a9d8f"><rect x="-16" y="-22" width="9" height="44" rx="4"/><rect x="-4" y="-22" width="9" height="44" rx="4"/><rect x="8" y="-22" width="9" height="44" rx="4"/></g>','<path d="M-20 10 Q0 -30 20 10 Q0 0 -20 10Z" fill="#e76f51"/><circle cx="0" cy="12" r="6" fill="#e76f51"/>','<circle cx="0" cy="0" r="20" fill="none" stroke="#3a86ff" stroke-width="7"/>'][i];return '<g transform="translate('+x+','+y+')"><rect x="-2" y="6" width="96" height="110" rx="12" fill="#c9b48a"/><rect x="-6" y="0" width="96" height="110" rx="12" fill="#fffaf0" stroke="#d8c7a3" stroke-width="3"/><g transform="translate(42,55)">'+faces+'</g></g>';}).join('') +
      '</g><text x="315" y="455" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="54" fill="#12324f">Tidepool Mahjong</text></svg>',
    word: '<svg viewBox="0 0 630 500" role="img" aria-label="Word Reef placeholder art"><defs><linearGradient id="wr-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1aa6b7"/><stop offset="1" stop-color="#0b3d5c"/></linearGradient></defs><rect width="630" height="500" fill="url(#wr-sea)"/><g fill="#ffffff" opacity=".25"><circle cx="90" cy="80" r="10"/><circle cx="120" cy="50" r="6"/><circle cx="540" cy="120" r="8"/><circle cx="560" cy="90" r="5"/></g>' +
      '<g stroke="#ff7f6e" stroke-width="14" stroke-linecap="round" fill="none"><path d="M80 470 V380 M80 420 L50 390 M80 400 L110 370"/><path d="M560 470 V370 M560 420 L590 390 M560 400 L530 360"/></g><path d="M250 470 Q230 400 260 360 Q250 420 280 470Z" fill="#7bd389"/><path d="M380 470 Q400 410 375 370 Q395 420 360 470Z" fill="#9be39f"/>' +
      ['W','O','R','D'].map(function(ch,i){var x=105+i*108;return '<g><rect x="'+x+'" y="170" width="96" height="96" rx="16" fill="#fff6df" stroke="#e0c58a" stroke-width="4"/><text x="'+(x+48)+'" y="240" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="60" fill="#0b3d5c">'+ch+'</text></g>';}).join('') +
      '<text x="315" y="120" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="50" fill="#fff">Word Reef</text></svg>',
    lighthouse: '<svg viewBox="0 0 630 500" role="img" aria-label="Lighthouse Defense placeholder art"><defs><linearGradient id="lh-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1440"/><stop offset="1" stop-color="#2d3f7a"/></linearGradient></defs><rect width="630" height="500" fill="url(#lh-night)"/><g fill="#fff" opacity=".8"><circle cx="70" cy="60" r="2.5"/><circle cx="160" cy="100" r="2"/><circle cx="520" cy="50" r="2.5"/><circle cx="450" cy="120" r="2"/><circle cx="590" cy="150" r="2"/></g><circle cx="90" cy="90" r="34" fill="#f4f1de"/>' +
      '<polygon points="345,120 630,60 630,190" fill="#ffe08a" opacity=".35"/><path d="M0 380 Q150 350 315 380 T630 380 V500 H0Z" fill="#123a5a"/><path d="M380 500 L420 330 H520 L560 500Z" fill="#3b4a3a"/><g><polygon points="440,340 452,150 488,150 500,340" fill="#f8f9fa"/><polygon points="446,290 494,290 496,320 444,320" fill="#e63946"/><polygon points="449,220 491,220 493,250 447,250" fill="#e63946"/><rect x="446" y="118" width="48" height="34" fill="#ffe08a" stroke="#333" stroke-width="3"/><polygon points="438,118 470,90 502,118" fill="#e63946"/></g>' +
      '<g fill="#6c757d" stroke="#2b2d42" stroke-width="3"><rect x="150" y="360" width="60" height="40" rx="6"/><circle cx="180" cy="352" r="16"/></g><rect x="186" y="344" width="50" height="8" rx="4" fill="#2b2d42"/><g fill="#6c757d" stroke="#2b2d42" stroke-width="3"><rect x="270" y="400" width="60" height="40" rx="6"/><circle cx="300" cy="392" r="16"/></g><rect x="306" y="384" width="50" height="8" rx="4" fill="#2b2d42"/>' +
      '<text x="40" y="470" font-family="Arial, sans-serif" font-weight="900" font-size="46" fill="#fff">Lighthouse Defense</text></svg>'
  };
  window.SSS_ART = ART;

  function tags(cats, filters, soon){
    return '<div class="tags">' + (soon ? '<span class="tag soon" data-es="Próximamente">Coming soon</span>' : '') + cats.map(function(c){
      var f = filters.filter(function(x){return x.id===c;})[0];
      return '<span class="tag"'+esAttr(f?f.label:c, f&&f.es)+'>'+esc(f?f.label:c)+'</span>';
    }).join('') + '</div>';
  }
  function gameCard(g, filters){
    return '<article class="card" data-cats="'+esc(g.categories.join(' '))+'">' +
      '<a class="art" href="'+esc(root+g.slug)+'/" tabindex="-1" aria-hidden="true"><img src="'+esc(root+g.cover)+'" alt="" width="630" height="500" loading="lazy"></a>' +
      '<div class="body"><h3><a href="'+esc(root+g.slug)+'/">'+esc(g.title)+'</a></h3>' +
      '<p'+esAttr(g.pitch,g.pitchEs)+'>'+esc(g.pitch)+'</p>' + tags(g.categories, filters, false) +
      '<div class="actions"><a class="btn" href="'+esc(root+g.slug)+'/" data-es="▶ Jugar">▶ Play</a>' +
      '<a href="'+esc(g.itch)+'" target="_blank" rel="noopener">itch.io</a></div></div></article>';
  }
  function soonCard(g, filters){
    return '<article class="card soon-card" data-cats="'+esc(g.categories.join(' '))+'">' +
      '<div class="art">'+(ART[g.art]||'')+'</div>' +
      '<div class="body"><h3>'+esc(g.title)+'</h3>' +
      '<p'+esAttr(g.pitch,g.pitchEs)+'>'+esc(g.pitch)+'</p>' + tags(g.categories, filters, true) +
      '</div></article>';
  }
  function chips(filters){
    return filters.map(function(f,i){return '<button class="chip" type="button" data-filter="'+esc(f.id)+'" aria-pressed="'+(i===0?'true':'false')+'"'+esAttr(f.label,f.es)+'>'+esc(f.label)+'</button>';}).join('');
  }
  function applyFilter(id){
    document.querySelectorAll('.chip').forEach(function(c){ c.setAttribute('aria-pressed', c.dataset.filter===id ? 'true':'false'); });
    var shown=0;
    document.querySelectorAll('#game-grid .card').forEach(function(card){
      var ok = id==='all' || card.dataset.cats.split(' ').indexOf(id)>=0;
      card.hidden = !ok; if(ok) shown++;
    });
    document.querySelectorAll('#soon-grid .card').forEach(function(card){
      card.hidden = !(id==='all' || card.dataset.cats.split(' ').indexOf(id)>=0);
    });
    var soonVisible = document.querySelectorAll('#soon-grid .card:not([hidden])').length;
    var soonSec = document.getElementById('coming-soon'); if(soonSec) soonSec.hidden = soonVisible===0;
    var empty = document.getElementById('empty'); if(empty) empty.hidden = shown>0;
  }
  function reapplyLang(){
    // newly injected nodes need the current language; i18n stores English in data-en on first pass
    if (document.documentElement.lang==='es') {
      document.querySelectorAll('[data-es]').forEach(function(el){ if(el.dataset.en===undefined){ el.dataset.en=el.innerHTML; el.innerHTML=el.dataset.es; } });
    }
  }
  function init(data){
    var grid=document.getElementById('game-grid'), soon=document.getElementById('soon-grid'), chipBox=document.getElementById('chips');
    if(!grid) return;
    var filters = data.filters || [{id:'all',label:'All'}];
    grid.innerHTML = data.games.map(function(g){return gameCard(g, filters);}).join('');
    if(soon) soon.innerHTML = (data.comingSoon||[]).map(function(g){return soonCard(g, filters);}).join('');
    if(chipBox){
      chipBox.innerHTML = chips(filters);
      chipBox.addEventListener('click', function(e){ var b=e.target.closest('.chip'); if(b) applyFilter(b.dataset.filter); });
    }
    reapplyLang();
    var want = new URLSearchParams(location.search).get('filter');
    if(want && filters.some(function(f){return f.id===want;})) applyFilter(want);
  }
  document.addEventListener('DOMContentLoaded', function(){
    if(!document.getElementById('game-grid')) return;
    fetch(root + 'games.json', {cache:'no-cache'}).then(function(r){ if(!r.ok) throw new Error('games.json '+r.status); return r.json(); })
      .then(init).catch(function(err){ console.error(err); });
  });
})();
