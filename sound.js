/* Nokveth · sound layer
   ------------------------------------------------------------------
   Adds the recorded pronunciation to the live cipher page without
   changing anything the page already does:
     · a ▶ badge on every key-sheet cell plays that symbol's clip
     · tapping a drawn symbol in the result strip plays its clip
     · a «نطق» button reads a whole word or sentence as one run
     · a «بالنطق» switch under the key shows the written pronunciation
   Clips live in ./audio/aNN.mp3 and are fetched lazily, once.
*/
(function () {
    'use strict';

    /* letter -> [clip id, written pronunciation] */
    var MAP = {
"ا": ["a01", "آه"],
  "د": ["a02", "آه نو"],
  "ذ": ["a03", "آه نو نو"],
  "ر": ["a04", "آه را"],
  "ز": ["a05", "آه را را"],
  "و": ["a06", "آه نو نو نو"],
  "ب": ["a07", "ڤي"],
  "ت": ["a08", "ڤي نو"],
  "ث": ["a09", "ڤي نو نو"],
  "ن": ["a10", "ڤي را"],
  "ي": ["a11", "ڤي را را"],
  "ح": ["a12", "جي"],
  "خ": ["a13", "جي نو"],
  "ج": ["a14", "جي را"],
  "س": ["a15", "إم"],
  "ش": ["a16", "إم نو نو نو"],
  "ص": ["a17", "أو"],
  "ض": ["a18", "أو نو"],
  "ط": ["a19", "تي"],
  "ظ": ["a20", "تي نو"],
  "ع": ["a21", "سي"],
  "غ": ["a22", "سي نو"],
  "ف": ["a23", "كو"],
  "ق": ["a24", "كو نو نو"],
  "ك": ["a25", "زو"],
  "ل": ["a26", "زو نو"],
  "م": ["a27", "زو را"],
  "ه": ["a28", "زو را را"],
  "ء": ["a29", "همزة"]
    };

    var LETTER_GAP = 0.025;   /* seconds between two symbols of one word */
    var WORD_GAP = 0.18;      /* seconds at a word separator */
    var LEAD = 0.06;
    var BASE = 'audio/';

    var ctx = null;
    var master = null;
    var buffers = {};
    var pending = {};
    var raw = {};
    var elementMode = false;

    function clipUrl(id) {
        var path = BASE + id + '.mp3';
        /* the Files preview serves a page from its own host behind a short lease
           that the page address carries; the published site has neither. */
        try {
            var lease = new URLSearchParams(window.location.search).get('lease');
            if (lease) return path + '?lease=' + encodeURIComponent(lease);
        } catch (e) { /* a plain page has no lease */ }
        return path;
    }

    function audioCtx() {
        if (ctx || elementMode) return ctx;
        var Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) { elementMode = true; return null; }
        try {
            ctx = new Ctor();
            master = ctx.createGain();
            master.gain.value = 0.9;
            master.connect(ctx.destination);
        } catch (e) {
            elementMode = true;
            ctx = null;
        }
        return ctx;
    }

    function fetchRaw(id) {
        if (raw[id]) return Promise.resolve(raw[id]);
        if (pending[id]) return pending[id];
        pending[id] = fetch(clipUrl(id)).then(function (res) {
            if (!res.ok) throw new Error('clip ' + id);
            return res.arrayBuffer();
        }).then(function (buf) {
            raw[id] = buf;
            return buf;
        }).catch(function () {
            return null;
        });
        return pending[id];
    }

    function decode(id) {
        if (buffers[id]) return Promise.resolve(buffers[id]);
        var c = audioCtx();
        if (!c) return Promise.resolve(null);
        return fetchRaw(id).then(function (buf) {
            if (!buf) return null;
            return new Promise(function (resolve) {
                c.decodeAudioData(buf.slice(0), function (decoded) {
                    buffers[id] = decoded;
                    resolve(decoded);
                }, function () {
                    resolve(null);
                });
            });
        });
    }

    function prefetch() {
        Object.keys(MAP).forEach(function (letter) { fetchRaw(MAP[letter][0]); });
    }

    function run(items) {
        if (!items.length) return;
        var c = audioCtx();
        if (!c || elementMode) { chain(items); return; }
        if (c.state === 'suspended') { c.resume().catch(function () {}); }
        var ids = [];
        items.forEach(function (item) { if (item.id && ids.indexOf(item.id) < 0) ids.push(item.id); });
        Promise.all(ids.map(decode)).then(function () {
            var at = c.currentTime + LEAD;
            var gap = 0;
            var started = false;
            items.forEach(function (item) {
                if (item.gap) { gap = Math.max(gap, item.gap); return; }
                var buf = buffers[item.id];
                if (!buf) return;
                if (started) at += gap || LETTER_GAP;
                var src = c.createBufferSource();
                src.buffer = buf;
                src.connect(master);
                src.start(at);
                mark(item.el, (at - c.currentTime) * 1000, buf.duration * 1000);
                at += buf.duration;
                started = true;
                gap = 0;
            });
        });
    }

    /* Fallback for browsers that refuse Web Audio: chain plain <audio> elements. */
    function chain(items) {
        var i = 0;
        function next() {
            while (i < items.length && items[i].gap) {
                var wait = items[i].gap * 1000;
                i += 1;
                window.setTimeout(next, wait);
                return;
            }
            if (i >= items.length) return;
            var item = items[i];
            i += 1;
            var el = new Audio(clipUrl(item.id));
            el.onended = next;
            el.onerror = next;
            if (item.el) mark(item.el, 0, 400);
            var p = el.play();
            if (p && p.catch) p.catch(next);
        }
        next();
    }

    /* keep a light on whatever is sounding right now */
    function mark(el, delay, length) {
        if (!el) return;
        window.setTimeout(function () {
            el.classList.add('nk-say-playing');
            window.setTimeout(function () { el.classList.remove('nk-say-playing'); }, Math.max(120, length));
        }, Math.max(0, delay));
    }

    function flash(el) {
        if (!el) return;
        el.classList.add('nk-say-on-it');
        window.setTimeout(function () { el.classList.remove('nk-say-on-it'); }, 220);
    }

    function playOne(id, el) {
        if (!id) return;
        flash(el);
        run([{ id: id, el: el }]);
    }

    /* One entry per symbol in reading order; {gap} marks a word separator. */
    function itemsFrom(root) {
        var items = [];
        if (!root) return items;
        var words = root.querySelectorAll('.nk-word');
        if (words.length) {
            Array.prototype.forEach.call(words, function (word, index) {
                if (index) items.push({ gap: WORD_GAP });
                Array.prototype.forEach.call(word.querySelectorAll('img.nk-glyph'), function (img) {
                    var entry = MAP[img.getAttribute('alt') || ''];
                    if (entry) items.push({ id: entry[0], el: img });
                });
            });
            return items;
        }
        Array.prototype.forEach.call(root.querySelectorAll('img.nk-glyph'), function (img) {
            var entry = MAP[img.getAttribute('alt') || ''];
            if (entry) items.push({ id: entry[0], el: img });
            else items.push({ gap: WORD_GAP });
        });
        return items;
    }

    function sayButton(label, getItems) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'nk-btn nk-btn-sm nk-sayall';
        b.textContent = label;
        b.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            run(getItems());
        });
        return b;
    }

    function decorate() {
        /* ▶ on every key-sheet cell */
        Array.prototype.forEach.call(document.querySelectorAll('.nk-cell'), function (cell) {
            if (cell.querySelector('.nk-say')) return;
            var img = cell.querySelector('img.nk-glyph');
            var letter = img ? (img.getAttribute('alt') || '') : '';
            var entry = MAP[letter];
            var badge = document.createElement('span');
            badge.className = 'nk-say';
            badge.setAttribute('role', 'button');
            badge.setAttribute('tabindex', '0');
            badge.setAttribute('aria-label', 'اسمع ' + (letter || 'الرمز'));
            badge.textContent = '▶';
            if (entry) {
                badge.setAttribute('data-audio', entry[0]);
                cell.setAttribute('data-say', entry[1]);
            } else {
                badge.style.display = 'none';
            }
            cell.appendChild(badge);
        });

        /* third switch: written pronunciation under each symbol */
        var sw = document.querySelector('.nk-switch');
        if (sw && !sw.querySelector('.nk-saymode-sw')) {
            var mode = document.createElement('button');
            mode.type = 'button';
            mode.className = 'nk-sw nk-saymode-sw';
            mode.textContent = 'بالنطق';
            mode.setAttribute('aria-pressed', 'false');
            mode.addEventListener('click', function () {
                var on = document.documentElement.classList.toggle('nk-saymode');
                mode.classList.toggle('is-on', on);
                mode.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            sw.appendChild(mode);
        }

        /* نطق for the strip built in the key sheet */
        var strip = document.querySelector('.nk-strip');
        var stripBtns = document.querySelector('.nk-stripwrap .nk-btns');
        if (strip && stripBtns && !stripBtns.querySelector('.nk-sayall')) {
            stripBtns.appendChild(sayButton('نطق', function () { return itemsFrom(strip); }));
        }

        /* نطق for the result of أكتب */
        Array.prototype.forEach.call(document.querySelectorAll('.nk-out'), function (out) {
            if (!out.querySelector('.nk-word')) return;
            var row = out.querySelector('.nk-copyrow') || out;
            if (row.querySelector('.nk-sayall')) return;
            row.insertBefore(sayButton('نطق', function () { return itemsFrom(out); }), row.firstChild);
        });
    }

    var scheduled = false;
    function queueDecorate() {
        if (scheduled) return;
        scheduled = true;
        window.setTimeout(function () {
            scheduled = false;
            decorate();
        }, 120);
    }

    /* Capture phase: a ▶ tap must play without adding the symbol to the strip. */
    document.addEventListener('click', function (ev) {
        var target = ev.target;
        if (!target || !target.closest) return;
        var badge = target.closest('.nk-say');
        if (badge) {
            ev.preventDefault();
            ev.stopPropagation();
            playOne(badge.getAttribute('data-audio'), badge);
            return;
        }
        var glyph = target.closest('img.nk-glyph');
        if (glyph) {
            var cls = glyph.className || '';
            if (cls.indexOf('nk-glyph-out') >= 0 || cls.indexOf('nk-glyph-tap') >= 0) {
                var entry = MAP[glyph.getAttribute('alt') || ''];
                if (entry) playOne(entry[0], glyph);
            }
        }
    }, true);

    document.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        var badge = ev.target && ev.target.closest ? ev.target.closest('.nk-say') : null;
        if (!badge) return;
        ev.preventDefault();
        ev.stopPropagation();
        playOne(badge.getAttribute('data-audio'), badge);
    }, true);

    function start() {
        prefetch();
        queueDecorate();
        var observer = new MutationObserver(queueDecorate);
        observer.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
