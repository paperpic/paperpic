import type { PanelState } from './types'
import { describe, expect, it, vi } from 'vitest'
import { TOOLS } from '../../tools'
import { isPanelId } from '../../tools/panels'
import { createPanels } from './index'

const STATE: PanelState = {
  adjustments: { brightness: 0, contrast: 0 },
  busy: false,
  finish: { mode: 'original', sensitivity: 0.5 },
  paper: { size: 'auto' },
  redaction: { color: 'black' },
  watermark: { text: '' },
}

describe('panels of the edit bar', () => {
  const create = () => createPanels({
    setAdjustment: vi.fn(),
    setFinish: vi.fn(),
    setPaper: vi.fn(),
    setRedaction: vi.fn(),
    setWatermark: vi.fn(),
  })

  it('gives controls and a status to every tool with a setting of its own', () => {
    const panels = create()
    for (const { id } of TOOLS.filter(tool => isPanelId(tool.id))) {
      expect(panels[id]?.controls?.length, id).toBeGreaterThan(0)
      expect(panels[id]?.status, id).toBeDefined()
    }
  })

  it('shows and hides everything a panel puts in the bar', () => {
    for (const panel of Object.values(create())) {
      const elements = [panel.choice ?? [], panel.controls ?? []].flat()
      panel.show(false)
      expect(elements.every(element => element.hidden)).toBe(true)
      panel.show(true)
      expect(elements.some(element => !element.hidden)).toBe(true)
    }
  })

  it('has nothing in use at the start', () => {
    for (const panel of Object.values(create())) {
      expect(panel.status?.(STATE) ?? { inUse: false, unavailable: null }).toEqual({ inUse: false, unavailable: null })
    }
  })

  it('marks each setting in effect as in use', () => {
    const { adjust, finish, watermark } = create()
    expect(adjust?.status?.({
      ...STATE,
      adjustments: { brightness: 0, contrast: 0.2 },
    }).inUse).toBe(true)
    expect(finish?.status?.({
      ...STATE,
      finish: { mode: 'gray', sensitivity: 0.5 },
    }).inUse).toBe(true)
    expect(watermark?.status?.({
      ...STATE,
      watermark: { text: 'Copy' },
    }).inUse).toBe(true)
    expect(watermark?.status?.({
      ...STATE,
      watermark: { text: '  ' },
    }).inUse).toBe(false)
  })

  it('makes Adjust unavailable in black and white, and says why', () => {
    const { adjust } = create()
    expect(adjust?.status?.({
      ...STATE,
      adjustments: { brightness: 0.5, contrast: 0 },
      finish: { mode: 'mono', sensitivity: 0.5 },
    })).toEqual({ inUse: false, unavailable: adjust?.descriptions?.[0] })
  })
})
