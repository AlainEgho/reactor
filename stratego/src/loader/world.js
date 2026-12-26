// Which war is about to load, before anything else runs, so the loader shows the right picture. Same rule as era.js.
try { if (JSON.parse(localStorage.getItem('hiddenhand:era')) === 1815) { document.documentElement.dataset.world = 1815; document.querySelector('#loading p').textContent = 'The sun is coming up over Waterloo…'; } } catch (e) { /* no saved settings */ }
