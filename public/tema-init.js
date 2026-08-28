(function(){
  try {
    var t = localStorage.getItem('tema');
    var koyu = t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.add(koyu ? 'dark' : 'light');
  } catch(e) {}
})();