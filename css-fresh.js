/**
 * css-fresh.js — 見た目のファイル（style.css）を、開くたびに新しく読み込む（前からある作り。HTML の中から移した）
 *   ★2026-10-26：トップの HTML の中にあった物を、そのまま外のファイルへ移した（CSP の script-src から 'unsafe-inline' を外すため）
 *   プログラムが動かない端末では、HTML の <noscript> の中の style.css が使われる（今までどおり）
 */
var date = new Date();
var cssLink = document.createElement("link");
cssLink.rel = "stylesheet";
cssLink.href = "style.css?ver=" + date.getTime();
document.head.appendChild(cssLink);
