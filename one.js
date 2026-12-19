/* Nokveth · one box
   The whole page is one box: type Arabic and the symbols come out, type or
   paste a code and the Arabic comes out. Direction is decided from what is
   written — there is no toggle. The keyboard sits behind one small button.
   The cipher itself is the page's own mapping, copied here from the build so
   the two can never disagree. */

(function () {
    'use strict';

    /* ---- the cipher: families, dots, and the two code alphabets ---- */

    var FAMILIES = [
        { n: 1, letters: ['ا', 'د', 'ذ', 'ر', 'ز', 'و'] },
        { n: 2, letters: ['ب', 'ت', 'ث', 'ن', 'ي'] },
        { n: 3, letters: ['ح', 'خ', 'ج'] },
        { n: 4, letters: ['س', 'ش'] },
        { n: 5, letters: ['ص', 'ض'] },
        { n: 6, letters: ['ط', 'ظ'] },
        { n: 7, letters: ['ع', 'غ'] },
        { n: 8, letters: ['ف', 'ق'] },
        { n: 9, letters: ['ك', 'ل', 'م', 'ه'] }
    ];

    /* dots: [above, below] */
    var DOTS = {
        'ا': [0, 0], 'د': [1, 0], 'ذ': [2, 0], 'ر': [0, 1], 'ز': [0, 2], 'و': [3, 0],
        'ب': [0, 0], 'ت': [1, 0], 'ث': [2, 0], 'ن': [0, 1], 'ي': [0, 2],
        'ح': [0, 0], 'خ': [1, 0], 'ج': [0, 1],
        'س': [0, 0], 'ش': [3, 0],
        'ص': [0, 0], 'ض': [1, 0],
        'ط': [0, 0], 'ظ': [1, 0],
        'ع': [0, 0], 'غ': [1, 0],
        'ف': [0, 0], 'ق': [2, 0],
        'ك': [0, 0], 'ل': [1, 0], 'م': [0, 1], 'ه': [0, 2]
    };

    var FAMILY_OF = {};
    var LETTER_OF = {};
    FAMILIES.forEach(function (f) {
        f.letters.forEach(function (l) {
            FAMILY_OF[l] = f.n;
            LETTER_OF[f.n + '.' + DOTS[l][0] + ',' + DOTS[l][1]] = l;
        });
    });

    var FAMILY_CHAR = { 1: 'ı', 2: 'v', 3: 'j', 4: 'm', 5: 'o', 6: 't', 7: 'c', 8: 'q', 9: '>' };
    var CHAR_FAMILY = {};
    Object.keys(FAMILY_CHAR).forEach(function (k) { CHAR_FAMILY[FAMILY_CHAR[k]] = Number(k); });
    ['i', '|', '1', 'l', 'I'].forEach(function (c) { CHAR_FAMILY[c] = 1; });

    var TASHKEEL = /[\u064B-\u0652\u0670\u0640]/g;
    var SWAP = { 'ة': 'ه', 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ى': 'ي', 'ؤ': 'و', 'ئ': 'ي' };
    var ARABIC = /[\u0621-\u063A\u0641-\u064A]/;
    var HAS_ARABIC = /[\u0621-\u063A\u0641-\u064A]/;

    function normalize(text) {
        return String(text)
            .replace(TASHKEEL, '')
            .replace(/[ةأإآىؤئ]/g, function (c) { return SWAP[c] || c; });
    }

    function words(text) {
        return normalize(text).split(/\s+/).map(function (w) {
            var out = '';
            for (var i = 0; i < w.length; i += 1) {
                var c = w[i];
                if (c === 'ء' || ARABIC.test(c)) out += c;
            }
            return out;
        }).filter(function (w) { return w.length > 0; });
    }

    /* Arabic → the code people paste into a chat */
    function encodeSymbols(text) {
        return words(text).map(function (w) {
            var s = '';
            for (var i = 0; i < w.length; i += 1) {
                var c = w[i];
                if (c === 'ء') { s += '^'; continue; }
                var fam = FAMILY_OF[c];
                if (!fam) continue;
                s += FAMILY_CHAR[fam] + '·'.repeat(DOTS[c][0]) + ','.repeat(DOTS[c][1]);
            }
            return s;
        }).join(' ');
    }

    /* Arabic → the numeric code, which any keyboard can type */
    function encodeDigits(text) {
        return words(text).map(function (w) {
            var s = '';
            for (var i = 0; i < w.length; i += 1) {
                var c = w[i];
                if (c === 'ء') { s += 'V'; continue; }
                var fam = FAMILY_OF[c];
                if (!fam) continue;
                s += String(fam) + '.'.repeat(DOTS[c][0]) + ','.repeat(DOTS[c][1]);
            }
            return s;
        }).join(' ');
    }

    /* a code (either alphabet) → Arabic */
    function decode(text) {
        var src = String(text).replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); });

        var byWord = src.split(/\s+/).filter(Boolean);
        var numeric = '';
        var numericOk = false;
        byWord.forEach(function (w) {
            if (/^[vV]$/.test(w)) { numeric += 'ء'; numericOk = true; return; }
            var m = w.match(/^(\d)([.,]*)$/);
            if (!m) return;
            var up = (m[2].match(/\./g) || []).length;
            var down = (m[2].match(/,/g) || []).length;
            var letter = LETTER_OF[m[1] + '.' + up + ',' + down];
            if (letter) { numeric += letter; numericOk = true; }
        });
        if (numericOk) return numeric;

        var out = '';
        var i = 0;
        while (i < src.length) {
            var c = src[i];
            if (c === '^' || c === 'V') { out += 'ء'; i += 1; continue; }
            var fam = CHAR_FAMILY[c];
            if (!fam) {
                if (/\s/.test(c)) out += ' ';
                i += 1;
                continue;
            }
            i += 1;
            var above = 0;
            var below = 0;
            while (i < src.length && (src[i] === '·' || src[i] === ',' || src[i] === '.')) {
                if (src[i] === ',') below += 1; else above += 1;
                i += 1;
            }
            var found = LETTER_OF[fam + '.' + above + ',' + below];
            if (found) out += found;
        }
        return out.replace(/\s+/g, ' ').trim();
    }

    /* ---- the page's own keyboard glyphs, read once from the build ---- */

    var GLYPH = {};

    function wait(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    function tab(name) {
        var tabs = Array.prototype.slice.call(document.querySelectorAll('.nk-tab'));
        for (var i = 0; i < tabs.length; i += 1) {
            if (tabs[i].textContent.trim() === name) return tabs[i];
        }
        return null;
    }

    function openTab(name) {
        var t = tab(name);
        if (t) t.click();
    }

    async function readGlyphs() {
        for (var attempt = 0; attempt < 3; attempt += 1) {
            openTab('المفتاح');
            for (var i = 0; i < 12; i += 1) {
                await wait(120);
                if (document.querySelector('.nk-cell img.nk-glyph')) break;
            }
            Array.prototype.forEach.call(document.querySelectorAll('.nk-cell'), function (cell) {
                var letter = cell.querySelector('.nk-cellletter');
                var img = cell.querySelector('img.nk-glyph');
                if (letter && img && img.src) {
                    var key = letter.textContent.trim();
                    if (key.length === 1) GLYPH[key] = img.src;
                }
            });
            if (Object.keys(GLYPH).length >= 20) break;
        }
        openTab('أكتب');
        await wait(220);
    }

    /* ---- the page ---- */

    var box, field, out, value, tools, copyBtn, sayBtn, note, fileInput, kbHost, kbToggle;
    var copyText = '';
    var mode = '';

    function el(tag, cls, text) {
        var node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text) node.textContent = text;
        return node;
    }

    function build() {
        var page = el('div', 'one-page');
        page.dir = 'rtl';

        var title = el('h1', 'one-title', 'Nokveth Cipher');
        page.appendChild(title);

        box = el('div', 'one-box');

        var top = el('div', 'one-top');
        field = document.createElement('textarea');
        field.className = 'one-in';
        field.rows = 2;
        field.placeholder = 'اكتب هنا… مثال: نوكفيث';
        field.spellcheck = false;
        top.appendChild(field);

        var imageBtn = el('button', 'one-image');
        imageBtn.type = 'button';
        imageBtn.setAttribute('aria-label', 'إضافة صورة فيها شفرة');
        imageBtn.appendChild(el('span', 'one-imageicon', '▣'));
        imageBtn.appendChild(el('span', 'one-imagelabel', 'صورة'));
        top.appendChild(imageBtn);
        box.appendChild(top);

        out = el('div', 'one-out');
        out.hidden = true;
        value = el('div', 'one-value');
        out.appendChild(value);
        tools = el('div', 'one-tools');
        sayBtn = el('button', 'one-tool', 'نطق');
        sayBtn.type = 'button';
        copyBtn = el('button', 'one-tool', 'نسخ');
        copyBtn.type = 'button';
        tools.appendChild(sayBtn);
        tools.appendChild(copyBtn);
        out.appendChild(tools);
        box.appendChild(out);

        var kbWrap = el('div', 'one-kbwrap');
        kbToggle = el('button', 'one-kbtoggle', '⌨ الكيبورد');
        kbToggle.type = 'button';
        kbToggle.setAttribute('aria-expanded', 'false');
        kbWrap.appendChild(kbToggle);
        kbHost = el('div', 'one-kbhost');
        kbHost.hidden = true;
        kbWrap.appendChild(kbHost);
        box.appendChild(kbWrap);

        page.appendChild(box);

        note = el('p', 'one-note');
        note.hidden = true;
        page.appendChild(note);

        fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.hidden = true;
        page.appendChild(fileInput);

        document.body.appendChild(page);

        imageBtn.addEventListener('click', function () { fileInput.click(); });
        fileInput.addEventListener('change', function () {
            var file = fileInput.files && fileInput.files[0];
            fileInput.value = '';
            if (file) fromImage(file);
        });

        field.addEventListener('input', function () { render(); });

        copyBtn.addEventListener('click', function () {
            if (!copyText) return;
            var done = function () {
                copyBtn.textContent = 'اتنسخ ✓';
                setTimeout(function () { copyBtn.textContent = 'نسخ'; }, 1200);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(copyText).then(done, done);
            } else {
                done();
            }
        });

        sayBtn.addEventListener('click', function () {
            var say = document.querySelector('.nk-out .nk-sayall');
            if (say) say.click();
        });

        kbToggle.addEventListener('click', function () {
            var open = kbHost.hidden;
            kbHost.hidden = !open;
            kbToggle.textContent = open ? '⌨ اقفل الكيبورد' : '⌨ الكيبورد';
            kbToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open && !kbHost.childElementCount) {
                kbHost.appendChild(buildKeyboard());
                if (Object.keys(GLYPH).length < 20) {
                    readGlyphs().then(function () {
                        kbHost.textContent = '';
                        kbHost.appendChild(buildKeyboard());
                    });
                }
            }
        });

        document.documentElement.classList.add('one-on');
    }

    /* ---- the keyboard, behind the button ---- */

    var ROWS = [
        ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج'],
        ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'],
        ['ذ', 'ء', 'ء', 'ر', 'ت', 'ي', 'و', 'ز', 'ظ', 'د']
    ];

    function insert(text) {
        var start = field.selectionStart;
        var end = field.selectionEnd;
        var current = field.value || '';
        if (start === null || start === undefined) { start = current.length; end = current.length; }
        field.value = current.slice(0, start) + text + current.slice(end);
        var caret = start + text.length;
        field.setSelectionRange(caret, caret);
        field.focus();
        render();
    }

    function key(letter) {
        var b = el('button', 'one-key');
        b.type = 'button';
        b.setAttribute('aria-label', 'رمز ' + letter);
        if (GLYPH[letter]) {
            var img = document.createElement('img');
            img.src = GLYPH[letter];
            img.alt = letter;
            b.appendChild(img);
        }
        b.addEventListener('click', function () { insert(letter); });
        return b;
    }

    function buildKeyboard() {
        var kb = el('div', 'one-kb');
        kb.dir = 'ltr';
        ROWS.forEach(function (row) {
            var line = el('div', 'one-kbrow');
            row.forEach(function (letter) { line.appendChild(key(letter)); });
            kb.appendChild(line);
        });
        var del = el('button', 'one-key one-key-del', '⌫');
        del.type = 'button';
        del.setAttribute('aria-label', 'امسح');
        del.addEventListener('click', function () {
            var start = field.selectionStart;
            var end = field.selectionEnd;
            var current = field.value || '';
            if (start === null || start === undefined) { start = current.length; end = current.length; }
            if (start === 0 && end === 0) return;
            if (start === end) start = Math.max(0, start - 1);
            field.value = current.slice(0, start) + current.slice(end);
            field.setSelectionRange(start, start);
            field.focus();
            render();
        });
        kb.lastChild.appendChild(del);

        var bottom = el('div', 'one-kbrow one-kbbottom');
        var space = el('button', 'one-key one-key-space', 'مسافة');
        space.type = 'button';
        space.addEventListener('click', function () { insert(' '); });
        var enter = el('button', 'one-key one-key-enter', '↵');
        enter.type = 'button';
        enter.addEventListener('click', function () { insert('\n'); });
        bottom.appendChild(space);
        bottom.appendChild(enter);
        kb.appendChild(bottom);
        return kb;
    }

    /* ---- what the box shows ---- */

    function showNote(text) {
        if (!text) { note.hidden = true; note.textContent = ''; return; }
        note.textContent = text;
        note.hidden = false;
    }

    function clearResult() {
        out.hidden = true;
        value.textContent = '';
        copyText = '';
        mode = '';
        showNote('');
    }

    function syncToPage(text) {
        /* the page keeps its own copy so «نطق» has something to read */
        var pageField = document.querySelector('.nk-panel .nk-in');
        if (!pageField) return;
        var proto = pageField instanceof HTMLTextAreaElement
            ? HTMLTextAreaElement.prototype
            : HTMLInputElement.prototype;
        var desc = Object.getOwnPropertyDescriptor(proto, 'value');
        if (desc && desc.set) desc.set.call(pageField, text);
        else pageField.value = text;
        pageField.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function showArabic(text) {
        value.textContent = '';
        value.appendChild(el('div', 'one-arabic', text));
        copyText = text;
        mode = 'read';
        sayBtn.hidden = true;
        out.hidden = false;
    }

    function paintFromGlyphs(text) {
        var glyphs = el('div', 'one-glyphs');
        words(text).forEach(function (word) {
            var line = el('div', 'one-glyphword');
            for (var i = 0; i < word.length; i += 1) {
                var c = word[i];
                if (GLYPH[c]) {
                    var img = document.createElement('img');
                    img.src = GLYPH[c];
                    img.alt = c;
                    line.appendChild(img);
                }
            }
            glyphs.appendChild(line);
        });
        value.textContent = '';
        value.appendChild(glyphs);
    }

    /* the page renders the symbols itself; use its own output when it is there */
    function paintFromPage(text, tries) {
        var word = document.querySelector('.nk-out .nk-word');
        if (word && word.querySelectorAll('img').length) {
            var copy = word.cloneNode(true);
            copy.className = 'one-glyphs';
            value.textContent = '';
            value.appendChild(copy);
            return;
        }
        if (tries > 0) { setTimeout(function () { paintFromPage(text, tries - 1); }, 40); return; }
        paintFromGlyphs(text);
    }

    function showSymbols(text) {
        copyText = encodeDigits(text);
        mode = 'write';
        sayBtn.hidden = false;
        out.hidden = false;
        if (Object.keys(GLYPH).length >= 20) paintFromGlyphs(text);
        else paintFromPage(text, 8);
    }

    function render() {
        var text = field.value.trim();
        if (!text) { clearResult(); syncToPage(''); return; }
        if (HAS_ARABIC.test(text)) {
            showSymbols(text);
            syncToPage(text);
            return;
        }
        var arabic = decode(text);
        if (arabic) {
            showArabic(arabic);
            syncToPage('');
        } else {
            clearResult();
            syncToPage('');
        }
    }

    /* ---- a photo of a cipher ---- */

    async function fromImage(file) {
        showNote('بقرا الصورة…');
        openTab('صورة');
        await wait(300);

        var picker = document.querySelector('.nk-file:not([capture])') || document.querySelector('.nk-file');
        if (!picker) { showNote('الصورة مش متاحة دلوقتي.'); openTab('أكتب'); return; }

        try {
            var dt = new DataTransfer();
            dt.items.add(file);
            picker.files = dt.files;
            picker.dispatchEvent(new Event('change', { bubbles: true }));
        } catch (err) {
            showNote('الصورة مش راضية تتحمّل هنا.');
            openTab('أكتب');
            return;
        }

        await wait(500);
        var readBtn = null;
        var buttons = document.querySelectorAll('.nk-panel .nk-btn-primary');
        Array.prototype.forEach.call(buttons, function (b) {
            if (!readBtn && b.textContent.trim() === 'فكّها لوحده') readBtn = b;
        });
        if (!readBtn) { showNote('مش لاقي زرار الفك.'); openTab('أكتب'); return; }
        readBtn.click();

        var result = null;
        for (var i = 0; i < 48; i += 1) {
            await wait(250);
            var node = document.querySelector('.nk-autoresult .nk-result');
            if (node && node.textContent.trim()) { result = node.textContent.trim(); break; }
            var status = document.querySelector('.nk-panel .nk-hint[role="status"]');
            if (status && /مش واضحة|مش شايف|ERR/.test(status.textContent)) break;
        }

        if (result) {
            field.value = result;
            showArabic(result);
            syncToPage('');
            showNote('');
        } else {
            var hint = document.querySelector('.nk-panel .nk-hint[role="status"]');
            clearResult();
            showNote(hint && hint.textContent.trim()
                ? 'الصورة مش واضحة كفاية. جرّب صورة أوضح.'
                : 'مفيش رموز واضحة في الصورة دي.');
        }
        openTab('أكتب');
    }

    /* ---- start ---- */

    async function whenAppReady() {
        for (var i = 0; i < 80; i += 1) {
            if (document.querySelector('.nk-tab') && document.querySelector('.nk-panel .nk-in')) return true;
            await wait(150);
        }
        return false;
    }

    async function start() {
        await whenAppReady();
        build();
        await readGlyphs();
        render();
        field.focus();
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        setTimeout(start, 300);
    } else {
        document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 300); });
    }
})();
