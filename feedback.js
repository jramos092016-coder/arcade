// "How was it?" feedback widget on play pages. Sends only rating, comment and game name via FormSubmit.
(function(){
  var ENDPOINT = 'https://formsubmit.co/ajax/jramos.092016%40gmail.com';
  var T = {
    needStar: {en:'Please tap a star first.', es:'Primero toca una estrella.'},
    sending: {en:'Sending…', es:'Enviando…'},
    thanks: {en:'Thanks for your feedback! ☀️', es:'¡Gracias por tu opinión! ☀️'},
    error: {en:'Sorry, that did not send. Please try again later.', es:'Lo sentimos, no se pudo enviar. Inténtalo más tarde.'},
    star: {en:['1 star','2 stars','3 stars','4 stars','5 stars'], es:['1 estrella','2 estrellas','3 estrellas','4 estrellas','5 estrellas']}
  };
  function lang(){ return document.documentElement.lang === 'es' ? 'es' : 'en'; }
  document.addEventListener('DOMContentLoaded', function(){
    var box = document.querySelector('.feedback');
    if (!box) return;
    var form = box.querySelector('form');
    var msg = box.querySelector('.fb-msg');
    var game = box.dataset.game;
    var rating = 0;
    var stars = Array.prototype.slice.call(box.querySelectorAll('.fb-star'));
    function paint(n){ stars.forEach(function(s,i){ s.classList.toggle('on', i < n); }); }
    function labelStars(){ stars.forEach(function(s,i){ s.setAttribute('aria-label', T.star[lang()][i]); }); }
    labelStars();
    stars.forEach(function(s,i){
      s.addEventListener('click', function(){ rating = i+1; paint(rating); stars.forEach(function(x,j){ x.setAttribute('aria-checked', j===i ? 'true':'false'); }); msg.textContent=''; });
      s.addEventListener('mouseenter', function(){ paint(i+1); });
      s.addEventListener('keydown', function(e){
        var d = (e.key==='ArrowRight'||e.key==='ArrowUp') ? 1 : (e.key==='ArrowLeft'||e.key==='ArrowDown') ? -1 : 0;
        if (d) { e.preventDefault(); var n=Math.min(5, Math.max(1, (rating||i+1)+d)); stars[n-1].focus(); stars[n-1].click(); }
      });
    });
    box.querySelector('.fb-stars').addEventListener('mouseleave', function(){ paint(rating); });
    var state = '';
    function say(key, cls){ state = key; msg.textContent = key ? T[key][lang()] : ''; msg.className = 'fb-msg' + (cls ? ' '+cls : ''); }
    document.addEventListener('langchange', function(){ labelStars(); if (state) msg.textContent = T[state][lang()]; });
    form.addEventListener('submit', function(e){
      e.preventDefault();
      if (form.querySelector('[name=_honey]').value) return; // bots
      if (!rating) { say('needStar','err'); return; }
      var comment = form.querySelector('textarea').value.trim().slice(0, 500);
      var btn = form.querySelector('button[type=submit]');
      btn.disabled = true; say('sending');
      var fd = new FormData();
      fd.append('_subject', 'Arcade feedback: ' + game + ' (' + rating + '/5)');
      fd.append('_template', 'table');
      fd.append('_captcha', 'false');
      fd.append('game', game);
      fd.append('rating', rating + '/5');
      fd.append('comment', comment || '-');
      fetch(ENDPOINT, { method: 'POST', headers: {'Accept':'application/json'}, credentials: 'omit', body: fd
      }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ return {ok: r.ok, j: j}; }); })
        .then(function(res){
          var success = res.ok && (res.j.success === true || res.j.success === 'true');
          if (success) { form.hidden = true; say('thanks','ok'); }
          else { btn.disabled = false; say('error','err'); }
        })
        .catch(function(){ btn.disabled = false; say('error','err'); });
    });
  });
})();
