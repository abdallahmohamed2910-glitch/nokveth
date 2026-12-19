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
        { tab: 'decode', sel: '.one-in', t: 'اكتب هنا',
          p: 'اكتب أي كلام عربي في الخانة دي. مثال: اكتب «نوكفيث» وتطلع رموزها على طول في السطر اللي تحت.', sym: 'نوكفيث' },
        { tab: 'decode', sel: '.one-out', demo: 'نوكفيث', t: 'الرموز بتطلع هنا',
          p: 'شكل «نوكفيث» بالرموز هو ده، وفاصل «/» بين كل كلمة واللي بعدها. دوس «الترجمة» يرجّعلك الكلمة عربي.', sym: 'نوكفيث' },
        { tab: 'decode', sel: '.one-image', t: 'فك صورة',
          p: 'دوس «صورة» واختار صورة فيها شفرة، الصورة تفضل ظاهرة والكلمة تطلع تحتها.' },
        { tab: 'learn', sel: '.one-grid', t: 'تعلّم الرموز',
          p: 'كل حرف ورمزه. دوس على أي حرف تسمع صوته. مثال: «ن» رمزها نقطة واحدة، و«ك» ركنة زي الزاوية.' },
        { tab: 'random', sel: '.one-dirs', t: 'اختار الاتجاه',
          p: '«التحدي حروف» يعني تشوف رموز وتكتب الكلمة بكيبورد موبايلك. «التحدي رموز» يعني تشوف الكلمة وتطلّع رموزها من الكيبورد اللي تحت.' },
        { tab: 'random', sel: '.one-levels', t: 'اختار الصعوبة',
          p: 'سهل كلمة، متوسط كلمتين، صعب جملة، ونوكفيث قطعة كبيرة بعدّاد بيعد لفوق.', sym: 'نوكفيث' },
        { tab: 'random', sel: '.one-chal', t: 'حل التحدي',
          p: 'اكتب إجابتك ودوس «تحقق». لو وقفت دوس «شوف الحل». ولو حليت نوكفيث يظهرلك «صورة الإنجاز» بالوقت والكلمة.' },
        { tab: 'code', sel: '.one-modes', t: 'تحدي بكود',
          p: '«اعمل تحدي» تطلّع كود أو لينك تبعته لصاحبك، و«افتح تحدي» تلعب كود حد بعتهولك. مثال الرموز: «نوكفيث».', sym: 'نوكفيث' }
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

        ui.mark = el('div', 'one-mark');
        chal.appendChild(ui.mark);
        ui.sol = el('div', 'one-sol');
        ui.sol.hidden = true;
        chal.appendChild(ui.sol);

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
        if (!ui.chalGlyphs || ui.chalGlyphs.hidden) return;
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
        ui.sol.hidden = false;
    }

    function checkChallenge() {
        var symbols = state.chalDirNow === 'B';
        var answer = symbols
            ? normSym(encodeSymbols(state.chalLetters || ''))
            : squash(ui.chalIn.value || '');
        if (!answer) return;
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
        for (var i = groups.length - 1; i > 0; i -= 1) {
            var j = Math.floor(Math.random() * (i + 1));
            var swap = groups[i];
            groups[i] = groups[j];
            groups[j] = swap;
        }
        return groups;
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
            if (!given.trim()) return;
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
        var h = size * 0.94;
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
    function achieveCanvas(word, answer, seconds, name) {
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

            g.textAlign = 'center';
            g.direction = 'rtl';
            g.fillStyle = 'rgba(246, 239, 230, 0.72)';
            g.font = naskh(34);
            g.fillText('تم حل التحدي', W / 2, 292);

            var mins = Math.floor(seconds / 60);
            var secs = seconds % 60;
            var clock = (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
            g.fillStyle = '#f6efe6';
            g.font = '600 96px Aime, Georgia, serif';
            try { g.letterSpacing = '6px'; } catch (e) { /* older engines */ }
            g.fillText(clock, W / 2, 392);
            try { g.letterSpacing = '0px'; } catch (e) { /* older engines */ }

            var maxW = W - 260;
            if (word.length > 40) {
                g.direction = 'rtl';
                g.textAlign = 'center';
                g.fillStyle = '#f6efe6';
                var fs = 40;
                g.font = naskh(fs);
                var parts = word.split(/\s+/);
                var row = '';
                var rows = [];
                parts.forEach(function (piece) {
                    var t = row ? row + ' ' + piece : piece;
                    if (g.measureText(t).width > maxW && row) { rows.push(row); row = piece; } else { row = t; }
                });
                if (row) rows.push(row);
                while (fs > 20 && rows.length * fs * 1.5 > 400) {
                    fs -= 2;
                    g.font = naskh(fs);
                    rows = [];
                    row = '';
                    parts.forEach(function (piece) {
                        var t = row ? row + ' ' + piece : piece;
                        if (g.measureText(t).width > maxW && row) { rows.push(row); row = piece; } else { row = t; }
                    });
                    if (row) rows.push(row);
                }
                var startY = 470 + Math.max(0, (520 - rows.length * fs * 1.5) / 2);
                rows.forEach(function (r, i) { g.fillText(r, W / 2, startY + i * fs * 1.5 + fs / 2); });
                g.textAlign = 'center';
            } else {
                var size = 108;
                var lines = layoutGlyphs(list, maxW, size, 0.11, 0.5);
                while (size > 24 && lines.length * size * 1.34 > 380) {
                    size -= 4;
                    lines = layoutGlyphs(list, maxW, size, 0.11, 0.5);
                }
                var blockH = lines.length * size * 1.34;
                var y = 500 + Math.max(0, (380 - blockH) / 2) + size * 0.67;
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
            }

            g.direction = 'rtl';
            g.textAlign = 'center';
            g.fillStyle = '#f6efe6';
            if (word.length <= 40) {
                var ws = 44;
                g.font = naskh(ws);
                while (ws > 20 && g.measureText(word).width > W - 320) {
                    ws -= 2;
                    g.font = naskh(ws);
                }
                g.fillText(word, W / 2, 960);
            }

            var sameAsWord = normalize(answer || '').replace(/\s+/g, '') === normalize(word || '').replace(/\s+/g, '');
            if (answer && !sameAsWord) {
                var arabicAnswer = /[\u0600-\u06FF]/.test(answer);
                g.fillStyle = 'rgba(246, 239, 230, 0.6)';
                g.direction = arabicAnswer ? 'rtl' : 'ltr';
                g.font = arabicAnswer ? naskh(30) : '26px ui-monospace, Menlo, monospace';
                var as = arabicAnswer ? 30 : 26;
                while (as > 14 && g.measureText(answer).width > W - 260) {
                    as -= 2;
                    g.font = arabicAnswer ? naskh(as) : as + 'px ui-monospace, Menlo, monospace';
                }
                g.fillText(answer, W / 2, 1016);
                g.direction = 'rtl';
            }

            g.fillStyle = 'rgba(246, 239, 230, 0.18)';
            g.fillRect(W / 2 - 150, 1090, 300, 1);
            g.fillStyle = '#f6efe6';
            g.font = naskh(40);
            g.fillText(name || '', W / 2, 1150);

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

        var close = function () {
            if (block.parentNode) block.parentNode.removeChild(block);
            showTab(startTab);
        };

        var target = function (s) {
            return ui.panels[s.tab] ? ui.panels[s.tab].querySelector(s.sel) : null;
        };

        var place = function () {
            var s = TOUR[step];
            showTab(s.tab);
            if (s.demo && ui.field) {
                ui.field.value = s.demo;
                ui.field.dispatchEvent(new Event('input', { bubbles: true }));
            }
            var node = target(s);
            counter.textContent = (step + 1) + ' / ' + TOUR.length;
            title.textContent = s.t;
            text.textContent = s.p;
            sample.textContent = '';
            sample.hidden = !s.sym;
            if (s.sym) glyphGroups(sample, s.sym);
            back.hidden = step === 0;
            next.textContent = step === TOUR.length - 1 ? 'خلصت' : 'التالي';
            var paint = function () {
                if (!node) {
                    spot.hidden = true;
                    tip.style.top = '20%';
                    tip.style.left = '50%';
                    tip.style.transform = 'translateX(-50%)';
                    return;
                }
                var r = node.getBoundingClientRect();
                spot.hidden = false;
                spot.style.top = (r.top - 8) + 'px';
                spot.style.left = (r.left - 8) + 'px';
                spot.style.width = (r.width + 16) + 'px';
                spot.style.height = (r.height + 16) + 'px';
                var vh = window.innerHeight, vw = window.innerWidth;
                var tw = Math.min(360, vw - 24);
                tip.style.width = tw + 'px';
                tip.style.transform = 'none';
                var th = tip.offsetHeight || 190;
                var below = r.bottom + 18;
                var top = (below + th < vh - 10) ? below : Math.max(12, r.top - th - 18);
                if (top + th > vh - 10) top = Math.max(12, vh - th - 12);
                tip.style.top = top + 'px';
                var left = Math.min(Math.max(12, r.left + r.width / 2 - tw / 2), vw - tw - 12);
                tip.style.left = left + 'px';
            };
            if (node && node.scrollIntoView) {
                try { node.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (e) { node.scrollIntoView(); }
            }
            setTimeout(paint, 30);
        };

        back.addEventListener('click', function () {
            if (step > 0) { step -= 1; place(); }
        });
        next.addEventListener('click', function () {
            if (step === TOUR.length - 1) { close(); return; }
            step += 1;
            place();
        });
        skip.addEventListener('click', close);
        window.addEventListener('resize', place);
        place();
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
