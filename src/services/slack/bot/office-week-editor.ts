import type { types, ViewOutput } from '@slack/bolt'
import { addDays, addWeeks, format, getISOWeek, getISOWeekYear, startOfISOWeek } from 'date-fns'
import { nb } from 'date-fns/locale/nb'
import * as R from 'remeda'

import { getZeroIndexedWeekday } from '#lib/date'
import { DefaultWeekSchedule } from '#services/team-office/common/types'

export const OfficeWeekEditor = {
    CallbackId: 'office-view-edit-weeks',
    DaysActionId: 'office-week-editor-days',
}

/**
 * Current week (only if there are weekdays left) + this many weeks ahead
 */
const WEEKS_AHEAD = 2

const DAYS = [
    { label: 'Mandag', key: 'mon' },
    { label: 'Tirsdag', key: 'tue' },
    { label: 'Onsdag', key: 'wed' },
    { label: 'Torsdag', key: 'thu' },
    { label: 'Fredag', key: 'fri' },
] as const

export type EditableWeek = {
    year: number
    week: number
    /**
     * Zero-indexed weekday, days before this are in the past and can't be edited
     */
    firstEditableDay: number
    /**
     * 0 = this week, 1 = next week, etc.
     */
    offset: number
}

export type EditableWeekWithSchedule = EditableWeek & { schedule: DefaultWeekSchedule }

export type WeekEditorMetadata = {
    weeks: EditableWeek[]
}

export function getEditableWeeks(now: Date): EditableWeek[] {
    const today = getZeroIndexedWeekday(now)

    return R.pipe(
        R.range(0, WEEKS_AHEAD + 1),
        R.map((offset): EditableWeek => {
            const date = addWeeks(now, offset)
            return {
                year: getISOWeekYear(date),
                week: getISOWeek(date),
                firstEditableDay: offset === 0 ? today : 0,
                offset,
            }
        }),
        // Current week is fully in the past during weekends
        R.filter((it) => it.firstEditableDay < DAYS.length),
    )
}

export function buildWeekEditorModal(weeks: EditableWeekWithSchedule[], metadata: WeekEditorMetadata): types.ModalView {
    return {
        type: 'modal',
        callback_id: OfficeWeekEditor.CallbackId,
        private_metadata: JSON.stringify(metadata),
        title: { type: 'plain_text', text: 'Mine kontordager', emoji: true },
        submit: { type: 'plain_text', text: 'Lagre', emoji: true },
        close: { type: 'plain_text', text: 'Avbryt', emoji: true },
        blocks: [
            {
                type: 'section',
                text: {
                    type: 'mrkdwn',
                    text: ':zara-happy: Hvilke dager skal du være på FA1?',
                },
            },
            ...weeks.map((week): types.InputBlock => {
                const options = DAYS.map((day, index) => ({ ...day, index }))
                    .filter((day) => day.index >= week.firstEditableDay)
                    .map((day): types.Option => ({
                        text: { type: 'plain_text', text: day.label, emoji: true },
                        description: {
                            type: 'plain_text',
                            text: format(addDays(weekMonday(week), day.index), 'd. MMMM', { locale: nb }),
                        },
                        value: `${day.index}`,
                    }))
                const initialOptions = options.filter((option) => {
                    const day = DAYS[Number(option.value)]
                    return week.schedule[day.key]
                })

                return {
                    type: 'input',
                    block_id: toBlockId(week),
                    optional: true,
                    label: { type: 'plain_text', text: weekLabel(week), emoji: true },
                    hint: week.schedule.isDefault
                        ? {
                              type: 'plain_text',
                              text: 'Dette er standarddagene dine. Du har ikke gjort noen endringer.',
                          }
                        : undefined,
                    element: {
                        type: 'checkboxes',
                        action_id: OfficeWeekEditor.DaysActionId,
                        options,
                        // Slack rejects an empty initial_options array
                        initial_options: initialOptions.length > 0 ? initialOptions : undefined,
                    },
                }
            }),
            {
                type: 'context',
                elements: [{ type: 'mrkdwn', text: 'Dager som allerede har vært kan ikke endres.' }],
            },
        ],
    }
}

export function parseWeekEditorMetadata(view: ViewOutput): WeekEditorMetadata {
    return JSON.parse(view.private_metadata) as WeekEditorMetadata
}

/**
 * Returns the zero-indexed weekdays the user selected for the given week in the modal
 */
export function getSelectedDays(view: ViewOutput, week: EditableWeek): number[] {
    const selected = view.state.values[toBlockId(week)]?.[OfficeWeekEditor.DaysActionId]?.selected_options ?? []

    return selected.map((it) => Number(it.value)).filter((it) => it >= week.firstEditableDay && it < DAYS.length)
}

/**
 * Combines the days that can no longer be edited (in the past) from the existing schedule with the newly
 * selected (editable) days.
 */
export function mergeWithPastDays(
    existing: Omit<DefaultWeekSchedule, 'isDefault'>,
    firstEditableDay: number,
    selectedDays: number[],
): number[] {
    const pastDays = scheduleToDays(existing).filter((it) => it < firstEditableDay)
    const futureDays = selectedDays.filter((it) => it >= firstEditableDay)

    return R.unique([...pastDays, ...futureDays]).sort((a, b) => a - b)
}

export function scheduleToDays(schedule: Omit<DefaultWeekSchedule, 'isDefault'>): number[] {
    return DAYS.map((day, index) => (schedule[day.key] ? index : null)).filter(R.isNonNull)
}

export function weekEditorErrorBlockId(weeks: EditableWeek[]): string | null {
    const first = weeks.at(0)
    return first ? toBlockId(first) : null
}

function toBlockId(week: Pick<EditableWeek, 'year' | 'week'>): string {
    return `week-${week.year}-${week.week}`
}

function weekMonday(week: Pick<EditableWeek, 'year' | 'week'>): Date {
    // The 4th of January is always in ISO week 1
    return addWeeks(startOfISOWeek(new Date(week.year, 0, 4)), week.week - 1)
}

function weekLabel(week: EditableWeek): string {
    const suffix = week.offset === 0 ? ' (denne uka)' : week.offset === 1 ? ' (neste uke)' : ''
    return `Uke ${week.week}${suffix}`
}
