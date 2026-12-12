// Simple EN/ES toggle: elements carry data-es="..." (Spanish HTML). English stays in the markup.
(function(){
  var KEY='sss-arcade-lang';
  function apply(lang){
    document.documentElement.lang=lang;
    document.querySelectorAll('[data-es]').forEach(function(el){
      if(el.dataset.en===undefined) el.dataset.en=el.innerHTML;
      el.innerHTML = lang==='es' ? el.dataset.es : el.dataset.en;
    });
    document.querySelectorAll('[data-es-alt]').forEach(function(el){
      if(el.dataset.enAlt===undefined) el.dataset.enAlt=el.alt;
      el.alt = lang==='es' ? el.dataset.esAlt : el.dataset.enAlt;
    });
    document.querySelectorAll('[data-es-placeholder]').forEach(function(el){
      if(el.dataset.enPh===undefined) el.dataset.enPh=el.placeholder;
      el.placeholder = lang==='es' ? el.dataset.esPlaceholder : el.dataset.enPh;
    });
    var b=document.getElementById('lang-toggle');
    if(b){b.textContent = lang==='es' ? 'English' : 'Español'; b.setAttribute('aria-label', lang==='es'?'Switch to English':'Cambiar a español');}
    try{localStorage.setItem(KEY,lang);}catch(e){}
    document.dispatchEvent(new CustomEvent('langchange',{detail:{lang:lang}}));
  }
  window.sssLang = function(){ return document.documentElement.lang==='es'?'es':'en'; };
  var q=new URLSearchParams(location.search).get('lang');
  var saved=null; try{saved=localStorage.getItem(KEY);}catch(e){}
  var start=(q==='es'||q==='en')?q:(saved||((navigator.language||'').toLowerCase().indexOf('es')===0?'es':'en'));
  document.documentElement.lang=start;
  document.addEventListener('DOMContentLoaded',function(){
    apply(start);
    var b=document.getElementById('lang-toggle');
    if(b) b.addEventListener('click',function(){apply(document.documentElement.lang==='es'?'en':'es');});
  });
})();
