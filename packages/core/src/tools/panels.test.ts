import type { Operation } from '../pipeline/operations'
import { describe, expect, it } from 'vitest'
import { changeDraft, checkSetting, confirmDraft, draftTones, isPanelId, openDraft, settingEdit, shownSetting } from './panels'

const BRIGHT: Operation = { type: 'adjust', brightness: 0.4, contrast: 0.1 }

describe('tool panels', () => {
  /** Black and white, as Clean up leaves it. */
  const mono = () => settingEdit('finish', { mode: 'mono' }, [], {})!

  it('knows which tools have a panel', () => {
    expect(isPanelId('watermark')).toBe(true)
    expect(isPanelId('crop')).toBe(false)
  })

  it('opens with the setting in effect, or with the one the tool proposes', () => {
    expect(openDraft('adjust', [BRIGHT], {})).toEqual({
      tool: 'adjust',
      setting: { brightness: 0.4, contrast: 0.1 },
    })
    expect(openDraft('watermark', [], { watermark: 'Copy' })).toEqual({
      tool: 'watermark',
      setting: { text: 'Copy' },
    })
  })

  it('neither opens nor edits a tool that is not available', () => {
    expect(openDraft('adjust', [
      mono(),
    ], {})).toBeNull()
    expect(settingEdit('adjust', { brightness: 0.4 }, [
      mono(),
    ], {})).toBeNull()
  })

  it('shows the setting of the open tool, and the one in effect for the others', () => {
    const draft = openDraft('watermark', [BRIGHT], { watermark: 'Copy' })
    expect(shownSetting('watermark', draft, [BRIGHT])).toEqual({ text: 'Copy' })
    expect(shownSetting('watermark', null, [BRIGHT])).toEqual({ text: '' })
    expect(shownSetting('adjust', draft, [BRIGHT])).toEqual({ brightness: 0.4, contrast: 0.1 })
  })

  it('returns a copy, so nobody changes the draft from outside', () => {
    const draft = openDraft('adjust', [BRIGHT], {})
    shownSetting('adjust', draft, []).brightness = 1
    expect(draft?.setting).toEqual({ brightness: 0.4, contrast: 0.1 })
  })

  it('changes only the fields with a value, and only in the open tool', () => {
    const draft = openDraft('adjust', [BRIGHT], {})
    expect(changeDraft('adjust', { brightness: undefined, contrast: 0 }, draft)?.setting).toEqual({ brightness: 0.4, contrast: 0 })
    expect(changeDraft('finish', { mode: 'gray' }, draft)).toBeNull()
    expect(changeDraft('adjust', { contrast: 0 }, null)).toBeNull()
  })

  it('checks each value, and leaves a watermark in one line', () => {
    expect(() => checkSetting('adjust', { contrast: 2 })).toThrow(RangeError)
    expect(() => checkSetting('finish', { sensitivity: -1 })).toThrow(RangeError)
    expect(checkSetting('watermark', { text: 'Only\nfor the bank' })).toEqual({ text: 'Only for the bank' })
    expect(checkSetting('watermark', {})).toEqual({})
  })

  it('turns a change into an edit, or into nothing if it changes nothing', () => {
    expect(settingEdit('adjust', { contrast: 0.5 }, [BRIGHT], {})).toMatchObject({ brightness: 0.4, contrast: 0.5 })
    expect(settingEdit('adjust', { contrast: 0.1 }, [BRIGHT], {})).toBeNull()
    expect(confirmDraft(openDraft('adjust', [BRIGHT], {})!, [BRIGHT], {})).toBeNull()
  })

  it('gives the tones of an open tool even when they change nothing, and none for a watermark', () => {
    expect(draftTones(openDraft('adjust', [], {})!, [], {})).toEqual({ type: 'adjust', brightness: 0, contrast: 0 })
    expect(draftTones(openDraft('watermark', [], {})!, [], {})).toBeNull()
  })
})
