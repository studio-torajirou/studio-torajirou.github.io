/* =========================================
   クラス紹介（トピックス）の取得先
   旧システムは GitHub 上の classData.json を直接読んでいたが、
   いまは管理画面で編集した内容をバックエンドから受け取る。
   通信先の設定は api.js にまとめてある。
   ========================================= */


document.addEventListener('DOMContentLoaded', () => {
    
    // ページの一番下の年を、今年にする（毎年書き直さなくてよいように）
    const footerYear = document.getElementById('footer-year');
    if (footerYear) footerYear.textContent = String(new Date().getFullYear());

    // 0. 先生が書き直した写真と文章（前に覚えたものがあれば、通信を待たずにすぐ当てる）
    setupSiteContent();

    // 1. クラス紹介データの読み込みと表示
    fetchClassData();

    // 2. メニューのふわっと開閉処理
    setupMenu();

    // 3. スクロール連動アニメーション（初期読み込み用）
    setupScrollAnimation();

    // 4. お問い合わせフォームの設定（追加）
    setupContactForm();
});


/* --- 関数: クラス情報の取得と表示 --- */
async function fetchClassData() {
    const container = document.getElementById('dynamic-class-list');

    try {
        const res = JSON.parse(await gas("apiGetTopics"));
        const dataList = (res && res.topics) ? res.topics : [];

        // 同じ答えに、書き直した写真と文章が入っている（通信の回数を増やさないため）
        if (res && res.success) receiveSiteContent(res.site);

        if (!res.success || dataList.length === 0) {
            container.innerHTML = '<p>現在クラス紹介の準備中です。</p>';
            return;
        }

        container.innerHTML = '';

        dataList.forEach((item) => {
            const div = document.createElement('div');
            div.className = 'class-item fade-in-scroll generated-item';

            if (item.image) {
                const wrap = document.createElement('div');
                wrap.className = 'img-wrapper';
                const img = document.createElement('img');
                img.src = item.image;
                img.alt = item.title || '';
                img.className = 'class-img';
                // ★loading="lazy" は付けない。
                //   この画像は高さが決まっていない入れ物に入るため、遅延読み込みにすると
                //   「画面に入ったか」の判定が働かず、いつまでも表示されない。
                //   （実機で確認して見つけた。旧システムにも付いていなかった）
                wrap.appendChild(img);
                div.appendChild(wrap);
            }

            // ★お客様が入力した文字は textContent で入れる（HTMLとして解釈させない）
            const h3 = document.createElement('h3');
            h3.textContent = item.title || '';
            div.appendChild(h3);

            const p = document.createElement('p');
            String(item.text || '').split(String.fromCharCode(10)).forEach((line, i) => {
                if (i > 0) p.appendChild(document.createElement('br'));
                p.appendChild(document.createTextNode(line));
            });
            div.appendChild(p);

            container.appendChild(div);
        });

        setTimeout(() => {
            setupScrollAnimation('.generated-item');
        }, 100);

    } catch (error) {
        console.log("データの取得に失敗しました:", error);
        container.innerHTML = '<p>現在情報を更新中です。</p>';
    }
}


/* --- 関数: メニュー開閉 --- */
function setupMenu() {
    const menuToggle = document.getElementById('menu-toggle');
    const navOverlay = document.getElementById('nav-overlay');
    const navLinks = document.querySelectorAll('.nav-list a');

    if (menuToggle && navOverlay) {
        // 読み上げのために、開いているかどうかと、ボタンの名前を合わせる
        const sync = () => {
            const open = navOverlay.classList.contains('active');
            menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            menuToggle.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
        };
        menuToggle.addEventListener('click', () => {
            navOverlay.classList.toggle('active');
            sync();
        });

        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                navOverlay.classList.remove('active');
                sync();
            });
        });
    }
}


/* --- 関数: スクロールアニメーション --- */
function setupScrollAnimation(selector = '.fade-in-scroll') {
    const fadeElements = document.querySelectorAll(selector);

    const scrollObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in-view');
                scrollObserver.unobserve(entry.target);
            }
        });
    }, {
        rootMargin: '0px 0px -50px 0px',
        threshold: 0.1
    });

    fadeElements.forEach(el => {
        scrollObserver.observe(el);
    });
}


/* --- 関数: お問い合わせフォームの制御（追加） --- */
function setupContactForm() {
    const contactModal = document.getElementById('contactModal');
    const successModal = document.getElementById('contactSuccessModal');
    const btnOpen = document.getElementById('btn-open-contact-form');
    const btnClose = document.getElementById('btn-close-contact');
    const btnSend = document.getElementById('btn-send-contact');
    const btnOk = document.getElementById('btn-close-contact-success');

    // 1. フォームを開く
    if (btnOpen && contactModal) {
        btnOpen.addEventListener('click', () => {
            // 以前に入力した情報の読み込み（もしあれば）
            try {
                const saved = localStorage.getItem("torajiro_user_info");
                if (saved) {
                    const u = JSON.parse(saved);
                    const elName = document.getElementById('contact-name');
                    const elPhone = document.getElementById('contact-phone');
                    const elEmail = document.getElementById('contact-email');
                    
                    if (u.name && elName && !elName.value) elName.value = u.name;
                    if (u.phone && elPhone && !elPhone.value) elPhone.value = u.phone;
                    if (u.email && elEmail && !elEmail.value) elEmail.value = u.email;
                }
            } catch (e) {}

            showContactErr('');
            // 人間かの確かめの札を、先に1枚もらっておく（api.js の tjHuman。キーが無ければ何もしない）
            if (typeof tjHuman !== 'undefined') tjHuman.prepare();
            contactModal.classList.add('open');
        });
    }

    /**
     * ★送れなかったときの文は、窓の中に出す（2026-10-18）。
     *   以前はブラウザの白い警告で、「スタジオまで直接ご連絡ください」と言うのに、連絡の方法が無かった。
     *   送れないとき（メールが止まっている・つながらない）は、Instagram を開くボタンを添える。
     */
    function showContactErr(text, withContact) {
        const box = document.getElementById('contact-err');
        if (!box) return;
        box.textContent = '';
        if (!text) { box.style.display = 'none'; return; }
        const p = document.createElement('p');
        p.textContent = text;
        box.appendChild(p);
        if (withContact) {
            const a = document.createElement('a');
            a.className = 'contact-insta';
            a.href = 'https://www.instagram.com/' + encodeURIComponent(STUDIO_INSTAGRAM) + '/';
            a.target = '_blank';
            a.rel = 'noopener';
            a.textContent = 'スタジオの Instagram を開く（@' + STUDIO_INSTAGRAM + '）';
            box.appendChild(a);
        }
        box.style.display = '';
        try { box.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }

    // 2. フォームを閉じる
    if (btnClose && contactModal) {
        btnClose.addEventListener('click', () => {
            contactModal.classList.remove('open');
        });
    }

    // モーダルの背景クリックで閉じる
    if (contactModal) {
        contactModal.addEventListener('click', (e) => {
            if (e.target === contactModal) {
                contactModal.classList.remove('open');
            }
        });
    }

    // 3. 送信処理
    if (btnSend) {
        btnSend.addEventListener('click', () => {
            const elName = document.getElementById('contact-name');
            const elPhone = document.getElementById('contact-phone');
            const elEmail = document.getElementById('contact-email');
            const elSubject = document.getElementById('contact-subject');
            const elBody = document.getElementById('contact-body');

            const name = elName ? elName.value.trim() : "";
            const phone = elPhone ? elPhone.value.trim() : "";
            const email = elEmail ? elEmail.value.trim() : "";
            const subject = elSubject ? elSubject.value : "";
            const body = elBody ? elBody.value.trim() : "";

            // 必須チェック
            if (!name || !email || !subject || !body) {
                showContactErr("必須項目（お名前・メール・ご用件・内容）を入力してください。");
                return;
            }
            showContactErr('');

            // ボタン無効化
            btnSend.disabled = true;
            btnSend.textContent = "送信中...";

            // 送信データ
            const payload = { 
                name: name, 
                phone: phone, 
                email: email, 
                subject: subject,
                body: body 
            };

            // api.js の gas 関数を呼び出し
            if (typeof gas === 'function') {
                gas("apiSendContact", JSON.stringify(payload)).then(res => {
                    btnSend.disabled = false;
                    btnSend.textContent = "送信する";
                    
                    let result;
                    try {
                        result = JSON.parse(res);
                    } catch (e) {
                        result = { success: false, error: "レスポンスの解析に失敗しました" };
                    }

                    if (result.success) {
                        // 成功時
                        if (contactModal) contactModal.classList.remove('open');
                        if (elBody) elBody.value = ""; // 本文のみクリア
                        if (successModal) successModal.classList.add('open');
                        
                        // 次回用に情報を保存
                        try {
                            localStorage.setItem("torajiro_user_info", JSON.stringify({ name, phone, email }));
                        } catch (e) {}

                    } else {
                        showContactErr("送信できませんでした。\n" + (result.error || ""), !!CONTACT_CODES[result.error_code]);
                    }
                }).catch(() => {
                    btnSend.disabled = false;
                    btnSend.textContent = "送信する";
                    showContactErr("通信がうまくいきませんでした。少し時間をおいてお試しください。", true);
                });
            } else {
                showContactErr("ただいま送信できません。ページを開き直してお試しください。", true);
                btnSend.disabled = false;
                btnSend.textContent = "送信する";
            }
        });
    }

    // 4. 送信完了モーダルを閉じる
    if (successModal) {
        if (btnOk) {
            btnOk.addEventListener('click', () => {
                successModal.classList.remove('open');
            });
        }
        successModal.addEventListener('click', (e) => {
            if (e.target === successModal) {
                successModal.classList.remove('open');
            }
        });
    }
}

/* =========================================
   ホームページの写真と文章
   （管理画面の「ホームページの編集」で先生が書き直したもの。2026-10-03）

   ★考え方
     ・このページに最初から書いてある文と写真が「元」。
       通信が届かなくても、書き直しが無くても、元のまま表示される。
     ・書き直した項目だけを、上から当てる。空に戻されたら元に戻す。
     ・一度受け取った内容は端末に覚えておき、次からは通信を待たずにすぐ当てる
       （開いた直後に文や写真が切り替わるのを見せないため）。
     ・文章は必ず「文字」として入れる（HTMLとしては解釈させない）。
   ========================================= */
const SITE_CACHE_KEY = 'torajiro_site_v1';
const SITE_TEXT_TARGETS = {
    heroTitle:    { id: 'site-hero-title',    kind: 'lines' },
    heroSub:      { id: 'site-hero-sub',      kind: 'lines' },
    conceptTitle: { id: 'site-concept-title', kind: 'lines' },
    conceptBody:  { id: 'site-concept-body',  kind: 'lines' },
    greetingTitle: { id: 'site-greeting-title', kind: 'lines' },   // 2026-12-03
    greetingBody: { id: 'site-greeting-body', kind: 'paragraphs' },
    contactLead:  { id: 'site-contact-lead',  kind: 'lines' },
    accessText:   { id: 'site-access-text',   kind: 'lines' },     // 2026-12-03
};
/**
 * ★2026-12-03 本人「文面を無くすボタン…チェックを入れるとそのセクションの文章が一切カットされる」
 *   「載せない」にした区切りで、隠す物。文だけの区切りは見出しごと（トップのメニューからも外す）、
 *   写真やボタンがある区切りは文だけ隠す（写真・地図・「ご予約はこちら」などのボタンは残す）。
 *   はじめての方への11項目は、項目ごとに隠す。11項目とも隠したら「はじめての方へ」の見出しも隠し、メニューからも外す。
 *   名前は裏側（worker/src/handlers/siteContent.js の HIDE_IDS）と同じ。ここに無い名前が届いても何もしない。
 */
const SITE_HIDE_TARGETS = {
    // いちばん上の言葉（hero）は消せない。ページでただ1つの大見出し（h1）なので（2026-12-03 本人と決めた）
    concept:  ['#concept', '.nav-list a[href="#concept"]'],
    // 料金は見出しと表だけ（「ご予約はこちら」のボタンは残す。2026-12-03 点検の中1）
    price:    ['#price .section-title', '#price .section-jp', '#site-price-list', '.nav-list a[href="#price"]'],
    greeting: ['#site-greeting-title', '#site-greeting-body'],
    contact:  ['#site-contact-lead'],
    access:   ['#site-access-text'],
};
let siteDefaults = null;      // このページに最初から書いてある中身の控え
const siteApplied = {};       // いま当ててある書き直し（同じものを2度当てない）

/**
 * HTMLの切れ端を、管理画面の入力欄と同じ形の文字にする。
 * 改行（<br>）は改行に、ほかの飾り（太字など）は外し、行の前後の空白は落とす。
 * ★tools/text-defaults.mjs（管理画面に渡す「はじめの文」を作る）にも同じ決まりがある。片方だけ変えないこと
 *   （変えると「書き直していないのに書き直した」と見なされ、太字が消える）。
 */
function siteHtmlToText(html) {
    return String(html || '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
        .split('\n').map((l) => l.trim()).filter((l) => l !== '')
        .join('\n');
}
function siteElementText(el, kind) {
    if (kind === 'paragraphs') {
        return Array.from(el.querySelectorAll('p')).map((p) => siteHtmlToText(p.innerHTML)).filter(Boolean).join('\n\n');
    }
    return siteHtmlToText(el.innerHTML);
}
function sitePriceRowsOf(dl) {
    return Array.from(dl.querySelectorAll('.price-row')).map((row) => ({
        name:  ((row.querySelector('dt') || {}).textContent || '').trim(),
        price: ((row.querySelector('dd') || {}).textContent || '').trim(),
    })).filter((r) => r.name || r.price);
}
function siteSetLines(el, text) {
    el.textContent = '';
    String(text).split('\n').forEach((line, i) => {
        if (i > 0) el.appendChild(document.createElement('br'));
        el.appendChild(document.createTextNode(line));
    });
}
function siteSetParagraphs(el, text) {
    el.textContent = '';
    String(text).split(/\n{2,}/).forEach((par) => {
        const p = document.createElement('p');
        siteSetLines(p, par);
        el.appendChild(p);
    });
}
/** 箇条書き（ul・ol）：1行を1つの項目にする。空の行は飛ばす（2026-12-03） */
function siteSetList(el, text) {
    el.textContent = '';
    String(text).split('\n').map((l) => l.trim()).filter((l) => l !== '').forEach((line) => {
        const li = document.createElement('li');
        li.textContent = line;
        el.appendChild(li);
    });
}
/** はじめての方への1項目の、本文の入れ物（見出しのすぐ下の p・ul・ol） */
function siteFirstBodyEl(item) {
    return item.querySelector(':scope > p, :scope > ul, :scope > ol');
}
function siteFirstBodyText(b) {
    if (b.tagName === 'P') return siteHtmlToText(b.innerHTML);
    return Array.from(b.querySelectorAll('li')).map((li) => siteHtmlToText(li.innerHTML)).filter(Boolean).join('\n');
}
/**
 * 1つの欄に、書き直しを当てる（または元へ戻す）。上の「文章」と同じ決まり：
 *   空・元と同じ文 → 元の形（太字などの飾りもそのまま）。前に当てていたら元へ戻す
 */
function siteApplyOne(el, key, v, defText, defHtml, setter) {
    if (!el) return;
    if (!v || v === defText) {
        if (siteApplied[key] !== undefined) { el.innerHTML = defHtml; delete siteApplied[key]; }
        return;
    }
    if (siteApplied[key] === v) return;
    setter(el, v);
    siteApplied[key] = v;
}
/** 「載せない」を当てる（入っていない区切りは、元どおり見せる） */
function siteApplyHidden(list) {
    const hide = new Set(Array.isArray(list) ? list.filter((x) => typeof x === 'string') : []);
    const toggle = (el, on) => {
        if (!el) return;
        // メニューの項目は、行（li）ごと隠す
        const target = (el.tagName === 'A' && el.closest('li')) ? el.closest('li') : el;
        target.classList.toggle('site-hidden', on);
    };
    Object.keys(SITE_HIDE_TARGETS).forEach((id) => {
        SITE_HIDE_TARGETS[id].forEach((sel) => document.querySelectorAll(sel).forEach((el) => toggle(el, hide.has(id))));
    });
    const items = Array.from(document.querySelectorAll('.first-item[data-first]'));
    let shown = 0;
    items.forEach((item) => {
        const on = hide.has(item.getAttribute('data-first'));
        toggle(item, on);
        if (!on) shown++;
    });
    const allFirstHidden = items.length > 0 && shown === 0;
    // 11項目とも隠したら、見出しも隠す（「ご予約はこちら」のボタンは残す。2026-12-03 点検の中1）
    document.querySelectorAll('#first .section-title, #first .section-jp').forEach((el) => toggle(el, allFirstHidden));
    document.querySelectorAll('.nav-list a[href="#first"]').forEach((a) => toggle(a, allFirstHidden));
}
/** 当スタジオのバックエンドが配っている写真のURLか（よそのURLは受け付けない） */
function siteOwnMedia(u) {
    const base = String(API_URL).replace(/\/+$/, '') + '/media/';
    return typeof u === 'string' && u.indexOf(base) === 0 && /^[A-Za-z0-9_-]{8,64}$/.test(u.slice(base.length));
}

function setupSiteContent() {
    // 元の中身を控える（書き直しを空に戻されたとき、ここへ戻す）
    siteDefaults = { html: {}, text: {}, priceHtml: '', priceRows: '[]', greetingSrc: '' };
    Object.keys(SITE_TEXT_TARGETS).forEach((name) => {
        const el = document.getElementById(SITE_TEXT_TARGETS[name].id);
        if (!el) return;
        siteDefaults.html[name] = el.innerHTML;
        siteDefaults.text[name] = siteElementText(el, SITE_TEXT_TARGETS[name].kind);
    });
    const dl = document.getElementById('site-price-list');
    if (dl) { siteDefaults.priceHtml = dl.innerHTML; siteDefaults.priceRows = JSON.stringify(sitePriceRowsOf(dl)); }
    const gi = document.getElementById('site-greeting-img');
    if (gi) siteDefaults.greetingSrc = gi.getAttribute('src') || '';
    // はじめての方への11項目（2026-12-03）
    siteDefaults.first = {};
    document.querySelectorAll('.first-item[data-first]').forEach((item) => {
        const h = item.querySelector('h3');
        const b = siteFirstBodyEl(item);
        siteDefaults.first[item.getAttribute('data-first')] = {
            titleHtml: h ? h.innerHTML : '', title: h ? siteHtmlToText(h.innerHTML) : '',
            bodyHtml: b ? b.innerHTML : '',  body: b ? siteFirstBodyText(b) : '',
        };
    });

    try {
        const saved = JSON.parse(localStorage.getItem(SITE_CACHE_KEY) || 'null');
        if (saved) applySiteContent(saved);
    } catch (e) { /* 覚え書きが壊れていても、元のまま表示するだけ */ }
}

/** バックエンドから届いた内容を当て、次のために覚える */
function receiveSiteContent(site) {
    site = (site && typeof site === 'object') ? site : {};
    applySiteContent(site);
    try {
        if (Object.keys(site).length) localStorage.setItem(SITE_CACHE_KEY, JSON.stringify(site));
        else localStorage.removeItem(SITE_CACHE_KEY);
    } catch (e) { /* 覚えられなくても表示には困らない */ }
}

function applySiteContent(site) {
    if (!siteDefaults) return;
    site = (site && typeof site === 'object') ? site : {};

    // 文章
    Object.keys(SITE_TEXT_TARGETS).forEach((name) => {
        const t = SITE_TEXT_TARGETS[name];
        const el = document.getElementById(t.id);
        if (!el) return;
        const v = (typeof site[name] === 'string') ? site[name] : '';
        if (!v || v === siteDefaults.text[name]) {
            // 書き直しなし（または元と同じ文）→ 元の形のまま。前に当てていたら元へ戻す
            if (siteApplied[name] !== undefined) { el.innerHTML = siteDefaults.html[name]; delete siteApplied[name]; }
            return;
        }
        if (siteApplied[name] === v) return;
        (t.kind === 'paragraphs' ? siteSetParagraphs : siteSetLines)(el, v);
        siteApplied[name] = v;
    });

    // はじめての方への11項目（2026-12-03）。届いた形がおかしければ、全部元の文
    const fi = (site.firstItems && typeof site.firstItems === 'object' && !Array.isArray(site.firstItems)) ? site.firstItems : {};
    Object.keys(siteDefaults.first || {}).forEach((id) => {
        const item = document.querySelector('.first-item[data-first="' + id + '"]');
        if (!item) return;
        const d = siteDefaults.first[id];
        const v = (Object.prototype.hasOwnProperty.call(fi, id) && fi[id] && typeof fi[id] === 'object') ? fi[id] : {};
        const b = siteFirstBodyEl(item);
        siteApplyOne(item.querySelector('h3'), 'first-t-' + id, typeof v.title === 'string' ? v.title : '', d.title, d.titleHtml, siteSetLines);
        siteApplyOne(b, 'first-b-' + id, typeof v.body === 'string' ? v.body : '', d.body, d.bodyHtml,
            (b && b.tagName !== 'P') ? siteSetList : siteSetLines);
    });

    // 載せない区切り（2026-12-03）
    siteApplyHidden(site.hidden);

    // 料金
    const dl = document.getElementById('site-price-list');
    if (dl) {
        const rows = Array.isArray(site.priceRows)
            ? site.priceRows.map((r) => ({ name: String((r && r.name) || '').trim(), price: String((r && r.price) || '').trim() }))
                .filter((r) => r.name || r.price).slice(0, 6)
            : [];
        const key = JSON.stringify(rows);
        if (!rows.length || key === siteDefaults.priceRows) {
            if (siteApplied.priceRows !== undefined) { dl.innerHTML = siteDefaults.priceHtml; delete siteApplied.priceRows; }
        } else if (siteApplied.priceRows !== key) {
            dl.textContent = '';
            rows.forEach((r) => {
                const row = document.createElement('div');
                row.className = 'price-row';
                const dt = document.createElement('dt'); dt.textContent = r.name;
                const dd = document.createElement('dd'); dd.textContent = r.price;
                row.appendChild(dt); row.appendChild(dd);
                dl.appendChild(row);
            });
            siteApplied.priceRows = key;
        }
    }

    // ごあいさつの写真
    const gi = document.getElementById('site-greeting-img');
    if (gi) {
        const u = siteOwnMedia(site.greetingImage) ? site.greetingImage : '';
        const want = u || siteDefaults.greetingSrc;
        if (gi.getAttribute('src') !== want) {
            // 新しい写真が開けなかったら、元の写真に戻す
            gi.onerror = function () { gi.onerror = null; gi.setAttribute('src', siteDefaults.greetingSrc); };
            gi.setAttribute('src', want);
        }
    }

    // いちばん上の写真
    siteSwapHero(siteOwnMedia(site.heroImage) ? site.heroImage : '');

    // ページ全体の背景（2026-11-30）
    siteSwapBg(siteOwnMedia(site.bgImage) ? site.bgImage : '');
}

/**
 * ページ全体の背景を替える（2026-11-30 本人「予約ページとtopページの背景も張り替えられるように」）。
 *   url が空 ＝ 替えていない → ページに最初から入っている絵（style.css の body::before）に戻す。
 *   新しい写真は、先に読み込んで、読めてから替える。読めなければ、今の背景のまま（真っ白にしない）。
 *   ★読み込みは、ページの読み込み完了（load）のあとに始める。
 *     トップは load まで本文が透明（page-extra.js の is-loaded）。写真の読み込みが load を待たせると、
 *     遅い回線では、ページ全体が出ない時間が延びる（2026-11-30 点検の中1。手元で測って load が3秒遅れた）。
 */
let siteBgWant = null;
function siteSwapBg(url) {
    const root = document.documentElement;
    siteBgWant = url;
    if ((root.getAttribute('data-site-bg') || '') === url) return;   // もうその背景になっている
    if (!url) { root.removeAttribute('data-site-bg'); root.style.removeProperty('--site-bg-img'); return; }
    const start = function () {
        if (siteBgWant !== url) return;                                // 待つ間に別の指示が来た
        const pre = new Image();
        pre.onload = function () {
            if (siteBgWant !== url) return;
            root.style.setProperty('--site-bg-img', "url('" + url + "')");
            root.setAttribute('data-site-bg', url);
        };
        pre.onerror = function () {
            // 開けない写真は、覚え書きから外す（次に開いたとき、もう試さない。ほかの覚え書きは残す）
            try {
                const s = JSON.parse(localStorage.getItem(SITE_CACHE_KEY) || 'null');
                if (s && s.bgImage === url) { delete s.bgImage; localStorage.setItem(SITE_CACHE_KEY, JSON.stringify(s)); }
            } catch (e) { /* 覚え書きが使えなくても、表示は元の絵のまま */ }
        };
        pre.src = url;
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
}

/** いちばん上の写真を替える。新しい写真を先に読み込み、ふわっと切り替える */
function siteSwapHero(url) {
    const top = document.getElementById('top');
    if (!top) return;
    if ((top.getAttribute('data-site-hero') || '') === url) return;   // もうその写真になっている
    top.setAttribute('data-site-hero', url);
    if (!url) { top.style.backgroundImage = ''; return; }             // 元の写真に戻す

    const pre = new Image();
    pre.onload = function () {
        if (top.getAttribute('data-site-hero') !== url) return;       // 待つ間に別の指示が来た
        const layer = document.createElement('div');
        layer.className = 'hero-swap';
        layer.style.backgroundImage = "url('" + url + "')";
        top.insertBefore(layer, top.firstChild);
        requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('is-in')));
        setTimeout(() => {
            if (top.getAttribute('data-site-hero') === url) top.style.backgroundImage = "url('" + url + "')";
            layer.remove();
        }, 900);
    };
    pre.onerror = function () { if (top.getAttribute('data-site-hero') === url) top.removeAttribute('data-site-hero'); };
    pre.src = url;
}
