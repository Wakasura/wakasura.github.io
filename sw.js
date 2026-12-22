const CACHE='waka-static-v19';
const assets=[
  "/project.html", "/project.css", "/project.js",
  "/ideas.html", "/ideas.js", "/ideas.css",
  "/tanks.html", "/tanks.js", "/tanks.css",
  "/",
  "/index.html",
  "/home.css",
  "/home.js",
  "/site.js",
  "/site.css",
  "/sync-core.js",
  "/firebase-sync.js",
  "/wakasura-192.png",
  "/wakasura-512.png",
  "/waka.webmanifest",
  "/manifest.webmanifest",
  "/icon.svg",
  "/apple-touch-icon.png",
  "/series.html",
  "/agenda.html",
  "/book.html",
  "/Japanese-Trainer/Japanese-Trainer.html",
  "/qiyana-guide/qiyana-guide.html",
  "/MusicTrainer/",
  "/MusicTrainer/index.html",
  "/MusicTrainer/piano/",
  "/MusicTrainer/piano/index.html",
  "/MusicTrainer/guitar/",
  "/MusicTrainer/guitar/index.html",
  "/MusicTrainer/piano/app.js",
  "/MusicTrainer/piano/core.js",
  "/MusicTrainer/piano/exercises.js",
  "/MusicTrainer/piano/game.js",
  "/MusicTrainer/piano/piano-mic.js?v=6",
  "/MusicTrainer/piano/piano.css",
  "/MusicTrainer/piano/pupitre.css",
  "/MusicTrainer/piano/pupitre.js",
  "/MusicTrainer/piano/render.js",
  "/MusicTrainer/piano/theory-data.js",
  "/MusicTrainer/piano/theory-ui.js",
  "/MusicTrainer/piano/ui.js",
  "/MusicTrainer/guitar/app.js",
  "/MusicTrainer/guitar/guitar-audio.js",
  "/MusicTrainer/guitar/guitar-core.js",
  "/MusicTrainer/guitar/guitar-mic.js?v=2",
  "/MusicTrainer/guitar/guitar-songs-ui.js",
  "/MusicTrainer/guitar/guitar-songs.js",
  "/MusicTrainer/guitar/guitar-tab.js",
  "/MusicTrainer/guitar/guitar-theory-data.js",
  "/MusicTrainer/guitar/guitar.css",
  "/MusicTrainer/guitar/guitar.js",
  "/MusicTrainer/shared/drawer.js",
  "/MusicTrainer/shared/learning.js",
  "/MusicTrainer/shared/dsp.js",
  "/MusicTrainer/shared/music.js",
  "/MusicTrainer/shared/musicxml.js",
  "/MusicTrainer/shared/sound.js",
  "/MusicTrainer/shared/style.css",
  "/MusicTrainer/shared/theory-sound.js"
];
const known=new Set(assets);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key!==CACHE && (/^waka-static-v\d+$/.test(key)||/^series-v\d+$/.test(key)))await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==self.location.origin)return;
  const path=known.has(u.pathname+u.search)?u.pathname+u.search:u.pathname;
  if(!known.has(path)&&r.mode!=='navigate')return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(r);
      if(response.ok && known.has(path) && !response.redirected && (!u.search||path.includes('?'))){
        try{await cache.put(path,response.clone())}catch{}
      }
      if(response.status<500)return response;
    }catch{}
    return (known.has(path)&&await cache.match(path)) ||
      (r.mode==='navigate'&&await cache.match('/')) || Response.error();
  })());
});
