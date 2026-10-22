import { describe, expect, it } from 'vitest'
import { titleDisplay } from './titleModel'

describe('titleDisplay', () => {
  it.each([
    ['T1 게스트', { name: 'guest-guest_abc', isGuest: true }, true, '안녕하세요'],
    ['T2 일반 사용자', { name: '김태훈', isGuest: false }, false, '김태훈님, 안녕하세요'],
    ['T3 이름에 guest가 있는 일반 사용자', { name: 'guestbook 운영자', isGuest: false }, false, 'guestbook 운영자님, 안녕하세요'],
    ['T4 세션 로딩 중', undefined, false, '안녕하세요'],
    ['T5 isGuest 없음(예전 세션)', { name: '김태훈' }, false, '김태훈님, 안녕하세요'],
    ['T6 빈 이름', { name: '  ', isGuest: false }, false, '안녕하세요'],
  ])('%s', (_, user, isGuest, greeting) => {
    expect(titleDisplay(user)).toEqual({ isGuest, greeting })
  })
})
