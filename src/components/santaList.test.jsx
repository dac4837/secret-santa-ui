import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import SantaList from './santaList'
import { isValidHttpUrl } from '../utils'

describe('isValidHttpUrl', () => {
  it('accepts http and https only', () => {
    expect(isValidHttpUrl('https://example.com/a')).toBe(true)
    expect(isValidHttpUrl('http://example.com')).toBe(true)
    expect(isValidHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isValidHttpUrl('not a url')).toBe(false)
    expect(isValidHttpUrl('Note: foo')).toBe(false)
    expect(isValidHttpUrl('example.com')).toBe(false)
  })
})

describe('SantaList', () => {
  it('shows a message when there are no items', () => {
    render(<SantaList list={[]} />)
    expect(screen.getByText('No items yet!')).toBeInTheDocument()
  })

  it('renders http links as anchors and names or other values as text', () => {
    const list = [
      { id: '1', link: 'https://example.com/x', notes: 'blue' },
      { id: '2', link: 'Blue socks', notes: '' },
      { id: '3', link: 'javascript:alert(1)', notes: '' },
    ]
    render(<SantaList list={list} />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', 'https://example.com/x')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByText('Blue socks').closest('a')).toBeNull()
    expect(screen.getByText('javascript:alert(1)').closest('a')).toBeNull()
  })

  it('truncates long urls for display but not names, keeping the full href', () => {
    const url = 'https://example.com/' + 'a'.repeat(200)
    const name = 'Blue socks '.repeat(20).trim()
    render(<SantaList list={[{ id: '1', link: url, notes: '' }, { id: '2', link: name, notes: '' }]} />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', url)
    expect(link).toHaveAttribute('title', url)
    expect(link.textContent).toBe(url.substring(0, 100) + '...')
    expect(screen.getByText(name)).toBeInTheDocument()
  })

  it('calls onDelete with the item id when editable', async () => {
    const onDelete = vi.fn()
    render(<SantaList list={[{ id: '1', link: 'https://example.com', notes: '' }]} editable onDelete={onDelete} />)
    await userEvent.click(screen.getByRole('button', { name: 'delete' }))
    expect(onDelete).toHaveBeenCalledWith('1')
  })
})
