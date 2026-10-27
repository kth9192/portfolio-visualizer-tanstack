// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CompanyLogo } from './companyLogo'

describe('CompanyLogo', () => {
  afterEach(cleanup)

  it('로고 주소가 없으면 회사 부분 티커를 보여 준다', () => {
    render(<CompanyLogo symbol="BRK-B" name="Berkshire Hathaway" />)
    expect(screen.getByRole('img', { name: 'Berkshire Hathaway' }).textContent).toBe('BRK')
  })

  it('이미지를 못 불러오면 티커로 바꾼다', () => {
    render(<CompanyLogo symbol="WMT" name="Walmart" logoUrl="https://example.com/x.png" />)
    fireEvent.error(screen.getByRole('img', { name: 'Walmart' }))
    expect(screen.getByRole('img', { name: 'Walmart' }).textContent).toBe('WMT')
  })
})
