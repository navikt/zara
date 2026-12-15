import { TZDate } from '@date-fns/tz'
import { logger } from '@navikt/next-logger'
import type { BlockAction } from '@slack/bolt/dist/types/actions/block-action'
import { getISOWeek, isToday } from 'date-fns'
import * as R from 'remeda'

import { getZeroIndexedWeekday } from '#lib/date'
import { raise } from '#lib/ts'
import { getKontorUrl, updateTodaysOfficeSummaryIfNeeded } from '#services/slack/office-to-slack'
import { toDefaultSchedule } from '#services/team-office/common/team-office-utils'
import { DefaultWeekSchedule, OfficeUser } from '#services/team-office/common/types'
import { getUserByNavIdent, getUsersWeek, setAllDays } from '#services/team-office/internal/office-service'

import { App } from './bot'
import {
    buildWeekEditorModal,
    EditableWeek,
    getEditableWeeks,
    getSelectedDays,
    mergeWithPastDays,
    OfficeWeekEditor,
    parseWeekEditorMetadata,
    scheduleToDays,
    weekEditorErrorBlockId,
} from './office-week-editor'

export const OfficeUpdatesActions = {
    KommerLaell: 'office-action-register-today',
    KommerIkke: 'office-action-register-not-coming-today',
    EndreUker: 'office-action-open-week-editor',
}

export function configureOfficeUpdatesListeners(app: App): void {
    app.action(OfficeUpdatesActions.KommerLaell, async ({ ack, body, client }) => {
        if (body.type !== 'block_actions') {
            await ack()
            return
        }

        if (isParentMessageOld(body)) {
            await handleStaleAction(client.chat, body)
            await ack()
            return
        }

        const currentNavIdent = navIdentFromAction(body)
        const user = await getUserByNavIdent(currentNavIdent)

        if (user == null) {
            await handleMissingUser(client.chat, body, currentNavIdent)
            await ack()
            return
        }

        const { thisWeek, thisDay } = getNow()
        const usersWeek = (await getUsersWeek(user.user_id, thisWeek)) ?? toDefaultSchedule(user.default_loc)
        const enabledDays: number[] = R.pipe(
            [
                thisDay,
                usersWeek.mon ? 0 : null,
                usersWeek.tue ? 1 : null,
                usersWeek.wed ? 2 : null,
                usersWeek.thu ? 3 : null,
                usersWeek.fri ? 4 : null,
            ],
            R.filter(R.isNonNull),
            R.unique(),
        )

        await setAllDays(user.id, thisWeek, enabledDays)
        await updateTodaysOfficeSummaryIfNeeded()
        await ack()
    })

    app.action(OfficeUpdatesActions.KommerIkke, async ({ ack, body, client }) => {
        if (body.type !== 'block_actions') {
            await ack()
            return
        }

        if (isParentMessageOld(body)) {
            await handleStaleAction(client.chat, body)
            await ack()
            return
        }

        const currentNavIdent = navIdentFromAction(body)
        const user = await getUserByNavIdent(currentNavIdent)

        if (user == null) {
            await handleMissingUser(client.chat, body, currentNavIdent)
            await ack()
            return
        }

        const { thisWeek, thisDay } = getNow()
        const usersWeek = (await getUsersWeek(user.user_id, thisWeek)) ?? toDefaultSchedule(user.default_loc)
        const enabledDays: number[] = R.pipe(
            [
                usersWeek.mon ? 0 : null,
                usersWeek.tue ? 1 : null,
                usersWeek.wed ? 2 : null,
                usersWeek.thu ? 3 : null,
                usersWeek.fri ? 4 : null,
            ],
            R.filter(R.isNonNull),
            R.filter((it) => it !== thisDay),
            R.unique(),
        )

        await setAllDays(user.id, thisWeek, enabledDays)
        await updateTodaysOfficeSummaryIfNeeded()
        await ack()
    })

    app.action(OfficeUpdatesActions.EndreUker, async ({ ack, body, client }) => {
        // The trigger_id used to open the modal is only valid for 3 seconds, ack right away
        await ack()
        if (body.type !== 'block_actions') return

        const currentNavIdent = navIdentFromAction(body)
        const user = await getUserByNavIdent(currentNavIdent)

        if (user == null) {
            await handleMissingUser(client.chat, body, currentNavIdent)
            return
        }

        const weeks = getEditableWeeks(new Date())
        const weeksWithSchedule = await Promise.all(
            weeks.map(async (week) => ({ ...week, schedule: await getEffectiveWeek(user, week) })),
        )

        await client.views.open({
            trigger_id: body.trigger_id,
            view: buildWeekEditorModal(weeksWithSchedule, { weeks }),
        })
    })

    app.view(OfficeWeekEditor.CallbackId, async ({ ack, body, view }) => {
        const { weeks } = parseWeekEditorMetadata(view)
        const errorBlockId = weekEditorErrorBlockId(weeks)
        const ackWithError = async (message: string): Promise<void> => {
            if (errorBlockId == null) return ack()
            return ack({ response_action: 'errors', errors: { [errorBlockId]: message } })
        }

        const currentNavIdent = navIdentFromAction(body)
        const user = await getUserByNavIdent(currentNavIdent)
        if (user == null) {
            await ackWithError(
                `Fant ingen bruker med nav ident ${currentNavIdent}. Besøk Zara innstillinger èn gang så blir det fikset!`,
            )
            return
        }

        try {
            await Promise.all(
                weeks.map(async (week) => {
                    const existing = await getEffectiveWeek(user, week)
                    const newDays = mergeWithPastDays(existing, week.firstEditableDay, getSelectedDays(view, week))

                    // Don't persist untouched weeks, so that they keep following the users defaults
                    if (R.isDeepEqual(newDays, scheduleToDays(existing))) return

                    await setAllDays(user.id, week.week, newDays, week.year)
                }),
            )
        } catch (e) {
            logger.error(new Error(`Unable to save week editor for user ${user.id}`, { cause: e }))
            await ackWithError('Noe gikk galt ved lagring, prøv igjen senere :(')
            return
        }

        await ack()
        await updateTodaysOfficeSummaryIfNeeded()
    })
}

async function getEffectiveWeek(user: OfficeUser, week: EditableWeek): Promise<DefaultWeekSchedule> {
    const existing = await getUsersWeek(user.user_id, week.week, week.year)
    if (existing == null) return toDefaultSchedule(user.default_loc)

    return { ...existing, isDefault: false }
}

/**
 * In the nav-it workspace, the 'name' in BlockAction bodies is the 'nav ident' which we can use to correlate the user
 * with the normal user database.
 *
 * This should never not be present.
 */
function navIdentFromAction(body: { user: { id: string; name?: string } }): string {
    return body.user.name ?? raise(`User with slack_id ${body.user.id} has no 'nav ident'-name.`)
}

function isParentMessageOld(body: BlockAction): boolean {
    const slackTs = body.message?.ts ?? null
    if (slackTs == null) return false

    const tzDate = new TZDate(+slackTs * 1000, 'Europe/Oslo')
    return !isToday(tzDate)
}

function getNow(): {
    // ISO week number
    thisWeek: number
    // Zero-indexed day number
    thisDay: number
} {
    const now = new Date()
    const thisWeek = getISOWeek(now)
    const thisDay = getZeroIndexedWeekday(now)

    return { thisWeek, thisDay }
}

async function handleStaleAction(chat: App['client']['chat'], body: BlockAction): Promise<void> {
    await chat.postEphemeral({
        channel: body.channel?.id ?? '',
        user: body.user.id,
        text: `Du kan ikke endre status på tidligere dager :zara:`,
    })
}

async function handleMissingUser(
    chat: App['client']['chat'],
    body: BlockAction,
    currentNavIdent: string,
): Promise<void> {
    await chat.postEphemeral({
        channel: body.channel?.id ?? '',
        user: body.user.id,
        text: `Fant ingen bruker med nav ident ${currentNavIdent}. Besøk <${getKontorUrl()}/settings|Zara innstillinger →> èn gang så blir det fikset! :zara-happy:`,
    })
}
