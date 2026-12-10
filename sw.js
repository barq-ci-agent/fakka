var C='fakka-v25';
var A=['./','index.html','app.css','app.js','fonts.css','qbank.js','friend.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png',
'fonts/plex-ar-400-arabic.woff2','fonts/plex-ar-500-arabic.woff2','fonts/plex-ar-600-arabic.woff2','fonts/plex-ar-700-arabic.woff2',
'fonts/plex-ar-400-latin.woff2','fonts/plex-ar-500-latin.woff2','fonts/plex-ar-600-latin.woff2','fonts/plex-ar-700-latin.woff2'];
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(caches.open(C).then(function(c){return c.addAll(A)}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(function(r){var cp=r.clone();caches.open(C).then(function(c){c.put(e.request,cp)});return r})
  .catch(function(){return caches.match(e.request,{ignoreSearch:true}).then(function(m){return m||caches.match('index.html')})}))});
