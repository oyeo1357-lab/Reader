var CACHE='reader-v6';
var SHELL=['./','index.html'];

function put(c,u){
  return fetch(u,{cache:'reload'}).then(function(r){
    if(r&&r.ok&&!r.redirected)return c.put(u,r);
  }).catch(function(){});
}

self.addEventListener('install',function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(SHELL.map(function(u){return put(c,u)}));
    }).then(function(){return self.skipWaiting()})
  );
});

self.addEventListener('activate',function(e){
  e.waitUntil(
    caches.keys().then(function(ks){
      return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}));
    }).then(function(){return self.clients.claim()})
  );
});

self.addEventListener('fetch',function(e){
  var r=e.request;
  if(r.method!=='GET')return;
  var u=new URL(r.url);
  if(u.origin!==location.origin)return;
  e.respondWith(
    fetch(r).then(function(res){
      if(res&&res.type==='opaqueredirect')return res;
      if(res&&res.ok){
        if(!res.redirected){
          var cp=res.clone();
          caches.open(CACHE).then(function(c){c.put(r,cp)});
        }
        return res;
      }
      return caches.match(r,{ignoreSearch:true}).then(function(m){
        if(m)return m;
        if(r.mode==='navigate'){
          return caches.match('./').then(function(m2){
            return m2||caches.match('index.html').then(function(m3){return m3||res});
          });
        }
        return res;
      });
    }).catch(function(){
      return caches.match(r,{ignoreSearch:true}).then(function(m){
        if(m)return m;
        if(r.mode==='navigate'){
          return caches.match('./').then(function(m2){
            return m2||caches.match('index.html');
          });
        }
      });
    })
  );
});
