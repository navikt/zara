import { beforeEach, expect, test, vi } from 'vitest'

import { validateUserSession } from '#services/auth/auth'
import type { RosNode } from '#services/ros/tryggnok-mapper'
import { getTryggnokRosResult } from '#services/ros/tryggnok-service'

import { GET } from './route'

vi.mock('#services/auth/auth', () => ({ validateUserSession: vi.fn<typeof validateUserSession>() }))
vi.mock('#services/ros/tryggnok-service', () => ({ getTryggnokRosResult: vi.fn<typeof getTryggnokRosResult>() }))

const exportUrl = 'https://zara.example/team/ros/export'
const downloadUrl = `${exportUrl}?assessmentId=1`
const otherAssessment: RosNode = {
    assessmentId: 3,
    title: 'En annen risikovurdering',
    opprettet: null,
    sistEndret: null,
    risks: [],
}

beforeEach(() => {
    vi.resetAllMocks()
})

test('downloads only the selected ROS assessment as a readable JSON array, with all nested risks and measures', async () => {
    const assessment: RosNode = {
        assessmentId: 1,
        title: 'Tilgangsstyring',
        opprettet: null,
        sistEndret: null,
        risks: [
            {
                id: '2',
                title: 'Feil tilgang',
                sannsynlighet: { level: 2, label: 'Lite sannsynlig' },
                konsekvens: null,
                kommentar: 'Fjern tilganger ved rollebytte.',
                opprettet: null,
                sistEndret: null,
                tags: {
                    mulighet: false,
                    adressebeskyttelse: false,
                    konfidensialitet: true,
                    egenAnsatt: false,
                    integritet: false,
                    personvern: false,
                    viktigFunn: true,
                    ikkeRelevant: false,
                    tilgjengelighet: false,
                },
                tiltak: [{ title: 'Gjennomgå tilganger', status: 'Implementert', sistEndret: null }],
            },
        ],
    }
    vi.mocked(getTryggnokRosResult).mockResolvedValue([otherAssessment, assessment])

    const response = await GET(new Request(downloadUrl))

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/json; charset=utf-8')
    expect(response.headers.get('Content-Disposition')).toBe('attachment; filename="risikovurderinger.json"')
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    const body = await response.text()
    expect(body).toContain('\n    "assessmentId": 1')
    expect(JSON.parse(body)).toEqual([assessment])
})

test('exports every selected assessment in one array and leaves the others out', async () => {
    const fourth: RosNode = { ...otherAssessment, assessmentId: 4 }
    const fifth: RosNode = { ...otherAssessment, assessmentId: 5 }
    vi.mocked(getTryggnokRosResult).mockResolvedValue([otherAssessment, fourth, fifth])

    const response = await GET(new Request(`${exportUrl}?assessmentId=4&assessmentId=3&assessmentId=4`))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([otherAssessment, fourth])
})

test('does not dump the whole snapshot when no assessment is selected', async () => {
    vi.mocked(getTryggnokRosResult).mockResolvedValue([otherAssessment])

    const response = await GET(new Request(exportUrl))

    expect(response.status).toBe(400)
    expect(response.headers.has('Content-Disposition')).toBe(false)
    expect(await response.json()).toEqual({ error: 'Velg minst én risikovurdering.' })
})

test.each(['', '999', 'invalid'])('does not export data for an unrecognized assessment ID (%s)', async (id) => {
    vi.mocked(getTryggnokRosResult).mockResolvedValue([otherAssessment])

    const response = await GET(new Request(`${exportUrl}?assessmentId=${id}`))

    expect(response.status).toBe(404)
    expect(response.headers.has('Content-Disposition')).toBe(false)
    expect(await response.json()).toEqual({ error: 'Fant ikke risikovurderingen.' })
})

test('does not export anything when one of the selected assessment IDs is unknown', async () => {
    vi.mocked(getTryggnokRosResult).mockResolvedValue([otherAssessment])

    const response = await GET(new Request(`${exportUrl}?assessmentId=3&assessmentId=999`))

    expect(response.status).toBe(404)
    expect(response.headers.has('Content-Disposition')).toBe(false)
})

test('does not read the snapshot when access is denied', async () => {
    const denied = new Error('Unauthorized')
    vi.mocked(validateUserSession).mockRejectedValue(denied)

    await expect(GET(new Request(downloadUrl))).rejects.toBe(denied)
    expect(validateUserSession).toHaveBeenCalledWith('TEAM_MEMBER')
    expect(getTryggnokRosResult).not.toHaveBeenCalled()
})

test('returns a 404 instead of downloading a file when nothing has been imported', async () => {
    vi.mocked(getTryggnokRosResult).mockResolvedValue(null)

    const response = await GET(new Request(downloadUrl))

    expect(response.status).toBe(404)
    expect(response.headers.has('Content-Disposition')).toBe(false)
})
