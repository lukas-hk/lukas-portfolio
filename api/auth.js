// Decap CMS GitHub OAuth 入口
// 需要環境變數 GITHUB_OAUTH_CLIENT_ID（喺 Vercel 設定）
export default function handler(req, res) {
  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID;
  if (!clientId) return res.status(500).send('未設定 GITHUB_OAUTH_CLIENT_ID');
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers.host;
  const redirectUri = `${proto}://${host}/api/callback`;
  const url = 'https://github.com/login/oauth/authorize'
    + `?client_id=${encodeURIComponent(clientId)}`
    + `&redirect_uri=${encodeURIComponent(redirectUri)}`
    + '&scope=repo,user';
  res.writeHead(302, { Location: url });
  res.end();
}
