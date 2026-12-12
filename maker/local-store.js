/* 影音網頁產生器（獨立版）：把資料存在這台電腦的瀏覽器裡（IndexedDB），
   提供和 Claude 版相同的 claude.use('db'|'assets'|'downloads') 介面。 */
(function () {
  var DBN = 'vgen-maker', VER = 1, dbp = null, urls = {};
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var r = indexedDB.open(DBN, VER);
      r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains('docs')) d.createObjectStore('docs'); if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function tx(store, mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, mode), s = t.objectStore(store), out = fn(s);
        t.oncomplete = function () { res(out && 'result' in out ? out.result : out); };
        t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }
  function getAll(store) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, 'readonly'), s = t.objectStore(store), out = [];
        var c = s.openCursor();
        c.onsuccess = function () { var x = c.result; if (x) { out.push([x.key, x.value]); x.continue(); } else res(out); };
        c.onerror = function () { rej(c.error); };
      });
    });
  }
  function blobURL(id, blob) { if (!urls[id]) urls[id] = URL.createObjectURL(blob); return urls[id]; }
  function newId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* 讀取時把相片換成這次開啟的暫時網址，並清掉沒有用到的相片 */
  function fixSlides(list, blobs) {
    var map = {}; blobs.forEach(function (b) { map[b[0]] = b[1]; });
    var used = {};
    list.forEach(function (ev) {
      if (!ev || !ev.slides) return;
      ev.slides = ev.slides.filter(function (s) { return map[s.id]; });
      ev.slides.forEach(function (s) { used[s.id] = 1; s.url = blobURL(s.id, map[s.id]); });
    });
    return used;
  }

  var db = {
    collection: function (c) {
      return { get: function () {
        return Promise.all([getAll('docs'), getAll('blobs')]).then(function (r) {
          var docs = r[0].filter(function (x) { return x[0].indexOf(c + '/') === 0; }).map(function (x) { return x[1]; });
          if (c === 'events') {
            var used = fixSlides(docs, r[1]);
            r[1].forEach(function (b) { if (!used[b[0]]) tx('blobs', 'readwrite', function (s) { s.delete(b[0]); }); });
          }
          return { docs: docs.map(function (v) { return { data: function () { return JSON.parse(JSON.stringify(v)); } }; }) };
        });
      } };
    },
    doc: function (p) {
      return {
        set: function (v) { return tx('docs', 'readwrite', function (s) { s.put(JSON.parse(JSON.stringify(v)), p); }); },
        delete: function () { return tx('docs', 'readwrite', function (s) { s.delete(p); }); }
      };
    }
  };
  var assets = {
    upload: function (blob) {
      var id = newId();
      return tx('blobs', 'readwrite', function (s) { s.put(blob, id); }).then(function () {
        return { id: id, url: blobURL(id, blob), sizeBytes: blob.size };
      });
    }
  };
  var downloads = {
    save: function (o) {
      var a = document.createElement('a'), u = URL.createObjectURL(o.data);
      a.href = u; a.download = o.filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
      return Promise.resolve();
    }
  };

  /* 匯出／匯入設定檔（相片一起包在檔案裡） */
  function toDataURL(blob) { return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.readAsDataURL(blob); }); }
  function exportEvent(ev) {
    var e = JSON.parse(JSON.stringify(ev)), imgs = {};
    return Promise.all((ev.slides || []).map(function (s) {
      return fetch(s.url).then(function (r) { return r.blob(); }).then(toDataURL).then(function (d) { imgs[s.id] = d; });
    })).then(function () {
      e.slides.forEach(function (s) { delete s.url; });
      return new Blob([JSON.stringify({ app: 'video-page-maker', version: 1, savedAt: Date.now(), event: e, images: imgs })], { type: 'application/json' });
    });
  }
  function importFile(file, newEventId) {
    return file.text().then(function (t) {
      var o = JSON.parse(t);
      if (!o || o.app !== 'video-page-maker' || !o.event) throw new Error('這不是影音網頁產生器的設定檔');
      var ev = o.event, imgs = o.images || {};
      ev.id = newEventId;
      return Promise.all((ev.slides || []).map(function (s) {
        var d = imgs[s.id]; if (!d) { s.gone = true; return null; }
        return fetch(d).then(function (r) { return r.blob(); }).then(function (b) {
          return assets.upload(b).then(function (r) { s.id = r.id; s.url = r.url; s.size = b.size; });
        });
      })).then(function () { ev.slides = (ev.slides || []).filter(function (s) { return !s.gone; }); return ev; });
    });
  }

  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  window.claude = { use: function (n) {
    if (!window.indexedDB) return Promise.resolve(null);
    if (n === 'db') return open().then(function () { return db; }, function () { return null; });
    if (n === 'assets') return Promise.resolve(assets);
    if (n === 'downloads') return Promise.resolve(downloads);
    return Promise.resolve(null);
  } };
  window.LocalVG = { exportEvent: exportEvent, importFile: importFile, downloads: downloads };
})();
