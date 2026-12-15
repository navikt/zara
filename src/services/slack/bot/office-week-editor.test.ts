import type { types, ViewOutput } from '@slack/bolt'
import { describe, expect, test } from 'vitest'

import {
    buildWeekEditorModal,
    getEditableWeeks,
    getSelectedDays,
    mergeWithPastDays,
    OfficeWeekEditor,
} from '#services/slack/bot/office-week-editor'

describe('getEditableWeeks', () => {
    test('includes the rest of the current week and the next two weeks', () => {
        // Wednesday, week 51
        const weeks = getEditableWeeks(new Date('2026-12-16T12:00:00'))

        expect(weeks).toEqual([
            { year: 2026, week: 51, firstEditableDay: 2, offset: 0 },
            { year: 2026, week: 52, firstEditableDay: 0, offset: 1 },
            { year: 2026, week: 53, firstEditableDay: 0, offset: 2 },
        ])
    })

    test('skips the current week during the weekend', () => {
        // Saturday, week 51
        const weeks = getEditableWeeks(new Date('2026-12-19T12:00:00'))

        expect(weeks.map((it) => it.week)).toEqual([52, 53])
    })

    test('uses the correct ISO week year across new year', () => {
        // Monday, week 52 2026
        const weeks = getEditableWeeks(new Date('2026-12-21T12:00:00'))

        expect(weeks.map((it) => [it.year, it.week])).toEqual([
            [2026, 52],
            [2026, 53],
            [2027, 1],
        ])
    })
})

describe('mergeWithPastDays', () => {
    const schedule = { mon: true, tue: true, wed: true, thu: false, fri: false }

    test('keeps past days from the existing schedule', () => {
        expect(mergeWithPastDays(schedule, 2, [3, 4])).toEqual([0, 1, 3, 4])
    })

    test('ignores selected days that are in the past', () => {
        expect(mergeWithPastDays({ ...schedule, tue: false }, 2, [1, 2])).toEqual([0, 2])
    })
})

describe('modal', () => {
    test('only offers editable days and preselects the current schedule', () => {
        const week = { year: 2026, week: 51, firstEditableDay: 2, offset: 0 }
        const modal = buildWeekEditorModal(
            [{ ...week, schedule: { isDefault: false, mon: true, tue: true, wed: true, thu: false, fri: true } }],
            { weeks: [week] },
        )

        const input = modal.blocks.find((it) => it.type === 'input') as types.InputBlock | undefined
        if (input?.element.type !== 'checkboxes') throw new Error('Expected checkboxes')

        expect(input.element.options.map((it) => it.value)).toEqual(['2', '3', '4'])
        expect(input.element.initial_options?.map((it) => it.value)).toEqual(['2', '4'])
        expect(input.hint).toBeUndefined()
    })

    test('parses selected days from the submitted view', () => {
        const week = { year: 2026, week: 51, firstEditableDay: 2, offset: 0 }
        const view = {
            state: {
                values: {
                    'week-2026-51': {
                        [OfficeWeekEditor.DaysActionId]: {
                            type: 'checkboxes',
                            selected_options: [
                                { text: { type: 'plain_text', text: 'Tirsdag' }, value: '1' },
                                { text: { type: 'plain_text', text: 'Torsdag' }, value: '3' },
                            ],
                        },
                    },
                },
            },
        } as unknown as ViewOutput

        expect(getSelectedDays(view, week)).toEqual([3])
    })
})
