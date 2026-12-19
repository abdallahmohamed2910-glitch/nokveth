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

    var TABS = [
        { id: 'decode', label: 'فك الشفرة' },
        { id: 'learn', label: 'تعلم' },
        { id: 'random', label: 'تحدي<br>عشوائي' },
        { id: 'code', label: 'تحدي<br>بكود' }
    ];

    var TOUR = [
        { t: 'الموقع ده إيه', p: 'Nokveth شفرة: بتحوّل الكلام العربي لرموز، وبترجّع الرموز عربي.' },
        { t: 'عربي ← شفرة', p: 'اكتب «نوكفيث» في الخانة، تطلع لك رموزها في سطر تحت.' },
        { t: 'شفرة ← عربي', p: 'الصق كود زي «2, 1... 9 8 2,, 2..» في الخانة، ودوس «الترجمة» تطلع لك «نوكفيث».' },
        { t: 'فك صورة', p: 'دوس «صورة» واختار صورة فيها شفرة. الصورة تفضل ظاهرة والكلمة تطلع تحتها.' },
        { t: 'تعلم', p: 'كل حرف ورمزه. دوس على أي حرف تسمع صوته. وتحت: الاختيارات، الرموز المتشابهة كل مجموعة لوحدها.' },
        { t: 'تحدي عشوائي', p: 'الموقع يعرض شفرة عشوائية بثلاث صعوبات: سهل كلمة، متوسط كلمتين، صعب جملة. اكتب الكلمة ودوس «تحقق»، ولو وقفت دوس «شوف الحل».' },
        { t: 'تحدي بكود', p: 'اعمل تحدي بكلمة أو جملة، وطلّع كود أو لينك تبعته لصاحبك. أو الصق كود حد وصلك، ودوس «الترجمة» تشوف الكلمة.' },
        { t: 'الأزرار', p: '«نسخ» ياخد الكود الرقمي، «نطق» يشغّل الصوت، «طبع الشفرة» يوريك الكارت صورة كبيرة، وتكتب توقيعك وتحفظها، و«الترجمة» توريك معنى الكود. والكيبورد المخفي بيفتح الرموز.' }
    ];

    var state = { word: '', mode: '', photo: null, chalWord: '', level: 'easy', codeMode: 'open', showTrans: false, chalDir: 'A', chalMin: 2 };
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
            var clean = normalize(raw);
            for (var i = 0; i < clean.length; i += 1) {
                var c = clean[i];
                if (/\s/.test(c)) { line.appendChild(el('span', 'one-gap')); continue; }
                var img = glyphImg(c, false);
                if (img) line.appendChild(img);
            }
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
        { id: 'hard', label: 'صعب', pool: CHALLENGE_LINES }
    ];

    function buildRandom() {
        var panel = el('section', 'one-panel');
        panel.setAttribute('data-panel', 'random');
        var box = el('div', 'one-box');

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

        ui.chalGlyphs = el('div', 'one-chalglyphs');
        chal.appendChild(ui.chalGlyphs);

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

        var row = el('div', 'one-chalrow');
        var newBtn = el('button', 'one-btn', 'تحدي جديد');
        newBtn.type = 'button';
        newBtn.addEventListener('click', function () { newChallenge(); });
        var solveBtn = el('button', 'one-btn', 'شوف الحل');
        solveBtn.type = 'button';
        solveBtn.addEventListener('click', function () {
            if (!state.chalWord) return;
            ui.sol.textContent = state.chalWord;
            ui.sol.hidden = false;
        });
        var checkBtn = el('button', 'one-btn one-btn-primary', 'تحقق');
        checkBtn.type = 'button';
        checkBtn.addEventListener('click', checkChallenge);
        row.appendChild(newBtn);
        row.appendChild(solveBtn);
        row.appendChild(checkBtn);
        chal.appendChild(row);

        ui.mark = el('div', 'one-mark');
        chal.appendChild(ui.mark);
        ui.sol = el('div', 'one-sol');
        ui.sol.hidden = true;
        chal.appendChild(ui.sol);

        box.appendChild(chal);
        panel.appendChild(box);
        return panel;
    }

    function newChallenge() {
        var lv = LEVELS.filter(function (l) { return l.id === state.level; })[0] || LEVELS[0];
        var pool = lv.pool.filter(function (w) { return w !== state.chalWord; });
        state.chalWord = pool[Math.floor(Math.random() * pool.length)];
        ui.chalGlyphs.textContent = '';
        words(state.chalWord).forEach(function (word) {
            var group = el('span', 'one-chalw');
            for (var i = 0; i < word.length; i += 1) {
                var img = glyphImg(word[i], false);
                if (img) group.appendChild(img);
            }
            ui.chalGlyphs.appendChild(group);
        });
        ui.chalIn.value = '';
        ui.mark.textContent = '';
        ui.mark.className = 'one-mark';
        ui.sol.textContent = '';
        ui.sol.hidden = true;
    }

    function checkChallenge() {
        var answer = normalize(ui.chalIn.value || '').replace(/\s+/g, '');
        if (!answer) return;
        var right = normalize(state.chalWord).replace(/\s+/g, '');
        ui.mark.className = 'one-mark ' + (answer === right ? 'ok' : 'no');
        ui.mark.textContent = answer === right ? '✓' : '✗';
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
        var dirA = el('button', 'one-chip' + (state.chalDir === 'A' ? ' is-on' : ''), 'التحدي رموز');
        dirA.type = 'button';
        var dirB = el('button', 'one-chip' + (state.chalDir === 'B' ? ' is-on' : ''), 'التحدي حروف');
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

        /* ---- open someone else's challenge ---- */
        var openPane = el('div', 'one-pane');
        var inrow = el('div', 'one-inrow');
        ui.codeIn = document.createElement('textarea');
        ui.codeIn.className = 'one-in';
        ui.codeIn.rows = 2;
        ui.codeIn.placeholder = 'الكود أو اللينك';
        ui.codeIn.spellcheck = false;
        ui.codeIn.addEventListener('input', function () {
            var text = ui.codeIn.value.trim();
            var arabic = text ? readChallenge(text) : '';
            if (arabic) { showCodeArabic(arabic); syncToPage(arabic); }
            else { ui.codeOut.hidden = true; ui.codeValue.textContent = ''; ui.codeWord = ''; }
        });
        inrow.appendChild(ui.codeIn);
        openPane.appendChild(inrow);

        ui.codeOut = el('div', 'one-out');
        ui.codeOut.hidden = true;
        ui.codeValue = el('div', 'one-value');
        ui.codeOut.appendChild(ui.codeValue);
        var tools = el('div', 'one-tools');
        var codeTrans = el('button', 'one-tool', 'الترجمة');
        codeTrans.type = 'button';
        codeTrans.hidden = true;
        codeTrans.addEventListener('click', function () {
            if (!ui.codeAnswer) return;
            ui.codeShown = !ui.codeShown;
            ui.codeAnswer.hidden = !ui.codeShown;
            codeTrans.classList.toggle('is-on', ui.codeShown);
        });
        ui.codeTrans = codeTrans;
        tools.appendChild(codeTrans);
        var copyBtn = el('button', 'one-tool', 'نسخ');
        copyBtn.type = 'button';
        copyBtn.addEventListener('click', function () {
            if (ui.codeWord) copyText(ui.codeWord, copyBtn);
        });
        var sayBtn = el('button', 'one-tool', 'نطق');
        sayBtn.type = 'button';
        sayBtn.addEventListener('click', function () {
            if (!ui.codeWord) return;
            syncToPage(ui.codeWord);
            var say = document.querySelector('.nk-out .nk-sayall') || document.querySelector('.nk-sayall');
            if (say) say.click();
        });
        tools.appendChild(copyBtn);
        tools.appendChild(sayBtn);
        ui.codeOut.appendChild(tools);
        openPane.appendChild(ui.codeOut);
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
        paint();

        panel.appendChild(box);
        return panel;
    }

    function showCodeArabic(text) {
        ui.codeWord = text;
        ui.codeShown = false;
        ui.codeValue.textContent = '';
        ui.codeAnswer = el('div', 'one-arabic', text);
        ui.codeAnswer.hidden = true;
        ui.codeValue.appendChild(ui.codeAnswer);
        if (ui.codeTrans) { ui.codeTrans.hidden = false; ui.codeTrans.classList.remove('is-on'); }
        ui.codeOut.hidden = false;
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
        state.word.split('').forEach(function (letter) {
            if (/\s/.test(letter)) { row.appendChild(el('span', 'one-gap')); return; }
            var img = glyphImg(letter, false);
            if (img) row.appendChild(img);
        });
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

    /* ---- طبع الشفرة: the old poster card, with a signature ---- */

    function setPageValue(node, value) {
        if (!node) return;
        var proto = node instanceof HTMLTextAreaElement
            ? HTMLTextAreaElement.prototype
            : HTMLInputElement.prototype;
        var desc = Object.getOwnPropertyDescriptor(proto, 'value');
        if (desc && desc.set) desc.set.call(node, value);
        else node.value = value;
        node.dispatchEvent(new Event('input', { bubbles: true }));
    }

    async function buildShot(sign) {
        openTab('أكتب');
        await wait(220);
        syncToPage(state.word);
        await wait(240);
        var sender = document.querySelector('#nk-sender');
        if (sender) setPageValue(sender, sign || '');
        await wait(140);
        var btn = document.querySelector('[data-tour="shot"]');
        if (!btn) return '';
        var before = (document.querySelector('.nk-shotimg') || {}).src || '';
        btn.click();
        for (var i = 0; i < 90; i += 1) {
            await wait(160);
            var im = document.querySelector('.nk-shotimg');
            var idle = !btn.disabled && btn.textContent.trim() !== 'بجهز الصورة…';
            if (im && im.src && im.src !== before) return im.src;
            if (im && im.src && idle && i > 6) return im.src;
        }
        var last = document.querySelector('.nk-shotimg');
        return last ? last.src : '';
    }

    /* the poster comes from the page itself: glyphs, frame, signature. When the
       translation is asked for, the word is written in the empty space the card
       leaves under the signature. */
    function composeWord(url, withWord) {
        return new Promise(function (resolve) {
            if (!state.word || !withWord) { resolve(url); return; }
            var im = new Image();
            im.onload = function () {
                try {
                    var c = document.createElement('canvas');
                    c.width = im.naturalWidth;
                    c.height = im.naturalHeight;
                    var g = c.getContext('2d');
                    g.drawImage(im, 0, 0);

                    g.textAlign = 'center';
                    g.direction = 'rtl';
                    g.textBaseline = 'middle';
                    g.fillStyle = '#f6efe6';
                    var font = function (s) {
                        return s + 'px "Noto Naskh Arabic", "Noto Sans Arabic", "Geeza Pro", system-ui, sans-serif';
                    };
                    var size = 44;
                    var max = c.width - 320;
                    g.font = font(size);
                    while (size > 20 && g.measureText(state.word).width > max) {
                        size -= 2;
                        g.font = font(size);
                    }
                    g.fillText(state.word, c.width / 2, 1245);
                    resolve(c.toDataURL('image/png'));
                } catch (e) { resolve(url); }
            };
            im.onerror = function () { resolve(url); };
            im.src = url;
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

        var busy = false;
        var again = false;
        var paint = async function () {
            if (busy) { again = true; return; }
            busy = true;
            var url = await buildShot(sig.value);
            if (url) img.src = await composeWord(url, state.showTrans);
            busy = false;
            if (again) { again = false; paint(); }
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
            timer = setTimeout(paint, 550);
        });

        paint();
    }

    /* ---- الجولة ---- */

    function openTour() {
        var step = 0;
        var card = el('div', 'one-tourcard');
        var counter = el('div', 'one-tourstep');
        var title = el('div', 'one-tourt');
        var text = el('p', 'one-tourp');
        var row = el('div', 'one-tourrow');
        var next = el('button', 'one-btn one-btn-primary', 'التالي');
        next.type = 'button';
        var done = el('button', 'one-btn', 'تمام');
        done.type = 'button';
        row.appendChild(next);
        row.appendChild(done);
        card.appendChild(counter);
        card.appendChild(title);
        card.appendChild(text);
        card.appendChild(row);

        var v = veil(card);
        var paint = function () {
            counter.textContent = (step + 1) + ' / ' + TOUR.length;
            title.textContent = TOUR[step].t;
            text.textContent = TOUR[step].p;
            next.textContent = step === TOUR.length - 1 ? 'من الأول' : 'التالي';
        };
        next.addEventListener('click', function () {
            step = (step + 1) % TOUR.length;
            paint();
        });
        done.addEventListener('click', function () { closeVeil(v); });
        paint();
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
            var incoming = '';
            try { incoming = decodeURIComponent(hash.slice(3)); } catch (e) { incoming = hash.slice(3); }
            showTab('code');
            if (ui.setCodeMode) ui.setCodeMode('open');
            ui.codeIn.value = incoming;
            var arabic = readChallenge(incoming);
            if (arabic) { showCodeArabic(arabic); syncToPage(arabic); }
            return;
        }
        ui.field.focus();
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        setTimeout(start, 300);
    } else {
        document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 300); });
    }
})();
