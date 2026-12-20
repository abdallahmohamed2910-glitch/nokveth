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

    var FAMILY_CHAR = { 1: 'i', 2: 'v', 3: 'j', 4: 'm', 5: 'o', 6: 't', 7: 'c', 8: 'q', 9: '>' };
    var CHAR_FAMILY = {};
    Object.keys(FAMILY_CHAR).forEach(function (k) { CHAR_FAMILY[FAMILY_CHAR[k]] = Number(k); });
    ['i', '|', '1', 'l', 'I'].forEach(function (c) { CHAR_FAMILY[c] = 1; });

    var TASHKEEL = /[\u064B-\u0652\u0670\u0640]/g;
    var SWAP = { 'ة': 'ه', 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ى': 'ي', 'ؤ': 'و', 'ئ': 'ي' };
    var ARABIC = /[\u0621-\u063A\u0641-\u064A]/;
    var HAS_ARABIC = /[\u0621-\u063A\u0641-\u064A]/;

    function squash(text) {
        return normalize(text).replace(/[^\u0621-\u064A]/g, '');
    }

    function normalize(text) {
        return String(text)
            .replace(TASHKEEL, '')
            .replace(/[ةأإآىؤئ]/g, function (c) { return SWAP[c] || c; });
    }

    function words(text) {
        return normalize(String(text).replace(/[\/\\|,،]+/g, ' ')).split(/\s+/).map(function (w) {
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
                s += FAMILY_CHAR[fam] + '.'.repeat(DOTS[c][0]) + ','.repeat(DOTS[c][1]);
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

        /* the numeric code, written with or without spaces between letters */
        if (/[0-9]/.test(src)) {
            var digits = '';
            var got = false;
            var p = 0;
            while (p < src.length) {
                var ch = src[p];
                if (/[0-9]/.test(ch)) {
                    p += 1;
                    var up = 0;
                    var down = 0;
                    while (p < src.length && (src[p] === '.' || src[p] === ',')) {
                        if (src[p] === ',') down += 1; else up += 1;
                        p += 1;
                    }
                    var found = LETTER_OF[ch + '.' + up + ',' + down];
                    if (found) { digits += found; got = true; }
                    continue;
                }
                if (ch === 'V' || ch === 'v') { digits += 'ء'; got = true; p += 1; continue; }
                if (/\s/.test(ch)) digits += ' ';
                p += 1;
            }
            if (got) return digits.replace(/\s+/g, ' ').trim();
        }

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

    /* the word separator, drawn in the same hand as the glyphs */
    var SEP_SRC = 'data:image/png;base64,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';

    GLYPH['/'] = SEP_SRC;

    /* the build's hamza fills its little box corner to corner, so next to the other
       glyphs it reads twice their size. This one keeps the same drawing in the same
       212x298 box as every other glyph, at the same visual weight. */
    var HAMZA_SRC = 'data:image/png;base64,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';

    function wait(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    /* a tour wait that gives up the moment the step changes, so nothing ever hangs */
    var tourSeq = 0;
    function tw(ms) {
        var my = tourSeq;
        return new Promise(function (resolve) {
            var done = false;
            var iv = null;
            var to = setTimeout(function () {
                if (done) return;
                done = true;
                if (iv) clearInterval(iv);
                resolve(true);
            }, ms);
            iv = setInterval(function () {
                if (done) return;
                if (my !== tourSeq) {
                    done = true;
                    clearTimeout(to);
                    clearInterval(iv);
                    resolve(false);
                }
            }, 40);
        });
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
            GLYPH['ء'] = HAMZA_SRC;
            if (Object.keys(GLYPH).length >= 20) break;
        }
        openTab('أكتب');
        await wait(220);
    }


    /* ---- الافتتاحية: the build's own opening, restored as it was ---- */

    var SPLASH_SHOWN = false;

    function openSplash() {
        if (SPLASH_SHOWN) return;
        SPLASH_SHOWN = true;
        var intro = el('div', 'nk-intro');
        intro.setAttribute('role', 'presentation');
        intro.appendChild(el('div', 'nk-intro-veil'));
        intro.appendChild(el('div', 'nk-intro-glow'));
        var inner = el('div', 'nk-intro-inner');
        var mark = el('div', 'nk-intro-mark');
        mark.setAttribute('aria-label', 'NOKVETH');
        'NOKVETH'.split('').forEach(function (ch, i) {
            var sp = el('span', 'nk-intro-letter', ch);
            sp.style.animationDelay = (0.15 + i * 0.08).toFixed(2) + 's';
            mark.appendChild(sp);
        });
        inner.appendChild(mark);
        inner.appendChild(el('p', 'nk-intro-line', 'An idea. A creation. A design.'));
        inner.appendChild(el('div', 'nk-intro-rule'));
        var card = el('div', 'nk-intro-card');
        card.appendChild(el('span', 'nk-intro-role', 'Programmer & designer'));
        card.appendChild(el('span', 'nk-intro-name', 'AbdAllah Mohamed'));
        inner.appendChild(card);
        intro.appendChild(inner);
        intro.appendChild(el('div', 'nk-intro-wash'));
        document.body.appendChild(intro);

        setTimeout(function () {
            intro.classList.add('is-leaving');
            var page = document.querySelector('.one-page');
            if (page) {
                page.classList.add('is-opening');
                setTimeout(function () { page.classList.remove('is-opening'); }, 1900);
            }
        }, 5000);
        setTimeout(function () {
            if (intro.parentNode) intro.parentNode.removeChild(intro);
        }, 6900);
    }

    openSplash();

    /* ---- the page ---- */

    var LETTERS = ['ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش',
        'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي'];

    var FAMILY_ROWS = [
        ['ا', 'د', 'ذ', 'ر', 'ز', 'و'],
        ['ب', 'ت', 'ث', 'ن', 'ي'],
        ['ح', 'خ', 'ج'],
        ['س', 'ش'],
        ['ص', 'ض'],
        ['ط', 'ظ'],
        ['ع', 'غ'],
        ['ف', 'ق'],
        ['ك', 'ل', 'م', 'ه']
    ];

    /* the families, in the keypad's own order, with the build's names for the shapes */
    var FAM_NAME = {
        1: 'العصاية', 2: 'القوس', 3: 'الخطاف', 4: 'السنان', 5: 'الحلقة',
        6: 'الشاكوش', 7: 'القبة', 8: 'المصاصة', 9: 'الزاوية'
    };

    function keyRows() {
        return FAMILIES.map(function (f) {
            return { n: f.n, name: FAM_NAME[f.n] || '', letters: f.letters.slice() };
        });
    }

    /* what the recorded voice says for each letter, word for word */
    var SAY = {
        'ا': 'آه', 'د': 'آه نو', 'ذ': 'آه نو نو', 'ر': 'آه را', 'ز': 'آه را را', 'و': 'آه نو نو نو',
        'ب': 'ڤي', 'ت': 'ڤي نو', 'ث': 'ڤي نو نو', 'ن': 'ڤي را', 'ي': 'ڤي را را',
        'ح': 'جي', 'خ': 'جي نو', 'ج': 'جي را',
        'س': 'إم', 'ش': 'إم نو نو نو',
        'ص': 'أو', 'ض': 'أو نو',
        'ط': 'تي', 'ظ': 'تي نو',
        'ع': 'سي', 'غ': 'سي نو',
        'ف': 'كو', 'ق': 'كو نو نو',
        'ك': 'زو', 'ل': 'زو نو', 'م': 'زو را', 'ه': 'زو را را'
    };

    /* how the symbol itself is said: where its dots sit around the shape */
    function dotsText(letter) {
        var d = DOTS[letter] || [0, 0];
        if (!d[0] && !d[1]) return 'بدون نقط';
        var n = d[0] || d[1];
        var count = n === 1 ? 'نقطة' : (n === 2 ? 'نقطتين' : 'تلات نقط');
        return count + (d[0] ? ' فوق' : ' تحت');
    }

    function keyCanvas(withPron) {
        var W = 1080;
        var H = 1900;
        var rows = keyRows();
        var all = [];
        rows.forEach(function (r) { r.letters.forEach(function (l) { all.push(l); }); });
        return Promise.all(all.map(loadGlyph)).then(function () {
            var cv = document.createElement('canvas');
            cv.width = W;
            cv.height = H;
            var g = cv.getContext('2d');

            /* warm black, lit in gold from above and in red through the middle */
            g.fillStyle = '#120a08';
            g.fillRect(0, 0, W, H);
            var gold = g.createRadialGradient(W / 2, H * 0.28, 80, W / 2, H * 0.28, W * 0.9);
            gold.addColorStop(0, 'rgba(201, 162, 74, 0.18)');
            gold.addColorStop(0.55, 'rgba(201, 162, 74, 0.05)');
            gold.addColorStop(1, 'rgba(201, 162, 74, 0)');
            g.fillStyle = gold;
            g.fillRect(0, 0, W, H);
            var red = g.createRadialGradient(W / 2, H * 0.62, 60, W / 2, H * 0.62, W * 0.8);
            red.addColorStop(0, 'rgba(232, 64, 47, 0.10)');
            red.addColorStop(1, 'rgba(232, 64, 47, 0)');
            g.fillStyle = red;
            g.fillRect(0, 0, W, H);

            /* the frame: doubled gold, a diamond at each corner */
            g.strokeStyle = '#c9a24a';
            g.lineWidth = 3;
            g.strokeRect(32, 32, W - 64, H - 64);
            g.strokeStyle = 'rgba(201, 162, 74, 0.45)';
            g.lineWidth = 1.5;
            g.strokeRect(48, 48, W - 96, H - 96);
            [[32, 32], [W - 32, 32], [32, H - 32], [W - 32, H - 32]].forEach(function (p) {
                g.save();
                g.translate(p[0], p[1]);
                g.rotate(Math.PI / 4);
                g.fillStyle = '#c9a24a';
                g.fillRect(-7, -7, 14, 14);
                g.strokeStyle = '#120a08';
                g.lineWidth = 2;
                g.strokeRect(-7, -7, 14, 14);
                g.restore();
            });

            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillStyle = '#f7edda';
            g.font = '600 56px Aime, Georgia, serif';
            try { g.letterSpacing = '18px'; } catch (e) { /* older engines */ }
            g.fillText('NOKVETH', W / 2, 146);
            try { g.letterSpacing = '0px'; } catch (e) { /* older engines */ }
            g.fillStyle = 'rgba(201, 162, 74, 0.85)';
            g.fillRect(W / 2 - 72, 190, 144, 2);
            g.direction = 'rtl';
            g.fillStyle = 'rgba(201, 162, 74, 0.9)';
            g.font = naskh(27);
            g.fillText('المفتاح', W / 2, 224);
            g.direction = 'ltr';

            var left = 96;
            var right = W - 96;
            var cols = 6;
            var cellW = (right - left) / cols;
            var top = 250;
            var bottom = H - 110;
            var blockH = (bottom - top) / rows.length;

            /* glyph, then the letter, then its sound, with air before the rule */
            var glyphH = 40;
            var ls = 21;
            var ps = 15;
            var contentH = glyphH + 7 + ls + 4 + (withPron ? ps : 0);

            rows.forEach(function (row, ri) {
                var y0 = top + blockH * ri;

                /* the number in a gold ring, the family name beside it */
                g.beginPath();
                g.arc(right - 14, y0 + 22, 15, 0, Math.PI * 2);
                g.strokeStyle = 'rgba(201, 162, 74, 0.8)';
                g.lineWidth = 1.5;
                g.stroke();
                g.fillStyle = '#c9a24a';
                g.font = naskh(18);
                g.textAlign = 'center';
                g.fillText(String(row.n), right - 14, y0 + 23);

                g.direction = 'rtl';
                g.textAlign = 'right';
                g.fillStyle = 'rgba(201, 162, 74, 0.95)';
                g.font = naskh(28);
                g.fillText(row.name, right - 38, y0 + 23);
                g.direction = 'ltr';
                g.textAlign = 'center';

                var cy = y0 + blockH - 14 - 34 - contentH;

                row.letters.forEach(function (letter, ci) {
                    var cx = right - cellW * (ci + 0.5);
                    var img = GLYPH_IMG[letter];
                    if (img) {
                        var gw = glyphH * (img.width / img.height);
                        g.drawImage(img, cx - gw / 2, cy, gw, glyphH);
                    }
                    var y = cy + glyphH + 7;
                    g.direction = 'rtl';
                    g.fillStyle = 'rgba(247, 237, 218, 0.95)';
                    g.font = naskh(ls);
                    g.fillText(letter, cx, y + ls / 2);
                    if (withPron) {
                        g.fillStyle = 'rgba(201, 162, 74, 0.75)';
                        g.font = naskh(ps);
                        g.fillText(SAY[letter] || '', cx, y + ls + 4 + ps / 2);
                    }
                    g.direction = 'ltr';
                });

                /* the rule sits well below the sound, a separator between families */
                if (ri < rows.length - 1) {
                    g.strokeStyle = 'rgba(201, 162, 74, 0.18)';
                    g.lineWidth = 1;
                    g.beginPath();
                    g.moveTo(left, y0 + blockH - 14);
                    g.lineTo(right, y0 + blockH - 14);
                    g.stroke();
                }
            });

            g.textAlign = 'center';
            g.fillStyle = 'rgba(201, 162, 74, 0.55)';
            g.font = '500 15px Aime, Georgia, serif';
            try { g.letterSpacing = '7px'; } catch (e) { /* older engines */ }
            g.fillText('NOKVETH CIPHER', W / 2, H - 58);
            try { g.letterSpacing = '0px'; } catch (e) { /* older engines */ }

            return cv;
        });
    }

    var CHALLENGE_WORDS = [
        'سلام', 'قهوة', 'شاي', 'سكر', 'لبن', 'عيش', 'جبنة', 'طماطم', 'بطاطس', 'فراخ',
        'لحمة', 'رز', 'مكرونة', 'شوربة', 'سلطة', 'فاكهة', 'موز', 'تفاح', 'عنب', 'بطيخ',
        'مية', 'عصير', 'فطار', 'غدا', 'عشا', 'مطبخ', 'سرير', 'كرسي', 'شباك', 'باب',
        'مفتاح', 'تليفون', 'شاحن', 'شغل', 'مكتب', 'ورقة', 'قلم', 'شنطة', 'عربية', 'تاكسي',
        'اتوبيس', 'مترو', 'طريق', 'شارع', 'ميدان', 'سوق', 'دكان', 'صيدلية', 'مستشفى', 'دكتور',
        'دوا', 'برد', 'تعبان', 'كويس', 'حلو', 'وحش', 'كبير', 'صغير', 'طويل', 'قصير',
        'جديد', 'قديم', 'رخيص', 'غالي', 'سريع', 'هادي', 'زحمة', 'شمس', 'قمر', 'نجوم',
        'سما', 'بحر', 'شط', 'رمل', 'هوا', 'شتا', 'صيف', 'مطر', 'سحاب', 'جبل',
        'نهر', 'شجرة', 'وردة', 'عصفور', 'قطة', 'كلب', 'سمكة', 'حصان', 'فيل', 'نمله',
        'مدرسة', 'جامعة', 'امتحان', 'كتاب', 'حكاية', 'صورة', 'لون', 'صوت', 'حلم', 'فكرة',
        'مشوار', 'اجازة', 'سفر', 'حقيبة', 'فندق', 'مطعم', 'كشري', 'فول', 'طعمية', 'حلويات',
        'ساعة', 'مراية', 'دولاب', 'شبكة', 'نور', 'ليل', 'صبح', 'ضحكة', 'قلب', 'قهوجي'
    ];

    var CHALLENGE_PAIRS = [
        'صباح الخير', 'مساء الخير', 'كوباية شاي', 'فنجان قهوة', 'عيش طازة', 'لبن رايب',
        'عربية جديدة', 'طريق طويل', 'شغل كتير', 'يوم جميل', 'ليل هادي', 'هوا بارد',
        'شمس قوية', 'بحر واسع', 'قمر منور', 'كلمة سر', 'مفتاح البيت', 'باب مفتوح',
        'شباك مقفول', 'تليفون جديد', 'شاحن سريع', 'ورقة بيضا', 'قلم ازرق', 'شنطة كبيرة',
        'سوق مزدحم', 'شارع ضيق', 'مستشفى قريب', 'دكتور شاطر', 'دوا غالي', 'صورة قديمة',
        'حكاية حلوة', 'فكرة جديدة', 'مشوار طويل', 'اجازة قصيرة', 'سفر بعيد', 'فندق نضيف',
        'مطعم زحمة', 'كشري حلو', 'فول وطعمية', 'ساعة جديدة', 'مراية كبيرة', 'اوضة صغيرة',
        'مطبخ نضيف', 'قهوة سادة', 'شاي بلبن', 'عصير مانجة', 'بطيخ بارد', 'سمكة مشوية'
    ];

    var CHALLENGE_LINES = [
        'الجو حر النهاردة', 'انا رايح الشغل', 'نفسي في قهوة', 'الاكل جاهز',
        'ممكن مية لو سمحت', 'الطريق زحمة اوي', 'الشغل خلص بدري', 'نازل السوق بعد شوية',
        'حجزت تذكرة القطر', 'الفطار الساعة تسعة', 'الجو هادي والدنيا حلوة', 'الامتحان قرب خلاص',
        'عايز ارتاح شوية', 'هات لي الشنطة', 'الموبايل رن', 'صاحبي جاي بكرة',
        'عندنا عزومة النهاردة', 'الفيلم حلو اوي', 'محتاج مساعدة بسيطة', 'الشغل بياخد وقته',
        'الدنيا برد في الشتا', 'بحب القهوة الصبح', 'قاعد في البيت', 'بنلعب كورة بعد الضهر',
        'الولد راح المدرسة', 'الاكل خلص بسرعة', 'الشمس طلعت بدري', 'القطر اتأخر',
        'المطعم زحمة جدا', 'عايز احجز اوضة', 'التليفون مش شغال', 'النت واقع تاني'
    ];

    var CHALLENGE_TEXTS = [
        'صباح الخير يا صاحبي. عامل ايه النهاردة؟ انا رايح الشغل بدري، والطريق كان هادي. بعد الضهر هعدي عليك ناخد قهوة سوا.',
        'امبارح كنا في السوق. اشترينا فاكهة وخضار وعيش. البائع كان راجل طيب وضحك معانا. رجعنا البيت متأخر والدنيا كانت برد.',
        'الامتحان قرب خلاص. قاعد اراجع كل يوم ساعتين. بعد ما اخلص هسافر ارتاح عند جدتي في القرية. هناك الدنيا هادية والهوا نضيف.',
        'الحوار بيني وبين اخويا: قلت له هات المفتاح. قال لي انا مش لاقيه. قلت له دوّر في الشنطة. لقاه تحت الكتاب. ضحكنا وخرجنا.',
        'النهاردة الجو حر جدا. قعدت في البيت اشرب شاي بارد. العصر نزلت المشوار اللي ورايا. رجعت لقيت العشا جاهز.',
        'عندنا عزومة بكرة. ماما بتعمل كشري وطعمية وسلطة. انا هجيب الحلويات من الدكان. صاحبي وعد يجي بدري يساعد.',
        'القطر اتأخر ساعة. قعدت على الرصيف اقرا كتاب. جنبي راجل كبير حكى لي حكاية عن بحر اسكندرية. لما القطر جي كنا صحاب.',
        'بحب الصبح. الشمس بتطلع ورا الجبل، والعصفور بيغني. بشرب قهوة سادة وانا ببص على الطريق. بعد كده ببدا شغلي ونفسي مرتاح.'
    ];

    var TABS = [
        { id: 'decode', label: 'فك الشفرة' },
        { id: 'learn', label: 'تعلم' },
        { id: 'random', label: 'تحدي<br>عشوائي' },
        { id: 'code', label: 'تحدي<br>بكود' }
    ];

    var TOUR = [
        { tab: 'decode', selNow: function () { return document.querySelector('.one-head'); },
          t: 'نوكفيث إيه؟', wait: 120,
          p: 'نوكفيث شفرة من تصميمنا: كل حرف عربي له رمز، والرموز متلمّة في ٩ عائلات كل واحدة شكلها واحد والفرق بينها في النقط. الصفحة بتحوّل العربي لرموز وبالعكس، وتعلّمك الرموز وأصواتها، وتحديك تحل شفرات، وتخليك تبعت تحدي لصاحبك. الجولة دي هتعدّي على كل حاجة في الموقع خطوة خطوة.' },
        { tab: 'decode', selNow: function () { return document.querySelector('.one-tabs'); },
          t: 'أربع تابات', wait: 120,
          p: 'الصفحة أربع تابات: «فك الشفرة» للكتابة والترجمة، «تعلم» للحروف وأصواتها وصورة المفتاح، «تحدي عشوائي» للتحديات، و«تحدي بكود» عشان تبعت تحدي لصاحبك. الجولة بتعدّي عليهم كلهم.' },

        /* ---- أكتب: من العربي للرموز ---- */
        { tab: 'decode', sel: '.one-in', t: 'اكتب هنا', wait: 140,
          p: 'اكتب أي كلام عربي هنا ورموزه تطلع على طول تحت. بنكتب «نوكفيث» حرف حرف — بص على السطر اللي تحت.',
          act: async function () {
              var w = 'نوكفيث';
              var f = ui.field;
              f.value = '';
              f.dispatchEvent(new Event('input', { bubbles: true }));
              if (!(await tw(120))) return;
              for (var i = 1; i <= w.length; i += 1) {
                  f.value = w.slice(0, i);
                  f.dispatchEvent(new Event('input', { bubbles: true }));
                  if (!(await tw(70))) return;
              }
          } },
        { tab: 'decode', sel: '.one-out', t: 'الرموز بتطلع هنا', sym: 'نوكفيث', wait: 160,
          p: 'شكل «نوكفيث» بالرموز. كل حرف له رمز، والفاصل الصغير بين كل كلمة واللي بعدها.' },
        { tab: 'decode', sel: '.one-kbtoggle', t: 'الكيبورد', wait: 200,
          p: 'كيبورد الرموز مخفي في الزرار ده. دوس عليه يفتح، وتدوس تاني يقفل.',
          act: async function () {
              if (ui.kbToggle && ui.kbHost && ui.kbHost.hidden) ui.kbToggle.click();
              await tw(180);
          } },
        { tab: 'decode', sel: '.one-kb', t: 'كل مفتاح رمز', wait: 200,
          p: 'كل مفتاح رمز وبيكتب حرفه في الخانة. تحت: ⌫ يمسح، «نسخ» ياخد الكود أرقام، «مسافة»، «نطق» يقرا الكلمة بصوت عالي، و↵ سطر جديد.',
          act: async function () {
              var pick = ['ن', 'و', 'ك'];
              for (var i = 0; i < pick.length; i += 1) {
                  var b = ui.kbHost ? ui.kbHost.querySelector('.one-key[aria-label="رمز ' + pick[i] + '"]') : null;
                  if (b) b.click();
                  if (!(await tw(150))) return;
              }
          } },
        { tab: 'decode', sel: '.one-image', t: 'صورة فيها شفرة', wait: 120,
          p: 'لو الشفرة مكتوبة بخط الإيد على ورقة، دوس هنا واختار الصورة أو صوّرها بالكاميرا. الصورة تفضل ظاهرة فوق، والكلمة اللي فيها تطلع تحتها.' },
        { tab: 'decode', sel: '.one-tools .one-tool:last-child', t: 'طبع الشفرة', wait: 260,
          selNow: function () { return document.querySelector('.one-posterwrap') || null; },
          p: '«طبع الشفرة» بتعمل صورة كاملة: رموز الكلمة، وتحتها الإجابة لو دوست «الترجمة»، وخانة تكتب فيها توقيعك قبل ما تحفظها.',
          act: async function () {
              if (ui.printBtn) ui.printBtn.click();
              await tw(240);
          },
          leave: function () { closeVeils(); } },
        { tab: 'decode', sel: '.one-tools', t: 'بالعكس كمان', wait: 220,
          p: 'لو كتبت الكود (أرقام) بدل العربي، الصفحة تفهمه وترجّعه عربي. «الترجمة» بتظهر العربي وتخفيه زي ما تحب.',
          act: async function () {
              var f = ui.field;
              f.value = encodeDigits('نوكفيث');
              f.dispatchEvent(new Event('input', { bubbles: true }));
              await tw(200);
          } },

        /* ---- تعلم ---- */
        { tab: 'learn', sel: function () { return document.querySelector('.one-keycard') || null; },
          t: 'صورة المفتاح', wait: 320,
          p: '«صورة المفتاح» تنزّل الشفرة كلها صورة واحدة بالتصميم الدهبي: نسخة بالترجمة ونسخة بالنطق. دوس على اللي تحبه وينزل على جهازك.',
          act: async function () {
              var b = ui.panels.learn ? ui.panels.learn.querySelector('.one-keybtn') : null;
              if (b) b.click();
              await tw(280);
          },
          leave: function () { closeVeils(); } },
        { tab: 'learn', sel: '.one-grid', t: 'كل حرف وصوته', wait: 140,
          p: 'دوس على أي حرف تسمع صوته. بنضغط «ن» دلوقتي — سمعت الصوت؟',
          act: async function () {
              var cell = ui.grid ? ui.grid.children[LETTERS.indexOf('ن')] : null;
              if (cell) {
                  var img = cell.querySelector('img');
                  (img || cell).click();
              }
              await tw(120);
          } },
        { tab: 'learn', sel: '.one-fams', t: 'العائلات', wait: 140,
          p: 'الحروف بتتلم في عائلات، كل عائلة رمزها واحد والفرق في النقط. دوس على العائلة تسمع كل حروفها ورا بعض.',
          act: async function () {
              var f = ui.fams ? ui.fams.children[0] : null;
              if (f) {
                  var img = f.querySelector('img');
                  (img || f).click();
              }
              await tw(120);
          } },

        /* ---- تحدي عشوائي ---- */
        { tab: 'random', sel: '.one-dirs', t: 'اتجاه التحدي', wait: 260,
          p: '«التحدي حروف»: تشوف رموز وتكتب الكلمة بحروفها. «التحدي رموز»: تشوف الكلمة وتطلّع رموزها من كيبورد الرموز.',
          act: async function () {
              var chips = ui.dirs ? ui.dirs.querySelectorAll('.one-chip') : [];
              if (chips[1]) chips[1].click();
              if (!(await tw(300))) return;
              if (chips[0]) chips[0].click();
              await tw(220);
          } },
        { tab: 'random', sel: '.one-levels', t: 'الصعوبة', wait: 260,
          p: 'أربع درجات: سهل كلمة واحدة، متوسط كلمتين، صعب جملة، ونوكفيث قطعة كبيرة بعدّاد وقت.',
          act: async function () {
              var b = ui.panels.random ? ui.panels.random.querySelector('.one-level[data-level="easy"]') : null;
              if (b) b.click();
              await tw(240);
          } },
        { tab: 'random', sel: '.one-chal', t: 'حل التحدي', wait: 200,
          p: 'اكتب إجابتك ودوس «تحقق». لو وقفت دوس «شوف الحل» يوريك الإجابة. بنحل واحدة قدامك.',
          act: async function () {
              if (!state.chalWord) newChallenge();
              if (!(await tw(220))) return;
              ui.chalIn.value = state.chalWord;
              ui.chalIn.dispatchEvent(new Event('input', { bubbles: true }));
              var b = byText(ui.chalBox, 'تحقق');
              if (b) b.click();
              await tw(220);
          } },
        { tab: 'random', sel: '.one-levels', t: 'تحدي نوكفيث', wait: 200,
          p: '«نوكفيث» أصعب درجة: قطعة كبيرة والوقت بيعد لفوق. بنبدّل عليها ونحلها — خد بالك من الزرار اللي بيظهر بعد الحل.',
          act: async function () {
              var b = ui.panels.random ? ui.panels.random.querySelector('.one-level[data-level="nokveth"]') : null;
              if (b) b.click();
              if (!(await tw(900))) return;
              ui.chalIn.value = state.chalWord;
              ui.chalIn.dispatchEvent(new Event('input', { bubbles: true }));
              var c = byText(ui.chalBox, 'تحقق');
              if (c) c.click();
              await tw(320);
          } },
        { tab: 'random', sel: function () { return document.querySelector('.one-posterwrap') || ui.chalAch || null; },
          t: 'صورة الإنجاز', wait: 340,
          p: 'صورة الإنجاز: الشفرة اللي كانت معروضة، الإجابة اللي كتبتها، والوقت. وفي خانة تحت تكتب فيها توقيعك — بنكتب NOKVETH ونشوفه على الصورة.',
          act: async function () {
              if (!ui.chalAch || ui.chalAch.hidden) return;
              ui.chalAch.click();
              if (!(await tw(280))) return;
              var sig = document.querySelector('.one-sig');
              if (sig) {
                  sig.value = 'NOKVETH';
                  sig.dispatchEvent(new Event('input', { bubbles: true }));
              }
              await tw(280);
          },
          leave: function () { closeVeils(); } },

        /* ---- تحدي بكود ---- */
        { tab: 'code', sel: '.one-modes', t: 'تحدي بكود', wait: 300,
          p: '«اعمل تحدي» تطلّع كود ولينك تبعته لصاحبك، و«افتح تحدي» تلعب كود حد بعتهولك. بنعمل كود لكلمة «نوكفيث».',
          act: async function () {
              var mk = byText(ui.panels.code, 'اعمل تحدي');
              if (mk) mk.click();
              if (!(await tw(180))) return;
              if (ui.makeIn) {
                  ui.makeIn.value = 'نوكفيث';
                  ui.makeIn.dispatchEvent(new Event('input', { bubbles: true }));
              }
              var go = byText(ui.panels.code, 'اعمل الكود');
              if (go) go.click();
              await tw(220);
          } },
        { tab: 'code', sel: '.one-out', t: 'الكود واللينك', wait: 160,
          p: 'الكود فيه الاتجاه والوقت والرموز. دوس «نسخ الكود» أو «نسخ اللينك» وابعته. اللي يستلمه يفتح «افتح تحدي» ويلعب.' },

        /* ---- خلصنا ---- */
        { tab: 'decode', selNow: function () { return document.querySelector('.one-tourbtn'); },
          t: 'خلصنا الجولة', wait: 120,
          p: 'دي الجولة كلها: الكتابة والرموز، الكيبورد وأزراره، صورة الشفرة، الترجمة، طبع الشفرة، صورة المفتاح، أصوات الحروف والعائلات، التحديات وحلّها، صورة الإنجاز وتوقيعك، والتحدي بالكود. تعيدها في أي وقت من الزرار ده.' }
    ];

    var state = {
        chalDir: 'A',
        chalDirNow: 'A',
        chalLetters: '', word: '', mode: '', photo: null, chalWord: '', level: 'easy', codeMode: 'open', showTrans: false, chalMin: 2 };
    var ui = {};

    function el(tag, cls, text) {
        var node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }

    function svg(path) {
        var wrap = document.createElement('span');
        wrap.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" '
            + 'stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
        return wrap.firstChild;
    }

    function glyphImg(letter, tap) {
        if (!GLYPH[letter]) return null;
        var img = document.createElement('img');
        img.className = tap ? 'nk-glyph nk-glyph-tap' : 'nk-glyph';
        img.alt = letter;
        img.src = GLYPH[letter];
        return img;
    }

    /* ---- the shell: title, four tabs, four places ---- */

    function buildShell() {
        var page = el('div', 'one-page');
        page.dir = 'rtl';

        var head = el('div', 'one-head');
        head.appendChild(el('h1', 'one-title', 'Nokveth Cipher'));
        var tourBtn = el('button', 'one-tourbtn');
        tourBtn.type = 'button';
        tourBtn.appendChild(svg('<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/>'));
        tourBtn.appendChild(document.createTextNode('الجولة'));
        tourBtn.addEventListener('click', function () { openTour(); });
        head.appendChild(tourBtn);
        page.appendChild(head);

        var tabs = el('div', 'one-tabs');
        ui.tabs = {};
        TABS.forEach(function (t) {
            var b = el('button', 'one-tab');
            b.type = 'button';
            b.innerHTML = t.label;
            b.setAttribute('aria-label', t.label.replace('<br>', ' '));
            b.addEventListener('click', function () { showTab(t.id); });
            tabs.appendChild(b);
            ui.tabs[t.id] = b;
        });
        page.appendChild(tabs);

        var panels = el('div', 'one-panels');
        ui.panels = {
            decode: buildDecode(),
            learn: buildLearn(),
            random: buildRandom(),
            code: buildCode()
        };
        Object.keys(ui.panels).forEach(function (k) { panels.appendChild(ui.panels[k]); });
        page.appendChild(panels);

        document.body.appendChild(page);
        showTab('decode');
    }

    function showTab(id) {
        Object.keys(ui.panels).forEach(function (k) {
            ui.panels[k].classList.toggle('is-on', k === id);
            ui.tabs[k].classList.toggle('is-on', k === id);
        });
        if (id === 'random' && !state.chalWord) newChallenge();
    }

    /* ---- فك الشفرة ---- */

    function buildDecode() {
        var panel = el('section', 'one-panel is-on');
        panel.setAttribute('data-panel', 'decode');
        var box = el('div', 'one-box');

        var top = el('div', 'one-top');

        ui.shot = el('div', 'one-shot');
        ui.shot.hidden = true;
        ui.shotImg = document.createElement('img');
        ui.shotImg.className = 'one-shotimg';
        ui.shotImg.alt = '';
        var shotX = el('button', 'one-shotx', '×');
        shotX.type = 'button';
        shotX.setAttribute('aria-label', 'شيل الصورة');
        shotX.addEventListener('click', function () { clearPhoto(); });
        ui.shot.appendChild(ui.shotImg);
        ui.shot.appendChild(shotX);
        top.appendChild(ui.shot);

        var inrow = el('div', 'one-inrow');
        ui.field = document.createElement('textarea');
        ui.field.className = 'one-in';
        ui.field.rows = 2;
        ui.field.placeholder = 'اكتب هنا… مثال: نوكفيث';
        ui.field.spellcheck = false;
        ui.field.addEventListener('input', function () {
            if (state.photo) clearPhoto(true);
            render();
        });
        inrow.appendChild(ui.field);

        var imageBtn = el('button', 'one-image');
        imageBtn.type = 'button';
        imageBtn.setAttribute('aria-label', 'صورة فيها شفرة');
        var icon = el('span', 'one-imageicon', '▣');
        imageBtn.appendChild(icon);
        imageBtn.appendChild(el('span', 'one-imagelabel', 'صورة'));
        inrow.appendChild(imageBtn);
        top.appendChild(inrow);
        box.appendChild(top);

        ui.out = el('div', 'one-out');
        ui.out.hidden = true;
        ui.value = el('div', 'one-value');
        ui.out.appendChild(ui.value);

        var tools = el('div', 'one-tools');
        ui.transBtn = el('button', 'one-tool', 'الترجمة');
        ui.printBtn = el('button', 'one-tool', 'طبع الشفرة');
        [ui.transBtn, ui.printBtn].forEach(function (b) {
            b.type = 'button';
            tools.appendChild(b);
        });
        ui.transBtn.addEventListener('click', function () {
            if (!ui.answer) return;
            state.showAnswer = !state.showAnswer;
            ui.answer.hidden = !state.showAnswer;
            ui.transBtn.classList.toggle('is-on', state.showAnswer);
        });
        ui.printBtn.addEventListener('click', function () { openPoster(); });
        ui.out.appendChild(tools);
        box.appendChild(ui.out);

        var kbWrap = el('div', 'one-kbwrap');
        ui.kbToggle = el('button', 'one-kbtoggle');
        ui.kbToggle.type = 'button';
        ui.kbToggle.setAttribute('aria-expanded', 'false');
        ui.kbToggle.appendChild(el('span', '', '⌨'));
        ui.kbLabel = el('span', '', 'الكيبورد');
        ui.kbToggle.appendChild(ui.kbLabel);
        kbWrap.appendChild(ui.kbToggle);
        ui.kbHost = el('div', 'one-kbhost');
        ui.kbHost.hidden = true;
        kbWrap.appendChild(ui.kbHost);
        box.appendChild(kbWrap);

        panel.appendChild(box);

        ui.fileInput = document.createElement('input');
        ui.fileInput.type = 'file';
        ui.fileInput.accept = 'image/*';
        ui.fileInput.hidden = true;
        panel.appendChild(ui.fileInput);

        imageBtn.addEventListener('click', function () { ui.fileInput.click(); });
        ui.fileInput.addEventListener('change', function () {
            var file = ui.fileInput.files && ui.fileInput.files[0];
            ui.fileInput.value = '';
            if (file) fromImage(file);
        });

        ui.kbToggle.addEventListener('click', function () {
            var open = ui.kbHost.hidden;
            ui.kbHost.hidden = !open;
            ui.kbLabel.textContent = open ? 'اقفل الكيبورد' : 'الكيبورد';
            ui.kbToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open && !ui.kbHost.childElementCount) ui.kbHost.appendChild(buildKeyboard());
        });

        return panel;
    }

    /* ---- the keyboard, behind the button ---- */

    var ROWS = [
        ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج'],
        ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'],
        ['ذ', 'ء', 'ء', 'ر', 'ت', 'ي', 'و', 'ز', 'ظ', 'د']
    ];

    function insert(text) {
        var field = ui.field;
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

    function backspace() {
        var field = ui.field;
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
    }

    function key(letter) {
        var b = el('button', 'one-key');
        b.type = 'button';
        b.setAttribute('aria-label', 'رمز ' + letter);
        var img = glyphImg(letter, false);
        if (img) b.appendChild(img);
        else b.textContent = letter;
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
        del.addEventListener('click', backspace);
        kb.lastChild.appendChild(del);

        var bottom = el('div', 'one-kbrow one-kbbottom');
        var copyKey = el('button', 'one-key one-key-mini', 'نسخ');
        copyKey.type = 'button';
        copyKey.addEventListener('click', function () { copyResult(copyKey); });
        var space = el('button', 'one-key one-key-space', 'مسافة');
        space.type = 'button';
        space.addEventListener('click', function () { insert(' '); });
        var sayKey = el('button', 'one-key one-key-mini', 'نطق');
        sayKey.type = 'button';
        sayKey.addEventListener('click', function () { sayWord(); });
        var enter = el('button', 'one-key one-key-enter', '↵');
        enter.type = 'button';
        enter.addEventListener('click', function () { insert('\n'); });
        bottom.appendChild(copyKey);
        bottom.appendChild(space);
        bottom.appendChild(sayKey);
        bottom.appendChild(enter);
        kb.appendChild(bottom);
        return kb;
    }

    /* ---- what the box shows ---- */

    function syncToPage(text) {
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

    function clearResult() {
        ui.out.hidden = true;
        ui.value.textContent = '';
        ui.copyText = '';
        ui.answer = null;
        state.showAnswer = false;
        state.word = '';
        state.mode = '';
    }

    /* a code gives the Arabic back, but it stays behind «الترجمة» */
    function showArabic(text) {
        state.word = text;
        state.mode = 'read';
        state.showAnswer = false;
        ui.copyText = text;
        ui.value.textContent = '';
        ui.answer = el('div', 'one-arabic', text);
        ui.answer.hidden = true;
        ui.value.appendChild(ui.answer);
        if (ui.transBtn) {
            ui.transBtn.hidden = false;
            ui.transBtn.classList.remove('is-on');
        }
        ui.out.hidden = false;
    }

    function showGlyphs(text) {
        state.word = text;
        state.mode = 'write';
        state.showAnswer = false;
        ui.answer = null;
        if (ui.transBtn) { ui.transBtn.hidden = true; ui.transBtn.classList.remove('is-on'); }
        ui.copyText = encodeDigits(text);
        var wrap = el('div', 'one-glyphs');
        String(text).split('\n').forEach(function (raw) {
            var line = el('div', 'one-glyphword');
            glyphGroups(line, raw);
            wrap.appendChild(line);
        });
        ui.value.textContent = '';
        ui.value.appendChild(wrap);
        ui.out.hidden = false;
    }

    function render() {
        var text = ui.field.value.trim();
        if (!text) { clearResult(); syncToPage(''); return; }
        if (HAS_ARABIC.test(text)) { showGlyphs(text); syncToPage(text); return; }
        var arabic = decode(text);
        if (arabic) { showArabic(arabic); syncToPage(arabic); }
        else { clearResult(); syncToPage(''); }
    }

    function copyResult(btn) {
        if (!ui.copyText) return;
        var done = function () {
            var old = btn.textContent;
            btn.textContent = 'اتنسخ ✓';
            setTimeout(function () { btn.textContent = old; }, 1200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(ui.copyText).then(done, done);
        } else {
            done();
        }
    }

    function sayWord() {
        if (!state.word) return;
        syncToPage(state.word);
        var say = document.querySelector('.nk-out .nk-sayall')
            || document.querySelector('.nk-sayall');
        if (say) say.click();
    }

    /* ---- a photo of a cipher ---- */

    function clearPhoto(keepWord) {
        state.photo = null;
        ui.shot.hidden = true;
        ui.shotImg.removeAttribute('src');
        if (!keepWord) {
            ui.field.value = '';
            clearResult();
            syncToPage('');
        }
    }

    async function fromImage(file) {
        state.photo = file;
        try {
            ui.shotImg.src = URL.createObjectURL(file);
            ui.shot.hidden = false;
        } catch (e) { /* no preview */ }

        openTab('صورة');
        await wait(320);

        var picker = document.querySelector('.nk-file:not([capture])') || document.querySelector('.nk-file');
        if (!picker) { openTab('أكتب'); return; }

        try {
            var dt = new DataTransfer();
            dt.items.add(file);
            picker.files = dt.files;
            picker.dispatchEvent(new Event('input', { bubbles: true }));
            picker.dispatchEvent(new Event('change', { bubbles: true }));
        } catch (err) {
            openTab('أكتب');
            return;
        }

        /* the build is React; if the plain event did not land, hand it the file
           through its own onChange, which is the same handler the picker calls */
        await wait(700);
        if (!document.querySelector('.nk-panel .nk-photo img, .nk-photo img, .nk-photo-in')) {
            var key = Object.keys(picker).filter(function (k) { return k.indexOf('__reactProps') === 0; })[0];
            var props = key ? picker[key] : null;
            if (props && typeof props.onChange === 'function') {
                try {
                    props.onChange({ target: picker, currentTarget: picker, preventDefault: function () {}, stopPropagation: function () {} });
                } catch (e) { /* the plain event path stays */ }
            }
        }

        var readBtn = null;
        for (var k = 0; k < 28; k += 1) {
            await wait(250);
            Array.prototype.forEach.call(document.querySelectorAll('.nk-panel .nk-btn-primary, .nk-panel .nk-btn'), function (b) {
                var label = b.textContent.trim();
                if (!readBtn && /فكّها|فكها|اقرأ|افك/.test(label)) readBtn = b;
            });
            if (readBtn) break;
        }
        if (!readBtn) { openTab('أكتب'); return; }
        readBtn.click();

        var result = '';
        for (var i = 0; i < 56; i += 1) {
            await wait(250);
            var node = document.querySelector('.nk-autoresult .nk-result');
            if (node && node.textContent.trim()) { result = node.textContent.trim(); break; }
            var status = document.querySelector('.nk-panel .nk-hint[role="status"]');
            if (status && /مش واضحة|مش شايف|ERR/.test(status.textContent)) break;
        }
        openTab('أكتب');
        await wait(160);

        if (result) {
            ui.field.value = '';
            showArabic(result);
            syncToPage(result);
        } else {
            clearResult();
        }
    }

    /* ---- تعلم ---- */

    function buildLearn() {
        var panel = el('section', 'one-panel');
        panel.setAttribute('data-panel', 'learn');
        var box = el('div', 'one-box');

        var bar = el('div', 'one-learnbar');
        var keyBtn = el('button', 'one-keybtn', 'صورة المفتاح');
        keyBtn.type = 'button';
        keyBtn.addEventListener('click', function () { openKey(); });
        bar.appendChild(keyBtn);
        box.appendChild(bar);

        ui.grid = el('div', 'one-grid');
        box.appendChild(ui.grid);

        ui.fams = el('div', 'one-fams');
        box.appendChild(ui.fams);

        fillLearn();
        panel.appendChild(box);
        return panel;
    }

    function fillLearn() {
        ui.grid.textContent = '';
        LETTERS.forEach(function (letter) {
            var b = el('button', 'one-cell');
            b.type = 'button';
            b.setAttribute('aria-label', 'صوت ' + letter);
            b.appendChild(el('span', 'one-let', letter));
            var img = glyphImg(letter, true);
            if (img) b.appendChild(img);
            b.addEventListener('click', function (ev) {
                if (img && ev.target !== img) img.click();
            });
            ui.grid.appendChild(b);
        });

        ui.fams.textContent = '';
        FAMILY_ROWS.forEach(function (row) {
            var b = el('button', 'one-fam');
            b.type = 'button';
            b.setAttribute('aria-label', 'صوت ' + row.join(' '));
            var img = glyphImg(row[0], true);
            if (img) b.appendChild(img);
            b.appendChild(el('span', '', row.join(' ')));
            b.addEventListener('click', function (ev) {
                if (img && ev.target !== img) img.click();
            });
            ui.fams.appendChild(b);
        });
    }

    /* ---- تحدي عشوائي ---- */

    var LEVELS = [
        { id: 'easy', label: 'سهل', pool: CHALLENGE_WORDS },
        { id: 'mid', label: 'متوسط', pool: CHALLENGE_PAIRS },
        { id: 'hard', label: 'صعب', pool: CHALLENGE_LINES },
        { id: 'nokveth', label: 'نوكفيث', pool: CHALLENGE_TEXTS }
    ];

    window.addEventListener('resize', function () {
        if (state.level === 'nokveth') fitChallenge();
        if (ui.fitPlayNow) ui.fitPlayNow();
    });

    document.addEventListener('click', function (ev) {
        var t = ev.target;
        if (t && t.closest && t.closest('.one-tab')) fitSoon();
    });

    function buildRandom() {
        var panel = el('section', 'one-panel');
        panel.setAttribute('data-panel', 'random');
        var box = el('div', 'one-box');

        var dirs = el('div', 'one-dirs');
        [{ id: 'A', label: 'التحدي حروف' }, { id: 'B', label: 'التحدي رموز' }].forEach(function (d) {
            var b = el('button', 'one-chip' + (state.chalDir === d.id ? ' is-on' : ''), d.label);
            b.type = 'button';
            b.setAttribute('data-dir', d.id);
            b.addEventListener('click', function () {
                state.chalDir = d.id;
                Array.prototype.forEach.call(dirs.children, function (c) {
                    c.classList.toggle('is-on', c.getAttribute('data-dir') === d.id);
                });
                newChallenge();
            });
            dirs.appendChild(b);
        });
        box.appendChild(dirs);
        ui.dirs = dirs;

        var levels = el('div', 'one-levels');
        LEVELS.forEach(function (lv) {
            var b = el('button', 'one-level' + (lv.id === state.level ? ' is-on' : ''), lv.label);
            b.type = 'button';
            b.setAttribute('data-level', lv.id);
            b.addEventListener('click', function () {
                state.level = lv.id;
                Array.prototype.forEach.call(levels.children, function (c) {
                    c.classList.toggle('is-on', c.getAttribute('data-level') === lv.id);
                });
                newChallenge();
            });
            levels.appendChild(b);
        });
        box.appendChild(levels);

        var chal = el('div', 'one-chal');
        ui.chalBox = chal;

        ui.chalText = el('div', 'one-chaltext');
        ui.chalText.hidden = true;
        chal.appendChild(ui.chalText);

        ui.chalGlyphs = el('div', 'one-chalglyphs');
        chal.appendChild(ui.chalGlyphs);

        ui.chalTimer = el('div', 'one-timer');
        ui.chalTimer.hidden = true;
        chal.appendChild(ui.chalTimer);

        ui.chalIn = document.createElement('input');
        ui.chalIn.className = 'one-chalin';
        ui.chalIn.type = 'text';
        ui.chalIn.placeholder = 'الكلمة';
        ui.chalIn.autocomplete = 'off';
        ui.chalIn.spellcheck = false;
        ui.chalIn.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter') { ev.preventDefault(); checkChallenge(); }
        });
        chal.appendChild(ui.chalIn);

        ui.chalStrip = el('div', 'one-answerstrip');
        ui.chalStrip.hidden = true;
        chal.appendChild(ui.chalStrip);

        ui.chalKb = el('div', 'one-kbhost one-chalkb');
        ui.chalKb.hidden = true;
        chal.appendChild(ui.chalKb);

        ui.mark = el('div', 'one-mark');
        chal.appendChild(ui.mark);
        ui.sol = el('div', 'one-sol');
        ui.sol.hidden = true;
        chal.appendChild(ui.sol);

        var row = el('div', 'one-chalrow');
        ui.chalRow = row;
        var newBtn = el('button', 'one-btn', 'تحدي جديد');
        newBtn.type = 'button';
        newBtn.addEventListener('click', function () { newChallenge(); });
        var solveBtn = el('button', 'one-btn', 'شوف الحل');
        solveBtn.type = 'button';
        solveBtn.addEventListener('click', revealChallenge);
        var checkBtn = el('button', 'one-btn one-btn-primary', 'تحقق');
        checkBtn.type = 'button';
        checkBtn.addEventListener('click', checkChallenge);
        row.appendChild(newBtn);
        row.appendChild(solveBtn);
        row.appendChild(checkBtn);
        chal.appendChild(row);

        ui.chalAch = el('button', 'one-btn one-makego', 'صورة الإنجاز');
        ui.chalAch.type = 'button';
        ui.chalAch.hidden = true;
        ui.chalAch.addEventListener('click', function () {
            if (!state.chalSeconds) return;
            openAchievement({
                data: { arabic: state.chalWord, symbols: encodeSymbols(state.chalWord), dir: state.chalDirNow || 'A' },
                seconds: state.chalSeconds,
                given: state.chalDirNow === 'B' ? state.chalLetters : ui.chalIn.value
            });
        });
        chal.appendChild(ui.chalAch);

        box.appendChild(chal);
        panel.appendChild(box);
        return panel;
    }

    function fitChallenge() {
        if (!ui.chalGlyphs || ui.chalGlyphs.hidden) { capKeypad(); return; }
        var host = ui.chalGlyphs;
        host.style.maxHeight = '';
        var top = host.getBoundingClientRect().top;
        var below = 0;
        [ui.chalTimer, ui.chalIn, ui.chalStrip, ui.chalKb, ui.chalRow].forEach(function (n) {
            if (n && !n.hidden) below += n.getBoundingClientRect().height + 10;
        });
        var avail = window.innerHeight - top - below - 18;
        if (avail < 64) avail = 64;
        host.style.maxHeight = Math.round(avail) + 'px';
        for (var pass = 0; pass < 4; pass += 1) {
            var bottom = 0;
            [ui.chalKb, ui.chalRow].forEach(function (n) {
                if (n && !n.hidden) bottom = Math.max(bottom, n.getBoundingClientRect().bottom);
            });
            var over = Math.round(bottom - window.innerHeight + 10);
            if (over <= 0) break;
            var cur = parseFloat(host.style.maxHeight) || host.clientHeight;
            host.style.maxHeight = Math.max(64, Math.round(cur - over)) + 'px';
        }
        capKeypad();
    }

    /* nothing may leave the screen: if even the smallest symbols area is not enough,
       the keypad gets its own scroll and the answer field and buttons stay put */
    function capKeypad() {
        var kb = ui.chalKb;
        if (!kb || kb.hidden) return;
        kb.classList.remove('is-scroll');
        kb.style.maxHeight = '';
        var row = ui.chalRow;
        var rowH = row && !row.hidden ? row.getBoundingClientRect().height : 0;
        var top = kb.getBoundingClientRect().top;
        var limit = window.innerHeight - rowH - 22;
        var h = Math.round(limit - top);
        if (h < 120) h = 120;
        if (kb.scrollHeight > h) {
            kb.style.maxHeight = h + 'px';
            kb.classList.add('is-scroll');
        }
    }

    function fitSoon() {
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(fitChallenge);
        setTimeout(fitChallenge, 350);
        setTimeout(fitChallenge, 900);
    }

    function newChallenge() {
        if (state.chalTicker) { clearInterval(state.chalTicker); state.chalTicker = null; }
        state.chalSeconds = 0;
        state.chalStart = Date.now();
        var lv = LEVELS.filter(function (l) { return l.id === state.level; })[0] || LEVELS[0];
        if (ui.chalTimer) {
            var timed = lv.id === 'nokveth';
            ui.chalTimer.hidden = !timed;
            ui.chalTimer.classList.remove('is-over');
            ui.chalTimer.textContent = '00:00';
            if (timed) {
                state.chalTicker = setInterval(function () {
                    var sec = Math.floor((Date.now() - state.chalStart) / 1000);
                    state.chalSeconds = sec;
                    if (ui.chalTimer) ui.chalTimer.textContent = clock(sec);
                }, 500);
            }
        }
        if (ui.chalAch) ui.chalAch.hidden = true;
        var long = lv.id === 'nokveth';
        var dir = state.chalDir || 'A';
        state.chalDirNow = dir;
        var pool = lv.pool.filter(function (w) { return w !== state.chalWord; });
        state.chalWord = pool[Math.floor(Math.random() * pool.length)];
        ui.chalGlyphs.textContent = '';
        glyphGroups(ui.chalGlyphs, state.chalWord);
        if (ui.chalText) {
            ui.chalText.hidden = dir !== 'B';
            ui.chalText.textContent = dir === 'B' ? state.chalWord : '';
        }
        ui.chalGlyphs.hidden = dir === 'B';
        ui.chalIn.hidden = dir === 'B';
        ui.chalIn.value = '';
        state.chalLetters = '';
        if (ui.chalStrip) {
            ui.chalStrip.hidden = dir !== 'B';
            ui.chalStrip.textContent = '';
        }
        if (ui.chalKb) {
            ui.chalKb.textContent = '';
            ui.chalKb.hidden = dir !== 'B';
            if (dir === 'B') {
                ui.chalKb.appendChild(playKeypad('sym', function (letter) {
                    state.chalLetters += letter;
                    paintStrip(ui.chalStrip, state.chalLetters);
                }, function () {
                    state.chalLetters = state.chalLetters.slice(0, -1);
                    paintStrip(ui.chalStrip, state.chalLetters);
                }));
            }
        }
        ui.mark.textContent = '';
        ui.mark.className = 'one-mark';
        ui.sol.textContent = '';
        ui.sol.hidden = true;
        if (ui.chalBox) {
            ui.chalBox.classList.remove('is-revealed');
            ui.chalBox.style.maxHeight = '';
        }
        fitSoon();
    }

    function revealChallenge() {
        if (!state.chalWord) return;
        ui.sol.textContent = '';
        if (state.chalDirNow === 'B') {
            ui.sol.classList.add('is-glyphs');
            glyphGroups(ui.sol, state.chalWord);
        } else {
            ui.sol.classList.remove('is-glyphs');
            ui.sol.textContent = state.chalWord;
        }
        if (ui.chalBox) {
            ui.chalBox.classList.add('is-revealed');
            var room = window.innerHeight - ui.chalBox.getBoundingClientRect().top - 10;
            if (room > 140) ui.chalBox.style.maxHeight = Math.round(room) + 'px';
        }
        ui.sol.hidden = false;
        try { ui.sol.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* older engines */ }
    }

    function checkChallenge() {
        var symbols = state.chalDirNow === 'B';
        var answer = symbols
            ? normSym(encodeSymbols(state.chalLetters || ''))
            : squash(ui.chalIn.value || '');
        if (!answer) {
            ui.mark.className = 'one-mark no';
            ui.mark.textContent = '✗';
            ui.sol.hidden = true;
            try { ui.chalIn.focus(); } catch (e) { /* older engines */ }
            return;
        }
        var right = symbols
            ? normSym(encodeSymbols(state.chalWord))
            : squash(state.chalWord);
        var ok = answer === right;
        ui.mark.className = 'one-mark ' + (ok ? 'ok' : 'no');
        ui.mark.textContent = ok ? '✓' : '✗';
        if (ok) {
            if (state.chalTicker) { clearInterval(state.chalTicker); state.chalTicker = null; }
            state.chalSeconds = Math.max(1, Math.floor((Date.now() - state.chalStart) / 1000));
            if (ui.chalAch && state.level === 'nokveth') ui.chalAch.hidden = false;
        } else {
            revealChallenge();
        }
    }

    /* ---- تحدي بكود ---- */

    function b64url(str) {
        var bytes = new TextEncoder().encode(str);
        var bin = '';
        for (var i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function unb64url(s) {
        var t = s.replace(/-/g, '+').replace(/_/g, '/');
        while (t.length % 4) t += '=';
        var bin = atob(t);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
        return new TextDecoder().decode(bytes);
    }

    /* the old code line: NK2|dir|minutes|startedAt|content */
    function makeChallenge(text) {
        var dir = state.chalDir === 'B' ? 'B' : 'A';
        var body = dir === 'A' ? encodeSymbols(text) : words(text).join(' ');
        if (!body) return null;
        var minutes = Math.max(1, Math.min(60, Math.round(Number(state.chalMin) || 2)));
        var code = 'NK2|' + dir + '|' + minutes + '|' + Date.now() + '|' + body;
        var link = location.origin + location.pathname + '#t=' + b64url(code);
        return { code: code, link: link };
    }

    function readChallenge(text) {
        var t = String(text || '').trim();
        if (!t) return '';
        var hash = t.match(/#t=([^\s&]+)/);
        if (hash) {
            var payload = hash[1];
            try {
                var un = unb64url(payload);
                t = /^NK[12]\|/.test(un) ? un : decodeURIComponent(payload);
            } catch (e) {
                try { t = decodeURIComponent(payload); } catch (e2) { t = payload; }
            }
        }
        var parts = t.split('|');
        if (parts.length >= 4) {
            var head = parts[0].trim().toUpperCase();
            if (head === 'NK2' || head === 'NK1') {
                var dir = head === 'NK1' ? 'A' : (parts[1].trim().toUpperCase() === 'B' ? 'B' : 'A');
                var content = head === 'NK1' ? parts.slice(3).join('|') : parts.slice(4).join('|');
                content = content.trim();
                return dir === 'B' ? normalize(content) : decode(content);
            }
        }
        return decode(t);
    }

    function copyText(text, btn) {
        var label = btn.textContent;
        var done = function () {
            btn.textContent = 'اتنسخ ✓';
            setTimeout(function () { btn.textContent = label; }, 1200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, done);
        } else { done(); }
    }

    function parseChallenge(text) {
        var t = String(text || '').trim();
        if (!t) return null;
        var hash = t.match(/#t=([^\s&]+)/);
        if (hash) {
            var payload = hash[1];
            try {
                var un = unb64url(payload);
                t = /^NK[12]\|/.test(un) ? un : decodeURIComponent(payload);
            } catch (e) {
                try { t = decodeURIComponent(payload); } catch (e2) { t = payload; }
            }
        }
        var parts = t.split('|');
        if (parts.length < 4) return null;
        var head = parts[0].trim().toUpperCase();
        if (head !== 'NK2' && head !== 'NK1') return null;
        var dir = head === 'NK1' ? 'A' : (parts[1].trim().toUpperCase() === 'B' ? 'B' : 'A');
        var minutes = Number(head === 'NK1' ? parts[1] : parts[2]);
        var content = (head === 'NK1' ? parts.slice(3).join('|') : parts.slice(4).join('|')).trim();
        if (!content) return null;
        var arabic = dir === 'B' ? normalize(content) : decode(content);
        if (!arabic) return null;
        return {
            dir: dir,
            minutes: Math.max(1, Math.min(60, Math.round(minutes) || 2)),
            arabic: arabic,
            symbols: dir === 'B' ? encodeSymbols(arabic) : content
        };
    }

    function normSym(s) {
        return String(s || '')
            .replace(/[ıiI|1l]/g, 'i')
            .replace(/·/g, '.')
            .replace(/\s+/g, '');
    }

    function familyGroups() {
        var groups = [];
        var seen = {};
        ROWS.forEach(function (row) {
            row.forEach(function (l) {
                if (seen[l]) return;
                seen[l] = 1;
                var fam = FAMILY_OF[l] || ('solo-' + l);
                var hit = null;
                groups.forEach(function (g) { if (g.fam === fam) hit = g; });
                if (!hit) { hit = { fam: fam, letters: [] }; groups.push(hit); }
                hit.letters.push(l);
            });
        });
        return bestOrder(groups);
    }

    /* the keypad's own geometry — keep in step with .one-kbflex in one.css */
    function kbMetrics() {
        var small = window.matchMedia && window.matchMedia('(max-width: 340px)').matches;
        return small
            ? { key: 40, gapIn: 6, gapOut: 10 }
            : { key: 44, gapIn: 7, gapOut: 14 };
    }

    function kbRows(groups, avail) {
        var m = kbMetrics();
        var rows = 1;
        var w = 0;
        groups.forEach(function (g, i) {
            var gw = g.letters.length * m.key + (g.letters.length - 1) * m.gapIn;
            if (!i) { w = gw; return; }
            if (w + m.gapOut + gw <= avail) { w += m.gapOut + gw; }
            else { rows += 1; w = gw; }
        });
        return rows;
    }

    /* shuffle the families, but keep the keypad to as few rows as the screen allows */
    function bestOrder(groups) {
        var host = ui.chalKb && ui.chalKb.parentNode;
        var avail = host ? host.clientWidth : 0;
        if (avail < 80) return groups;
        var best = groups.slice();
        var bestRows = kbRows(best, avail);
        for (var t = 0; t < 60 && bestRows > 5; t += 1) {
            var cand = groups.slice();
            for (var i = cand.length - 1; i > 0; i -= 1) {
                var j = Math.floor(Math.random() * (i + 1));
                var swap = cand[i];
                cand[i] = cand[j];
                cand[j] = swap;
            }
            var r = kbRows(cand, avail);
            if (r < bestRows) { best = cand; bestRows = r; }
        }
        return best;
    }

    function playKeypad(mode, onKey, onBack) {
        var kb = el('div', 'one-kb one-playkb');
        kb.dir = 'ltr';
        var wrap = el('div', 'one-kbflex');
        familyGroups().forEach(function (group) {
            var cell = el('span', 'one-kbgroup');
            group.letters.forEach(function (letter) {
                var b = el('button', 'one-key');
                b.type = 'button';
                b.setAttribute('data-letter', letter);
                b.setAttribute('data-family', group.fam);
                b.setAttribute('aria-label', 'رمز ' + letter);
                var img = mode === 'sym' ? glyphImg(letter, false) : null;
                if (img) b.appendChild(img); else b.textContent = letter;
                b.addEventListener('click', function () { onKey(letter); });
                cell.appendChild(b);
            });
            wrap.appendChild(cell);
        });
        kb.appendChild(wrap);

        var actions = el('div', 'one-kbrow one-kbactions');
        var del = el('button', 'one-key one-key-del', '⌫');
        del.type = 'button';
        del.addEventListener('click', onBack);
        actions.appendChild(del);
        if (mode === 'sym') {
            var sep = el('button', 'one-key one-key-sep');
            sep.type = 'button';
            sep.setAttribute('aria-label', 'فاصل بين الكلمات');
            var sepImg = glyphImg('/', false);
            if (sepImg) sep.appendChild(sepImg); else sep.textContent = '/';
            sep.addEventListener('click', function () { onKey(' '); });
            actions.appendChild(sep);
        }
        kb.appendChild(actions);
        return kb;
    }

    function wordSep() {
        var wrap = el('span', 'one-wsep');
        var img = glyphImg('/', false);
        if (img) wrap.appendChild(img); else wrap.textContent = '/';
        return wrap;
    }

    function glyphGroups(host, text) {
        words(text).forEach(function (w, wi) {
            var group = el('span', 'one-chalw');
            for (var i = 0; i < w.length; i += 1) {
                var img = glyphImg(w[i], false);
                if (img) group.appendChild(img);
            }
            if (!wi) { host.appendChild(group); return; }
            var pair = el('span', 'one-pair');
            pair.appendChild(wordSep());
            pair.appendChild(group);
            host.appendChild(pair);
        });
    }

    function paintStrip(node, letters) {
        node.textContent = '';
        words(letters).forEach(function (w, wi) {
            if (wi) node.appendChild(wordSep());
            for (var i = 0; i < w.length; i += 1) {
                var img = glyphImg(w[i], false);
                if (img) node.appendChild(img);
            }
        });
        node.classList.toggle('is-empty', !letters);
    }

    function clock(sec) {
        var m = Math.floor(sec / 60);
        var s = sec % 60;
        return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    function buildCode() {
        var panel = el('section', 'one-panel');
        panel.setAttribute('data-panel', 'code');
        var box = el('div', 'one-box');

        var modes = el('div', 'one-modes');
        var mkBtn = el('button', 'one-mode', 'اعمل تحدي');
        mkBtn.type = 'button';
        var opBtn = el('button', 'one-mode', 'افتح تحدي');
        opBtn.type = 'button';
        modes.appendChild(mkBtn);
        modes.appendChild(opBtn);
        box.appendChild(modes);

        /* ---- make a challenge ---- */
        var makePane = el('div', 'one-pane');

        var opts = el('div', 'one-makerow');
        var dirA = el('button', 'one-chip' + (state.chalDir === 'A' ? ' is-on' : ''), 'التحدي حروف');
        dirA.type = 'button';
        var dirB = el('button', 'one-chip' + (state.chalDir === 'B' ? ' is-on' : ''), 'التحدي رموز');
        dirB.type = 'button';
        dirA.addEventListener('click', function () {
            state.chalDir = 'A';
            dirA.classList.add('is-on');
            dirB.classList.remove('is-on');
        });
        dirB.addEventListener('click', function () {
            state.chalDir = 'B';
            dirB.classList.add('is-on');
            dirA.classList.remove('is-on');
        });
        var minIn = document.createElement('input');
        minIn.className = 'one-min';
        minIn.type = 'number';
        minIn.min = '1';
        minIn.max = '60';
        minIn.value = String(state.chalMin);
        minIn.setAttribute('aria-label', 'دقايق التحدي');
        minIn.addEventListener('input', function () {
            state.chalMin = Math.max(1, Math.min(60, Math.round(Number(minIn.value) || 2)));
        });
        opts.appendChild(dirA);
        opts.appendChild(dirB);
        opts.appendChild(minIn);
        makePane.appendChild(opts);

        var makeRow = el('div', 'one-inrow');
        ui.makeIn = document.createElement('textarea');
        ui.makeIn.className = 'one-in';
        ui.makeIn.rows = 2;
        ui.makeIn.placeholder = 'كلمة أو جملة';
        ui.makeIn.spellcheck = false;
        makeRow.appendChild(ui.makeIn);
        makePane.appendChild(makeRow);

        var makeGo = el('button', 'one-btn one-btn-primary one-makego', 'اعمل الكود');
        makeGo.type = 'button';
        makePane.appendChild(makeGo);

        ui.makeOut = el('div', 'one-out');
        ui.makeOut.hidden = true;
        ui.makeCode = el('div', 'one-codebox');
        ui.makeOut.appendChild(ui.makeCode);
        ui.makeLink = el('div', 'one-linkline');
        ui.makeOut.appendChild(ui.makeLink);
        var makeTools = el('div', 'one-tools');
        var copyCode = el('button', 'one-tool', 'نسخ الكود');
        copyCode.type = 'button';
        copyCode.addEventListener('click', function () {
            if (ui.makeCode.textContent) copyText(ui.makeCode.textContent, copyCode);
        });
        var copyLink = el('button', 'one-tool', 'نسخ اللينك');
        copyLink.type = 'button';
        copyLink.addEventListener('click', function () {
            if (ui.makeLink.textContent) copyText(ui.makeLink.textContent, copyLink);
        });
        makeTools.appendChild(copyCode);
        makeTools.appendChild(copyLink);
        ui.makeOut.appendChild(makeTools);
        makePane.appendChild(ui.makeOut);
        box.appendChild(makePane);

        makeGo.addEventListener('click', function () {
            var made = makeChallenge(ui.makeIn.value);
            if (!made) return;
            ui.makeCode.textContent = made.code;
            ui.makeLink.textContent = made.link;
            ui.makeOut.hidden = false;
        });

        /* ---- open someone else's challenge and play it ---- */
        var openPane = el('div', 'one-pane');
        var inrow = el('div', 'one-inrow');
        ui.codeIn = document.createElement('textarea');
        ui.codeIn.className = 'one-in';
        ui.codeIn.rows = 2;
        ui.codeIn.placeholder = 'الكود أو اللينك';
        ui.codeIn.spellcheck = false;
        ui.codeIn.dir = 'ltr';
        ui.codeIn.style.textAlign = 'left';
        inrow.appendChild(ui.codeIn);
        openPane.appendChild(inrow);

        var openBtn = el('button', 'one-btn one-btn-primary one-makego', 'افتح التحدي');
        openBtn.type = 'button';
        openPane.appendChild(openBtn);

        var play = el('div', 'one-play');
        play.hidden = true;
        openPane.appendChild(play);

        var hint = el('div', 'one-hintline');
        play.appendChild(hint);
        var challenge = el('div', 'one-chaltext');
        play.appendChild(challenge);
        var timerEl = el('div', 'one-timer', '00:00');
        play.appendChild(timerEl);
        var answer = document.createElement('input');
        answer.className = 'one-chalin';
        answer.type = 'text';
        answer.placeholder = 'إجابتك';
        answer.autocomplete = 'off';
        answer.spellcheck = false;
        play.appendChild(answer);
        var strip = el('div', 'one-answerstrip');
        strip.hidden = true;
        play.appendChild(strip);
        var kbHost = el('div', 'one-kbhost');
        play.appendChild(kbHost);
        var checkBtn = el('button', 'one-btn one-btn-primary one-makego', 'تحقق');
        checkBtn.type = 'button';
        play.appendChild(checkBtn);
        var verdict = el('div', 'one-verdict');
        play.appendChild(verdict);
        var achBtn = el('button', 'one-btn one-makego', 'صورة الإنجاز');
        achBtn.type = 'button';
        achBtn.hidden = true;
        play.appendChild(achBtn);
        var againBtn = el('button', 'one-btn one-makego', 'كود تاني');
        againBtn.type = 'button';
        play.appendChild(againBtn);

        var playState = null;
        var ticker = null;
        var playLetters = '';

        var stopTimer = function () {
            if (ticker) { clearInterval(ticker); ticker = null; }
        };

        var finish = function (ok, why, given) {
            if (!playState || playState.done) return;
            playState.given = given || '';
            playState.done = true;
            stopTimer();
            answer.disabled = true;
            if (ok) {
                playState.seconds = Math.max(1, playState.total - Math.max(0, Math.round((playState.deadline - Date.now()) / 1000)));
                verdict.className = 'one-verdict ok';
                verdict.textContent = '✓ صح — حليتها في ' + clock(playState.seconds);
                achBtn.hidden = false;
            } else {
                verdict.className = 'one-verdict no';
                verdict.textContent = (why === 'time' ? 'خلص الوقت — ' : '✗ مش صح — ')
                    + (playState.data.dir === 'B' ? 'الشفرة كانت:' : 'الكلمة كانت:');
                if (playState.data.dir === 'B') {
                    var shown = el('div', 'one-verdictglyphs');
                    glyphGroups(shown, playState.data.arabic);
                    verdict.appendChild(shown);
                } else {
                    verdict.appendChild(document.createTextNode(' «' + playState.data.arabic + '»'));
                }
            }
        };

        var tick = function () {
            if (!playState) return;
            var left = Math.max(0, Math.round((playState.deadline - Date.now()) / 1000));
            timerEl.textContent = clock(left);
            timerEl.classList.toggle('is-over', left === 0);
            if (left === 0) finish(false, 'time');
        };

        var startPlay = function (data) {
            stopTimer();
            play.hidden = false;
            inrow.hidden = true;
            openBtn.hidden = true;
            playState = { data: data, total: data.minutes * 60, done: false, deadline: Date.now() + data.minutes * 60000 };
            challenge.textContent = '';
            verdict.className = 'one-verdict';
            verdict.textContent = '';
            achBtn.hidden = true;
            answer.disabled = false;
            answer.value = '';
            kbHost.textContent = '';
            playLetters = '';
            strip.textContent = '';
            hint.textContent = data.dir === 'B' ? 'طلّع رموز الكلمة دي' : 'فك الرموز دي واكتب الكلمة';
            answer.hidden = data.dir === 'B';
            strip.hidden = data.dir !== 'B';
            if (data.dir === 'B') {
                challenge.textContent = data.arabic;
                var repaint = function () { paintStrip(strip, playLetters); };
                repaint();
                kbHost.appendChild(playKeypad('sym', function (letter) {
                    playLetters += letter;
                    repaint();
                }, function () {
                    playLetters = playLetters.slice(0, -1);
                    repaint();
                }));
            } else {
                glyphGroups(challenge, data.arabic);
            }
            timerEl.textContent = clock(playState.total);
            timerEl.classList.remove('is-over');
            ticker = setInterval(tick, 250);
            if (data.dir !== 'B') answer.focus();
            fitPlay();
        };

        /* the play screen fits a phone: the cipher shrinks first, the keypad scrolls last */
        var fitPlay = function () {
            if (play.hidden) return;
            challenge.style.maxHeight = '';
            challenge.classList.remove('is-scroll');
            kbHost.classList.remove('is-scroll');
            kbHost.style.maxHeight = '';
            var top = challenge.getBoundingClientRect().top;
            var below = 0;
            [timerEl, answer, strip, kbHost, checkBtn, verdict, achBtn, againBtn].forEach(function (n) {
                if (n && !n.hidden) below += n.getBoundingClientRect().height + 9;
            });
            var avail = window.innerHeight - top - below - 16;
            if (avail < 54) avail = 54;
            challenge.style.maxHeight = Math.round(avail) + 'px';
            challenge.classList.add('is-scroll');

            var kbTop = kbHost.getBoundingClientRect().top;
            var rest = 0;
            [checkBtn, verdict, achBtn, againBtn].forEach(function (n) {
                if (n && !n.hidden) rest += n.getBoundingClientRect().height + 8;
            });
            var room = Math.round(window.innerHeight - kbTop - rest - 16);
            if (room < 120) room = 120;
            if (kbHost.scrollHeight > room) {
                kbHost.style.maxHeight = room + 'px';
                kbHost.classList.add('is-scroll');
            }
        };

        openBtn.addEventListener('click', function () {
            var data = parseChallenge(ui.codeIn.value);
            if (!data) {
                play.hidden = false;
                hint.textContent = '';
                challenge.textContent = 'التحدي ده مش مقروء. اتأكد إنك لزقت السطر كله زي ما هو.';
                timerEl.textContent = '';
                verdict.className = 'one-verdict';
                verdict.textContent = '';
                achBtn.hidden = true;
                answer.disabled = true;
                kbHost.textContent = '';
                stopTimer();
                playState = null;
                return;
            }
            startPlay(data);
        });

        checkBtn.addEventListener('click', function () {
            if (!playState || playState.done) return;
            var given = playState.data.dir === 'B' ? playLetters : (answer.value || '');
            if (!given.trim()) {
                verdict.className = 'one-verdict no';
                verdict.textContent = 'اكتب إجابتك الأول';
                try { verdict.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* older engines */ }
                if (playState.data.dir !== 'B') answer.focus();
                return;
            }
            var ok = playState.data.dir === 'B'
                ? normSym(encodeSymbols(given)) === normSym(playState.data.symbols)
                : squash(given) === squash(playState.data.arabic);
            finish(ok, ok ? '' : 'wrong', given);
        });

        answer.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter') { ev.preventDefault(); checkBtn.click(); }
        });

        againBtn.addEventListener('click', function () {
            stopTimer();
            playState = null;
            play.hidden = true;
            inrow.hidden = false;
            openBtn.hidden = false;
            ui.codeIn.value = '';
            ui.codeIn.focus();
        });

        achBtn.addEventListener('click', function () {
            if (!playState || playState.seconds == null) return;
            openAchievement(playState);
        });

        box.appendChild(openPane);

        var paint = function () {
            var make = state.codeMode === 'make';
            mkBtn.classList.toggle('is-on', make);
            opBtn.classList.toggle('is-on', !make);
            makePane.hidden = !make;
            openPane.hidden = make;
        };
        mkBtn.addEventListener('click', function () { state.codeMode = 'make'; paint(); });
        opBtn.addEventListener('click', function () { state.codeMode = 'open'; paint(); });
        ui.setCodeMode = function (mode) { state.codeMode = mode; paint(); };
        ui.startPlay = startPlay;
        ui.fitPlayNow = fitPlay;
        paint();

        panel.appendChild(box);
        return panel;
    }

    function openAchievement(play) {
        var wrap = el('div', 'one-posterwrap');
        var img = document.createElement('img');
        img.className = 'one-posterimg';
        img.alt = 'Nokveth';
        wrap.appendChild(img);

        var name = document.createElement('input');
        name.className = 'one-sig';
        name.type = 'text';
        name.dir = 'rtl';
        name.placeholder = 'اسمك على الصورة (اختياري)';
        name.value = state.sign || '';
        wrap.appendChild(name);

        var row = el('div', 'one-posterrow');
        var save = el('button', 'one-btn one-btn-primary', 'حفظ الصورة');
        save.type = 'button';
        var close = el('button', 'one-btn', 'اقفل');
        close.type = 'button';
        row.appendChild(save);
        row.appendChild(close);
        wrap.appendChild(row);

        var v = veil(wrap);
        close.addEventListener('click', function () { closeVeil(v); });

        var paint = function () {
            achieveCanvas(play.data.arabic, play.given, play.seconds, name.value.trim()).then(function (url) {
                img.src = url;
            });
        };

        save.addEventListener('click', function () {
            if (img.src) saveDataUrl(img.src, 'nokveth.png');
        });

        var timer = null;
        name.addEventListener('input', function () {
            if (timer) clearTimeout(timer);
            timer = setTimeout(paint, 450);
        });

        paint();
    }

    /* ---- الشفرة كاملة: the card ---- */

    function veil(child) {
        var v = el('div', 'one-veil');
        v.appendChild(child);
        v.addEventListener('click', function (ev) { if (ev.target === v) closeVeil(v); });
        document.body.appendChild(v);
        return v;
    }

    function closeVeil(v) {
        if (v && v.parentNode) v.parentNode.removeChild(v);
    }

    function openCard() {
        if (!state.word) return;
        var wrap = el('div', 'one-cardwrap');
        var card = el('div', 'one-card');
        card.appendChild(el('div', 'one-cardt', 'Nokveth Cipher'));

        var row = el('div', 'one-cardg');
        glyphGroups(row, state.word);
        card.appendChild(row);

        var wordLine = el('div', 'one-cardw', state.word);
        card.appendChild(wordLine);
        wrap.appendChild(card);

        var foot = el('div', 'one-cardrow');
        var sw = el('label', 'one-sw');
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = true;
        sw.appendChild(cb);
        sw.appendChild(document.createElement('i'));
        sw.appendChild(document.createTextNode('مع النطق'));
        foot.appendChild(sw);

        var btns = el('div', 'one-tools');
        var save = el('button', 'one-tool', 'حفظ الصورة');
        save.type = 'button';
        save.addEventListener('click', function () { saveCard(cb.checked, save); });
        var pr = el('button', 'one-tool', 'توقيع');
        pr.type = 'button';
        pr.addEventListener('click', function () {
            closeVeil(wrap.parentNode);
            openPoster();
        });
        var close = el('button', 'one-tool', 'اقفل');
        close.type = 'button';
        close.addEventListener('click', function () { closeVeil(wrap.parentNode); });
        btns.appendChild(save);
        btns.appendChild(pr);
        btns.appendChild(close);
        foot.appendChild(btns);
        wrap.appendChild(foot);

        cb.addEventListener('change', function () { wordLine.style.display = cb.checked ? '' : 'none'; });

        veil(wrap);
    }

    function loadImg(src) {
        return new Promise(function (resolve) {
            var im = new Image();
            im.onload = function () { resolve(im); };
            im.onerror = function () { resolve(null); };
            im.src = src;
        });
    }

    function roundRect(g, x, y, w, h, r) {
        g.beginPath();
        g.moveTo(x + r, y);
        g.arcTo(x + w, y, x + w, y + h, r);
        g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r);
        g.arcTo(x, y, x + w, y, r);
        g.closePath();
    }

    async function cardCanvas(withWord) {
        var W = 1080;
        var H = 1350;
        var cv = document.createElement('canvas');
        cv.width = W;
        cv.height = H;
        var g = cv.getContext('2d');
        g.fillStyle = '#0d0b0b';
        g.fillRect(0, 0, W, H);
        g.strokeStyle = 'rgba(232,60,51,0.45)';
        g.lineWidth = 6;
        roundRect(g, 40, 40, W - 80, H - 80, 48);
        g.stroke();

        g.fillStyle = 'rgba(246,239,230,0.5)';
        g.font = '400 44px "Season Mix", Georgia, serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('Nokveth Cipher', W / 2, 190);

        var letters = state.word.split('');
        var imgs = await Promise.all(letters.map(function (l) { return GLYPH[l] ? loadImg(GLYPH[l]) : null; }));
        imgs = imgs.filter(Boolean);
        if (imgs.length) {
            var h = 300;
            var gap = 34;
            var widths = imgs.map(function (im) { return im.width * (h / im.height); });
            var total = widths.reduce(function (a, b) { return a + b; }, 0) + gap * (imgs.length - 1);
            var k = Math.min(1, (W - 260) / total);
            var w = widths.map(function (x) { return x * k; });
            var all = w.reduce(function (a, b) { return a + b; }, 0) + gap * k * (imgs.length - 1);
            var x = W / 2 - all / 2;
            var y = withWord ? H / 2 - 190 : H / 2 - h * k / 2;
            g.filter = 'invert(1)';
            for (var i = 0; i < imgs.length; i += 1) {
                g.drawImage(imgs[i], x, y, w[i], h * k);
                x += w[i] + gap * k;
            }
            g.filter = 'none';
        }

        if (withWord) {
            g.fillStyle = 'rgba(246,239,230,0.82)';
            g.font = '400 62px "Noto Kufi Arabic", system-ui, sans-serif';
            g.fillText(state.word, W / 2, H / 2 + 190);
        }
        return cv;
    }

    function download(cv, name) {
        try {
            cv.toBlob(function (blob) {
                if (!blob) return;
                var a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = name;
                document.body.appendChild(a);
                a.click();
                setTimeout(function () {
                    URL.revokeObjectURL(a.href);
                    a.parentNode.removeChild(a);
                }, 4000);
            }, 'image/png');
        } catch (e) { /* nothing to save */ }
    }

    async function saveCard(withWord, btn) {
        var cv = await cardCanvas(withWord);
        download(cv, 'nokveth.png');
        if (btn) {
            var old = btn.textContent;
            btn.textContent = 'اتحفظت ✓';
            setTimeout(function () { btn.textContent = old; }, 1400);
        }
    }

    /* ---- صورة المفتاح: the whole cipher as one image ---- */

    function saveKey(withPron, btn) {
        keyCanvas(withPron).then(function (cv) {
            download(cv, withPron ? 'nokveth-key-pronunciation.png' : 'nokveth-key.png');
            if (btn) {
                var old = btn.textContent;
                btn.textContent = 'اتنزلت ✓';
                setTimeout(function () { btn.textContent = old; }, 1800);
            }
        });
    }

    function openKey() {
        var wrap = el('div', 'one-cardwrap');
        var card = el('div', 'one-keycard');
        card.appendChild(el('div', 'one-cardt', 'صورة المفتاح'));

        var opt = function (title, sub, withPron) {
            var b = el('button', 'one-keyopt');
            b.type = 'button';
            b.appendChild(el('span', 'one-keyopt-t', title));
            b.appendChild(el('span', 'one-keyopt-s', sub));
            b.addEventListener('click', function () { saveKey(withPron, b); });
            card.appendChild(b);
            return b;
        };
        opt('الرموز والترجمة', 'حرف ورمزه', false);
        opt('الرموز والترجمة والنطق', 'حرف ورمزه ونطقه', true);

        var close = el('button', 'one-tool one-keyclose', 'اقفل');
        close.type = 'button';
        card.appendChild(close);
        wrap.appendChild(card);

        var v = veil(wrap);
        close.addEventListener('click', function () { closeVeil(v); });
    }

    /* ---- طبع الشفرة: the poster card ---- */

    var GLYPH_IMG = {};

    function loadGlyph(letter) {
        if (GLYPH_IMG[letter]) return Promise.resolve(GLYPH_IMG[letter]);
        return new Promise(function (resolve) {
            var src = GLYPH[letter];
            if (!src) { resolve(null); return; }
            var im = new Image();
            im.onload = function () {
                var c = document.createElement('canvas');
                c.width = im.naturalWidth;
                c.height = im.naturalHeight;
                var g = c.getContext('2d');
                g.drawImage(im, 0, 0);
                g.globalCompositeOperation = 'source-in';
                g.fillStyle = '#e8402f';
                g.fillRect(0, 0, c.width, c.height);
                GLYPH_IMG[letter] = c;
                resolve(c);
            };
            im.onerror = function () { resolve(null); };
            im.src = src;
        });
    }

    function ratioOf(letter) {
        var c = GLYPH_IMG[letter];
        if (!c || !c.height) return 0.72;
        return c.width / c.height;
    }

    function layoutGlyphs(list, maxW, size, gapRatio, sepRatio) {
        var gap = size * gapRatio;
        var sep = size * sepRatio;
        var lines = [];
        var line = [];
        var width = 0;
        list.forEach(function (word) {
            var pieces = [];
            word.split('').forEach(function (ch, i) {
                if (i) pieces.push({ gap: true, w: gap });
                pieces.push({ ch: ch, w: size * ratioOf(ch) });
            });
            var wordW = pieces.reduce(function (a, p) { return a + p.w; }, 0);
            var need = (line.length ? sep : 0) + wordW;
            if (line.length && width + need > maxW) {
                lines.push({ items: line, w: width });
                line = [];
                width = 0;
            }
            if (line.length) {
                line.push({ gap: true, sep: true, w: sep });
                width += sep;
            }
            pieces.forEach(function (p) { line.push(p); width += p.w; });
        });
        if (line.length) lines.push({ items: line, w: width });
        return lines;
    }

    function drawWordSep(g, cx, cy, size) {
        var img = GLYPH_IMG['/'];
        if (!img) return;
        var h = size * 0.62;
        var w = h * (img.width / img.height);
        g.save();
        g.globalAlpha = 0.92;
        g.drawImage(img, cx - w / 2, cy - h / 2, w, h);
        g.restore();
    }

    function posterFrame(g, w, h) {
        g.fillStyle = '#0a0a0b';
        g.fillRect(0, 0, w, h);
        var glow = g.createRadialGradient(w / 2, h * 0.45, 30, w / 2, h * 0.45, w * 0.8);
        glow.addColorStop(0, 'rgba(224, 52, 47, 0.17)');
        glow.addColorStop(1, 'rgba(224, 52, 47, 0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(224, 52, 47, 0.55)';
        g.lineWidth = 3;
        g.strokeRect(36, 36, w - 72, h - 72);
        g.strokeStyle = 'rgba(246, 239, 230, 0.12)';
        g.lineWidth = 1;
        g.strokeRect(52, 52, w - 104, h - 104);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#f6efe6';
        g.font = '600 58px Aime, Georgia, serif';
        try { g.letterSpacing = '14px'; } catch (e) { /* older engines */ }
        g.fillText('NOKVETH', w / 2, 168);
        try { g.letterSpacing = '0px'; } catch (e) { /* older engines */ }
        g.fillStyle = '#e8402f';
        g.fillRect(w / 2 - 62, 218, 124, 4);
    }

    function naskh(size) {
        return size + 'px "Noto Naskh Arabic", "Noto Sans Arabic", "Geeza Pro", system-ui, sans-serif';
    }

    /* the card: symbols, then the translation when asked for, then the signature */
    function posterCanvas(word, sign, withWord) {
        var W = 1080;
        var H = 1350;
        var list = words(word);
        var letters = [];
        list.forEach(function (w) { w.split('').forEach(function (c) { if (letters.indexOf(c) < 0) letters.push(c); }); });

        if (letters.indexOf('/') < 0) letters.push('/');
        return Promise.all(letters.map(loadGlyph)).then(function () {
            var c = document.createElement('canvas');
            c.width = W;
            c.height = H;
            var g = c.getContext('2d');
            posterFrame(g, W, H);

            var top = 300;
            var bottom = H - 150;
            if (sign) bottom -= 96;
            if (withWord) bottom -= 96;
            var maxW = W - 208;

            var size = 130;
            var lines = layoutGlyphs(list, maxW, size, 0.11, 0.5);
            while (size > 24 && (lines.length * size * 1.34 > bottom - top || lines.some(function (l) { return l.w > maxW; }))) {
                size -= 4;
                lines = layoutGlyphs(list, maxW, size, 0.11, 0.5);
            }

            var blockH = lines.length * size * 1.34;
            var y = top + Math.max(0, (bottom - top - blockH) / 2) + size * 0.67;
            lines.forEach(function (line) {
                var x = W / 2 + line.w / 2;
                line.items.forEach(function (item) {
                    x -= item.w;
                    if (item.sep) {
                        drawWordSep(g, x + item.w / 2, y, size);
                    } else if (!item.gap) {
                        var img = GLYPH_IMG[item.ch];
                        if (img) {
                            var h = size;
                            var w = h * (img.width / img.height);
                            g.drawImage(img, x, y - h / 2, w, h);
                        }
                    }
                });
                y += size * 1.34;
            });

            if (withWord) {
                g.textAlign = 'center';
                g.direction = 'rtl';
                g.fillStyle = '#f6efe6';
                var ws = 46;
                g.font = naskh(ws);
                while (ws > 20 && g.measureText(word).width > W - 320) {
                    ws -= 2;
                    g.font = naskh(ws);
                }
                g.fillText(word, W / 2, bottom + 46);
            }

            if (sign) {
                var ruleY = withWord ? bottom + 96 : bottom + 44;
                g.fillStyle = 'rgba(246, 239, 230, 0.18)';
                g.fillRect(W / 2 - 150, ruleY, 300, 1);
                g.textAlign = 'center';
                g.direction = 'rtl';
                g.fillStyle = '#f6efe6';
                g.font = naskh(44);
                g.fillText(sign, W / 2, ruleY + 58);
            }

            return c.toDataURL('image/png');
        });
    }

    /* the achievement card: solved, in how long, with the word and the answer */
    /* the achievement: a more formal poster than the site's own card —
       a gold-and-red double frame, the cipher it showed, and the answer under it */
    function achieveCanvas(word, answer, seconds, name) {
        var W = 1080;
        var H = 1350;
        var list = words(word);
        var letters = [];
        list.forEach(function (w) { w.split('').forEach(function (c) { if (letters.indexOf(c) < 0) letters.push(c); }); });
        if (letters.indexOf('/') < 0) letters.push('/');

        function panel(g, x, y, w, h) {
            var r = 20;
            g.beginPath();
            g.moveTo(x + r, y);
            g.lineTo(x + w - r, y);
            g.quadraticCurveTo(x + w, y, x + w, y + r);
            g.lineTo(x + w, y + h - r);
            g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
            g.lineTo(x + r, y + h);
            g.quadraticCurveTo(x, y + h, x, y + h - r);
            g.lineTo(x, y + r);
            g.quadraticCurveTo(x, y, x + r, y);
            g.closePath();
            g.fillStyle = 'rgba(255, 255, 255, 0.028)';
            g.fill();
            g.strokeStyle = 'rgba(201, 162, 74, 0.26)';
            g.lineWidth = 1.5;
            g.stroke();
        }

        function ornament(g, x, y, s) {
            g.save();
            g.translate(x, y);
            g.rotate(Math.PI / 4);
            g.fillStyle = 'rgba(201, 162, 74, 0.9)';
            g.fillRect(-s / 2, -s / 2, s, s);
            g.restore();
        }

        return Promise.all(letters.map(loadGlyph)).then(function () {
            var c = document.createElement('canvas');
            c.width = W;
            c.height = H;
            var g = c.getContext('2d');

            g.fillStyle = '#08080a';
            g.fillRect(0, 0, W, H);
            var warm = g.createRadialGradient(W / 2, 120, 40, W / 2, 120, W * 0.9);
            warm.addColorStop(0, 'rgba(201, 162, 74, 0.12)');
            warm.addColorStop(1, 'rgba(201, 162, 74, 0)');
            g.fillStyle = warm;
            g.fillRect(0, 0, W, H);
            var red = g.createRadialGradient(W / 2, H * 0.55, 60, W / 2, H * 0.55, W * 0.85);
            red.addColorStop(0, 'rgba(224, 52, 47, 0.15)');
            red.addColorStop(1, 'rgba(224, 52, 47, 0)');
            g.fillStyle = red;
            g.fillRect(0, 0, W, H);

            g.strokeStyle = 'rgba(201, 162, 74, 0.72)';
            g.lineWidth = 2.5;
            g.strokeRect(44, 44, W - 88, H - 88);
            g.strokeStyle = 'rgba(232, 64, 47, 0.42)';
            g.lineWidth = 1;
            g.strokeRect(62, 62, W - 124, H - 124);
            ornament(g, 44, 44, 13);
            ornament(g, W - 44, 44, 13);
            ornament(g, 44, H - 44, 13);
            ornament(g, W - 44, H - 44, 13);

            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.direction = 'ltr';
            g.fillStyle = 'rgba(246, 239, 230, 0.92)';
            g.font = '600 46px Aime, Georgia, serif';
            try { g.letterSpacing = '17px'; } catch (e) { /* older engines */ }
            g.fillText('NOKVETH', W / 2, 148);
            try { g.letterSpacing = '0px'; } catch (e) { /* older engines */ }
            g.fillStyle = 'rgba(201, 162, 74, 0.85)';
            g.fillRect(W / 2 - 92, 188, 184, 2);

            g.direction = 'rtl';
            g.shadowColor = 'rgba(224, 52, 47, 0.55)';
            g.shadowBlur = 26;
            g.fillStyle = '#fdf7f0';
            g.font = naskh(58);
            g.fillText('تم حل تحدي نوكفيث', W / 2, 262);
            g.shadowBlur = 0;
            g.shadowColor = 'transparent';

            var mins = Math.floor(seconds / 60);
            var secs = seconds % 60;
            var clockText = (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
            g.direction = 'ltr';
            g.fillStyle = '#f6efe6';
            g.font = '600 104px Aime, Georgia, serif';
            try { g.letterSpacing = '8px'; } catch (e) { /* older engines */ }
            g.fillText(clockText, W / 2, 372);
            try { g.letterSpacing = '0px'; } catch (e) { /* older engines */ }
            g.fillStyle = 'rgba(201, 162, 74, 0.32)';
            g.fillRect(W / 2 - 260, 438, 520, 1);

            /* the cipher it showed */
            panel(g, 96, 470, W - 192, 356);
            g.direction = 'rtl';
            g.textAlign = 'right';
            g.fillStyle = 'rgba(201, 162, 74, 0.85)';
            g.font = naskh(28);
            g.fillText('الشفرة', W - 132, 508);

            var maxW = W - 240;
            var size = 104;
            var lines = layoutGlyphs(list, maxW, size, 0.18, 0.55);
            while (size > 24 && (lines.length > 4 || lines.length * size * 1.45 > 250)) {
                size -= 4;
                lines = layoutGlyphs(list, maxW, size, 0.18, 0.55);
            }
            var blockH = lines.length * size * 1.45;
            var gy = 545 + Math.max(0, (250 - blockH) / 2) + size * 0.65;
            lines.forEach(function (line) {
                var x = W / 2 + line.w / 2;
                line.items.forEach(function (item) {
                    x -= item.w;
                    if (item.sep) {
                        drawWordSep(g, x + item.w / 2, gy, size);
                    } else if (!item.gap) {
                        var img = GLYPH_IMG[item.ch];
                        if (img) {
                            var h = size;
                            var w = h * (img.width / img.height);
                            g.drawImage(img, x, gy - h / 2, w, h);
                        }
                    }
                });
                gy += size * 1.45;
            });

            /* the answer */
            panel(g, 96, 848, W - 192, 254);
            g.direction = 'rtl';
            g.textAlign = 'right';
            g.fillStyle = 'rgba(201, 162, 74, 0.85)';
            g.font = naskh(28);
            g.fillText('الإجابة', W - 132, 886);

            g.textAlign = 'center';
            g.fillStyle = '#f6efe6';
            var fs = 54;
            var rows = [];
            function wrap(fontSize) {
                g.font = naskh(fontSize);
                var parts = String(word || '').split(/\s+/);
                var row = '';
                rows = [];
                parts.forEach(function (piece) {
                    var t = row ? row + ' ' + piece : piece;
                    if (g.measureText(t).width > W - 300 && row) { rows.push(row); row = piece; } else { row = t; }
                });
                if (row) rows.push(row);
            }
            wrap(fs);
            while (fs > 24 && rows.length * fs * 1.45 > 170) { fs -= 2; wrap(fs); }
            var aH = rows.length * fs * 1.45;
            var ay = 916 + Math.max(0, (170 - aH) / 2) + fs * 0.7;
            rows.forEach(function (r) {
                g.fillText(r, W / 2, ay);
                ay += fs * 1.45;
            });

            /* signature + the small mark at the foot */
            g.fillStyle = 'rgba(201, 162, 74, 0.28)';
            g.fillRect(W / 2 - 110, 1152, 220, 1);
            if (name) {
                g.direction = 'rtl';
                g.fillStyle = 'rgba(201, 162, 74, 0.92)';
                g.font = naskh(38);
                g.fillText(name, W / 2, 1196);
            }
            g.direction = 'ltr';
            g.fillStyle = 'rgba(246, 239, 230, 0.34)';
            g.font = '500 22px Aime, Georgia, serif';
            try { g.letterSpacing = '8px'; } catch (e) { /* older engines */ }
            g.fillText('NOKVETH CIPHER', W / 2, 1258);
            try { g.letterSpacing = '0px'; } catch (e) { /* older engines */ }

            return c.toDataURL('image/png');
        });
    }

    function saveDataUrl(url, name) {
        try {
            var a = document.createElement('a');
            a.href = url;
            a.download = name || 'nokveth.png';
            document.body.appendChild(a);
            a.click();
            a.remove();
        } catch (e) { /* the image stays on screen */ }
    }

    function openPoster() {
        if (!state.word) return;
        var wrap = el('div', 'one-posterwrap');

        var img = document.createElement('img');
        img.className = 'one-posterimg';
        img.alt = 'Nokveth';
        wrap.appendChild(img);

        var sig = document.createElement('input');
        sig.className = 'one-sig';
        sig.type = 'text';
        sig.dir = 'rtl';
        sig.placeholder = 'توقيعك على الصورة (اختياري)';
        sig.value = state.sign || '';
        sig.autocomplete = 'off';
        wrap.appendChild(sig);

        var row = el('div', 'one-posterrow');
        var trans = el('button', 'one-btn' + (state.showTrans ? ' is-on' : ''), 'الترجمة');
        trans.type = 'button';
        var save = el('button', 'one-btn one-btn-primary', 'حفظ الصورة');
        save.type = 'button';
        var close = el('button', 'one-btn', 'اقفل');
        close.type = 'button';
        row.appendChild(trans);
        row.appendChild(save);
        row.appendChild(close);
        wrap.appendChild(row);

        var v = veil(wrap);
        close.addEventListener('click', function () { closeVeil(v); });

        var paint = function () {
            posterCanvas(state.word, sig.value.trim(), state.showTrans).then(function (url) {
                img.src = url;
            });
        };

        trans.addEventListener('click', function () {
            state.showTrans = !state.showTrans;
            trans.classList.toggle('is-on', state.showTrans);
            paint();
        });

        save.addEventListener('click', function () {
            if (img.src) saveDataUrl(img.src, 'nokveth.png');
        });

        var timer = null;
        sig.addEventListener('input', function () {
            state.sign = sig.value;
            if (timer) clearTimeout(timer);
            timer = setTimeout(paint, 450);
        });

        paint();
    }

    /* ---- الجولة ---- */

    function closeVeils() {
        Array.prototype.forEach.call(document.querySelectorAll('.one-veil'), function (v) {
            if (v.parentNode) v.parentNode.removeChild(v);
        });
    }

    function byText(root, text) {
        if (!root) return null;
        var found = null;
        Array.prototype.forEach.call(root.querySelectorAll('button'), function (b) {
            if (!found && b.textContent.trim() === text) found = b;
        });
        return found;
    }

    function closeVeils() {
        Array.prototype.forEach.call(document.querySelectorAll('.one-veil'), function (v) {
            if (v.parentNode) v.parentNode.removeChild(v);
        });
    }

    function byText(root, text) {
        if (!root) return null;
        var found = null;
        Array.prototype.forEach.call(root.querySelectorAll('button'), function (b) {
            if (!found && b.textContent.trim() === text) found = b;
        });
        return found;
    }

    function openTour() {
        var startTab = 'decode';
        TABS.forEach(function (t) { if (ui.tabs[t.id] && ui.tabs[t.id].classList.contains('is-on')) startTab = t.id; });
        var step = 0;
        var block = el('div', 'one-tourblock');
        var spot = el('div', 'one-spot');
        var tip = el('div', 'one-tip');
        var counter = el('div', 'one-tipcounter');
        var title = el('div', 'one-tipt');
        var text = el('p', 'one-tipp');
        var sample = el('div', 'one-tipsym');
        var row = el('div', 'one-tiprow');
        var back = el('button', 'one-btn', 'رجوع');
        back.type = 'button';
        var next = el('button', 'one-btn one-btn-primary', 'التالي');
        next.type = 'button';
        var skip = el('button', 'one-btn one-tiplink', 'تخطي');
        skip.type = 'button';
        tip.appendChild(counter);
        tip.appendChild(title);
        tip.appendChild(text);
        tip.appendChild(sample);
        tip.appendChild(row);
        row.appendChild(back);
        row.appendChild(next);
        row.appendChild(skip);
        block.appendChild(spot);
        block.appendChild(tip);
        document.body.appendChild(block);

        var leaveStep = null;

        var cleanup = function () {
            if (leaveStep) {
                try { leaveStep(); } catch (e) { /* keep going */ }
                leaveStep = null;
            }
        };

        var nodeFor = function (s) {
            var node = null;
            if (s.selNow) node = s.selNow();
            if (!node && typeof s.sel === 'function') node = s.sel();
            if (!node && typeof s.sel === 'string' && ui.panels[s.tab]) node = ui.panels[s.tab].querySelector(s.sel);
            return node;
        };

        var paint = function () {
            var s = TOUR[step];
            var node = nodeFor(s);
            if (!node) {
                spot.hidden = true;
                tip.style.transform = 'translateX(-50%)';
                tip.style.top = '18%';
                tip.style.left = '50%';
                return;
            }
            var r = node.getBoundingClientRect();
            spot.hidden = false;
            spot.style.transform = 'none';
            spot.style.top = (r.top - 8) + 'px';
            spot.style.left = (r.left - 8) + 'px';
            spot.style.width = (r.width + 16) + 'px';
            spot.style.height = (r.height + 16) + 'px';
            var vh = window.innerHeight, vw = window.innerWidth;
            var tw2 = Math.min(360, vw - 24);
            tip.style.width = tw2 + 'px';
            tip.style.transform = 'none';
            var th = tip.offsetHeight || 200;
            var below = r.bottom + 18;
            var top = (below + th < vh - 10) ? below : Math.max(12, r.top - th - 18);
            if (top + th > vh - 10) top = Math.max(12, vh - th - 12);
            tip.style.top = top + 'px';
            var left = Math.min(Math.max(12, r.left + r.width / 2 - tw2 / 2), vw - tw2 - 12);
            tip.style.left = left + 'px';
        };

        var close = function () {
            tourSeq += 1;
            cleanup();
            closeVeils();
            if (block.parentNode) block.parentNode.removeChild(block);
            window.removeEventListener('resize', paint);
            if (ui.field) {
                ui.field.value = '';
                ui.field.dispatchEvent(new Event('input', { bubbles: true }));
            }
            state.level = 'easy';
            showTab(startTab);
        };

        /* the words go up at once; whatever the step does runs behind them and
           can be abandoned the instant the user moves on */
        var showStep = function () {
            tourSeq += 1;
            cleanup();
            var s = TOUR[step];
            showTab(s.tab);
            counter.textContent = (step + 1) + ' / ' + TOUR.length;
            title.textContent = s.t;
            text.textContent = s.p;
            sample.textContent = '';
            sample.hidden = !s.sym;
            if (s.sym) glyphGroups(sample, s.sym);
            back.hidden = step === 0;
            next.textContent = step === TOUR.length - 1 ? 'خلصت' : 'التالي';
            if (s.leave) leaveStep = s.leave;
            var node = nodeFor(s);
            if (node && node.scrollIntoView) {
                try { node.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (e) { node.scrollIntoView(); }
            }
            paint();
            var mine = tourSeq;
            if (s.act) {
                Promise.resolve().then(s.act).then(function () {
                    if (mine !== tourSeq) return;
                    var again = nodeFor(s);
                    if (again && again.scrollIntoView) {
                        try { again.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (e) { /* keep going */ }
                    }
                    paint();
                }).catch(function () { /* a step that fails still leaves the tour usable */ });
            }
            setTimeout(function () { if (mine === tourSeq) paint(); }, 260);
        };

        back.addEventListener('click', function () {
            if (step === 0) return;
            step -= 1;
            showStep();
        });
        next.addEventListener('click', function () {
            if (step === TOUR.length - 1) { close(); return; }
            step += 1;
            showStep();
        });
        skip.addEventListener('click', close);
        window.addEventListener('resize', paint);
        showStep();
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
        await readGlyphs();
        buildShell();
        if (Object.keys(GLYPH).length < 20) {
            readGlyphs().then(function () { fillLearn(); });
        }
        document.documentElement.classList.add('one-on');
        var hash = location.hash || '';
        if (hash.indexOf('#t=') === 0) {
            showTab('code');
            if (ui.setCodeMode) ui.setCodeMode('open');
            ui.codeIn.value = location.href;
            var data = parseChallenge(location.href);
            if (data && ui.startPlay) ui.startPlay(data);
            return;
        }
        var touch = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
        if (!touch) ui.field.focus();
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        setTimeout(start, 300);
    } else {
        document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 300); });
    }
})();
