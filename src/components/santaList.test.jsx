import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import SantaList, { isHttpUrl } from './santaList'

describe('isHttpUrl', () => {
  it('accepts http and https only', () => {
    expect(isHttpUrl('https://example.com/a')).toBe(true)
    expect(isHttpUrl('http://example.com')).toBe(true)
    expect(isHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isHttpUrl('not a url')).toBe(false)
  })
})

describe('SantaList', () => {
  it('shows a message when there are no items', () => {
    render(<SantaList list={[]} />)
    expect(screen.getByText('No items yet!')).toBeInTheDocument()
  })

  it('renders http links as anchors and other links as text', () => {
    const list = [
      { id: '1', link: 'https://example.com', notes: 'blue' },
      { id: '2', link: 'javascript:alert(1)', notes: '' },
    ]
    render(<SantaList list={list} />)
    expect(screen.getByRole('link')).toHaveAttribute('href', 'https://example.com')
    expect(screen.getByText('javascript:alert(1)').closest('a')).toBeNull()
  })

  it('calls onDelete with the item id when editable', async () => {
    const onDelete = vi.fn()
    render(<SantaList list={[{ id: '1', link: 'https://example.com', notes: '' }]} editable onDelete={onDelete} />)
    await userEvent.click(screen.getByRole('button', { name: 'delete' }))
    expect(onDelete).toHaveBeenCalledWith('1')
  })
})
