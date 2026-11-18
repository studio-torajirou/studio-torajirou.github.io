/**
 * page-extra.js — トップの、読み込みが終わった印と、Instagram のボタン（前からある作り。HTML の中から移した）
 *   ★2026-10-26：トップの HTML のいちばん下にあった物を、そのまま外のファイルへ移した（CSP の script-src から 'unsafe-inline' を外すため）
 */
window.addEventListener('load', function() {
    // ページ内の全ての要素（画像やフォント含む）が読み込まれたら実行
    document.body.classList.add('is-loaded');
});

// ▼▼▼ 新規追加：Instagram直接遷移ロジック ▼▼▼
function openInstagram(username) {
    try {
        if (!username) {
            throw new Error("ユーザー名が未指定です");
        }

        const appUrl = 'instagram://user?username=' + username;
        const webUrl = 'https://www.instagram.com/' + username + '/';
        const start = Date.now();

        // 1. アプリの起動を試みる
        window.location.href = appUrl;

        // 2. 500ミリ秒後に遷移していなければブラウザ版を表示
        setTimeout(function() {
            if (Date.now() - start < 1000) {
                window.location.href = webUrl;
            }
        }, 500);
    } catch (error) {
        console.error("遷移エラー:", error);
        if (username) {
            window.location.href = 'https://www.instagram.com/' + username + '/';
        }
    }
}

// ★2026-10-26：Instagram のボタンの onclick（HTML の中の動き）を外し、ここで受ける（data-insta にアカウントの名前）
document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-insta]') : null;
    if (!a) return;
    e.preventDefault();
    openInstagram(a.getAttribute('data-insta'));
});
