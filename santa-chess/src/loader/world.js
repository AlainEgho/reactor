// Which world is about to load, before anything else runs, so the loader shows the right picture. Same rules as main.js.
(function () {
  var h = location.hash, w = /viking|ragnar|odin|loki|norse/i.test(h) ? 'norse' : /ember|orc|fantasy|kingdom|warband/i.test(h) ? 'orcs' : /waterloo|napoleon/i.test(h) ? 'war' : /scot|wallace|stirling|braveheart|england/i.test(h) ? 'scots' : /egypt|rome|roman|nile|cleopatra|caesar|pharaoh/i.test(h) ? 'nile' : /mars|robot|alien|space/i.test(h) ? 'mars' : /christmas|santa/i.test(h) ? 'xmas' : '';
  try { w = w || JSON.parse(localStorage.getItem('sleighmate:theme')); } catch (e) { /* no saved settings */ }
  var say = { war: 'Marching to Waterloo…', norse: 'Rowing to the end of the world…', orcs: 'Opening the Rift…', scots: 'Gathering the clans…', nile: 'Sailing up the Nile…', mars: 'Landing on Mars…' }[w]; if (say) { document.documentElement.dataset.world = w; document.querySelector('#loading p').textContent = say; }
})();
