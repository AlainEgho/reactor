// Only in the phone apps: tools/www.mjs puts this into the head of each game's page.
// Back goes one step at a time: what is open closes, a game goes to its own menu, and the menu to the three icons.
(function () {
  'use strict';
  var robo = document.documentElement.hasAttribute('data-robomind');
  var home = function () { location.href = robo ? 'index.html' : '../index.html'; };
  var $ = function (id) { return document.getElementById(id); };
  if (robo) document.addEventListener('DOMContentLoaded', function () { // RoboMind knows its own way back; only its Exit leads to the icons now
    var own = window.__robomindBack;
    window.RoboMindNative = { exitApp: home };
    window.__robomindBack = function () { if (!own || !own()) home(); return true; };
  });
  else window.__robomindBack = function () {
    var box = document.querySelector('dialog[open]'), view = $('view'), more = $('extra');
    if (box) box.close();
    else if (view && !view.hidden) $('viewBtn').click();
    else if (more && more.classList.contains('on')) $('more').click();
    else if ($('hud') && !$('hud').hidden) $('home').click();
    else home();
    return true;
  };
  // Another app in front, or the screen off: silence, and the sound comes back with the game.
  var Real = window.AudioContext, all = [], held = [];
  if (Real) window.AudioContext = class extends Real { constructor(o) { super(o); all.push(this); } };
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { held = all.filter(function (a) { return a.state === 'running'; }); held.forEach(function (a) { a.suspend(); }); }
    else { held.forEach(function (a) { a.resume(); }); held = []; }
  });
})();
