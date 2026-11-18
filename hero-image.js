/**
 * hero-image.js — 先生が管理画面で写真を変えていたら、前に覚えた写真を最初から出す（前からある作り。HTML の中から移した）
 *   ★2026-10-26：トップの HTML の中（<section id="top"> のすぐ下）にあった物を、そのまま外のファイルへ移した（CSP のため）。
 *   同じ場所で読み込むので、#top ができた直後に動く（今までと同じ順番）
 */
/* 先生が管理画面で写真を変えていたら、前に覚えた写真を最初から出す
   （元の写真から切り替わる瞬間を見せないため）。
   その写真がもう無くなっていたら、元の写真に戻す。 */
(function () {
    try {
        var saved = JSON.parse(localStorage.getItem('torajiro_site_v1') || 'null');
        var u = saved && saved.heroImage;
        if (!u || !/^https:\/\/[a-z0-9.-]+\/media\/[A-Za-z0-9_-]{8,64}$/.test(u)) return;
        var top = document.getElementById('top');
        top.style.backgroundImage = "url('" + u + "')";
        top.setAttribute('data-site-hero', u);
        var probe = new Image();
        probe.onerror = function () {
            top.style.backgroundImage = '';
            top.removeAttribute('data-site-hero');
            try { localStorage.removeItem('torajiro_site_v1'); } catch (e) {}
        };
        probe.src = u;
    } catch (e) {}
})();
