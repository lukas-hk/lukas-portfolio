// Decap CMS GitHub OAuth 回調
// 需要環境變數 GITHUB_OAUTH_CLIENT_ID / GITHUB_OAUTH_CLIENT_SECRET（喺 Vercel 設定，唔好寫入程式碼）
export default async function handler(req, res) {
  const code = req.query.code;
  if (!code) return res.status(400).send('缺少 code');
  const r = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: process.env.GITHUB_OAUTH_CLIENT_ID,
      client_secret: process.env.GITHUB_OAUTH_CLIENT_SECRET,
      code,
    }),
  });
  const data = await r.json();
  if (!data.access_token) return res.status(401).send('授權失敗');
  const message = `authorization:github:success:${JSON.stringify({ token: data.access_token, provider: 'github' })}`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html><html><body><script>
    (function() {
      function receiveMessage(e) {
        window.opener.postMessage(${JSON.stringify(message)}, e.origin);
        window.removeEventListener('message', receiveMessage, false);
      }
      window.addEventListener('message', receiveMessage, false);
      window.opener.postMessage('authorizing:github', '*');
    })();
  </script></body></html>`);
}
