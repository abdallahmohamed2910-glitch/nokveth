/* Nokveth · easy layer
   Trims the page down to what the user actually uses: the title, the box, the
   result, the keyboard and the switches. Everything is done on top of the
   page's own DOM, so nothing in the build is rewritten. */

(function () {
    'use strict';

    function $(sel, root) { return (root || document).querySelector(sel); }
    function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

    /* 1. every example on the page says Nokveth */
    function fixPlaceholders() {
        $$('input, textarea').forEach(function (el) {
            var now = el.getAttribute('placeholder');
            if (!now) return;
            var next = now;
            if (now.indexOf('عبدالله') !== -1) next = 'مثال: نوكفيث';
            else if (now.indexOf('اكتب هنا') === 0) next = 'اكتب هنا… مثال: نوكفيث';
            if (next !== now) el.setAttribute('placeholder', next);
        });
    }

    /* 2. «نسخ» and «صورة الشفرة» in one row */
    function copyButton() {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'nk-btn nk-btn-sm nk-copy';
        b.textContent = 'نسخ';
        b.addEventListener('click', function (ev) {
            ev.preventDefault();
            var pre = $('.nk-textout pre.nk-symbols');
            var text = pre ? pre.textContent.replace(/\s+$/, '') : '';
            if (!text) return;
            var done = function () {
                b.textContent = 'اتنسخ ✓';
                setTimeout(function () { b.textContent = 'نسخ'; }, 1200);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(done, done);
            } else {
                done();
            }
        });
        return b;
    }

    function groupActions() {
        var panel = $('.nk-panel');
        if (!panel) return;
        var primary = null;
        $$(':scope > button.nk-btn-primary', panel).forEach(function (b) {
            if (!primary) primary = b;
        });
        if (!primary) return;

        var row = $(':scope > .nk-actions', panel);
        if (row && row.contains(primary)) return;
        if (!row) {
            row = document.createElement('div');
            row.className = 'nk-actions';
            panel.insertBefore(row, primary);
        }
        row.appendChild(primary);
        if (!$('.nk-copy', row)) row.appendChild(copyButton());
    }

    /* 3. the key sheet's «كارت المفتاح» sits with the other small controls */
    function tidyKeySheet() {
        var panel = $('.nk-panel');
        if (!panel) return;
        if (!panel.querySelector('.nk-table')) return;
        var card = $(':scope > button.nk-btn-primary', panel);
        var row = panel.querySelector('.nk-stripwrap .nk-btns');
        if (!card || !row || row.contains(card)) return;
        card.className = 'nk-btn nk-btn-sm nk-btn-primary';
        row.appendChild(card);
    }

    /* 4. the tour stays, with a short label instead of a sentence */
    function tidyTour() {
        var b = $('.nk-tourbtn');
        if (!b) return;
        if (b.getAttribute('data-short') === '1') return;
        var play = b.querySelector('.nk-tourbtnplay');
        b.textContent = '';
        if (play) b.appendChild(play);
        var label = document.createElement('span');
        label.className = 'nk-tourbtnlabel';
        label.textContent = 'شرح';
        b.appendChild(label);
        b.setAttribute('data-short', '1');
    }

    function run() {
        fixPlaceholders();
        tidyTour();
        tidyKeySheet();
        groupActions();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run);
    } else {
        run();
    }

    var pending = false;
    var observer = new MutationObserver(function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () {
            pending = false;
            run();
        });
    });

    function watch() {
        if (!document.body) return;
        observer.observe(document.body, { childList: true, subtree: true });
        run();
    }

    if (document.body) watch();
    else document.addEventListener('DOMContentLoaded', watch);
})();
