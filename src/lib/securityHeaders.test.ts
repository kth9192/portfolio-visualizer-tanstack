import { describe, expect, it } from 'vitest'
import { withSecurityHeaders } from './securityHeaders'

describe('withSecurityHeaders', () => {
  it('보안 헤더를 붙이고 상태·본문을 유지한다', async () => {
    const res = withSecurityHeaders(
      new Response('hi', {
        status: 201,
        headers: { 'content-type': 'text/plain' },
      }),
    )
    expect(res.status).toBe(201)
    expect(await res.text()).toBe('hi')
    expect(res.headers.get('content-type')).toBe('text/plain')
    expect(res.headers.get('x-frame-options')).toBe('DENY')
    expect(res.headers.get('content-security-policy')).toContain(
      "frame-ancestors 'none'",
    )
  })

  it('헤더가 잠긴 리다이렉트에도 붙인다', () => {
    const res = withSecurityHeaders(
      Response.redirect('http://localhost:3000/login', 302),
    )
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe('http://localhost:3000/login')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
  })

  it('쿠키를 여러 개 그대로 넘긴다', () => {
    const headers = new Headers()
    headers.append('set-cookie', 'a=1; Path=/')
    headers.append('set-cookie', 'b=2; Path=/')
    const res = withSecurityHeaders(new Response(null, { headers }))
    expect(res.headers.getSetCookie()).toEqual(['a=1; Path=/', 'b=2; Path=/'])
  })

  it('응답이 이미 정한 값은 덮지 않는다', () => {
    const res = withSecurityHeaders(
      new Response(null, { headers: { 'Referrer-Policy': 'no-referrer' } }),
    )
    expect(res.headers.get('referrer-policy')).toBe('no-referrer')
  })
})
