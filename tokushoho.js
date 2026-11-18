/**
 * tokushoho.js — いまのキャンセルの締切を、裏側に聞いて表示する（聞けなければ、元の文のまま。前からある作り）
 *   ★2026-10-26：特定商取引法に基づく表記の HTML の中にあった物を、そのまま外のファイルへ移した（CSP の script-src から 'unsafe-inline' を外すため）
 */
// いまのキャンセルの締切を、裏側に聞いて表示する（聞けなければ、元の文のまま）
(async function () {
  try {
    const res = JSON.parse(await gas('apiGetTopics'));
    const h = Number(res && res.rules && res.rules.cancelDeadlineHours);
    if ([1, 3, 6, 12, 24, 48].includes(h)) {
      document.getElementById('law-deadline').textContent = 'レッスン開始の' + h + '時間前';
    }
  } catch (e) { /* 元の文のまま */ }
})();
