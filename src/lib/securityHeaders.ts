// 서버가 만드는 모든 응답(페이지·서버 함수·/api/auth)에 붙인다.
// CSP는 스크립트 출처를 제한하지 않는다 — SSR이 인라인 스크립트를 넣어 nonce 없이 막으면 화면이 깨진다.
const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy':
    "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}

// Response.redirect 등은 헤더가 잠겨 있어 새 Response로 옮겨 담는다
export function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers)
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value)
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}
