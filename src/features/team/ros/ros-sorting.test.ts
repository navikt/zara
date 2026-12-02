import { describe, expect, test } from 'vitest'

import { matchesRosSearch, sortRos } from '#features/team/ros/ros-sorting'
import type { RiskNode, RosNode } from '#services/ros/tryggnok-mapper'

const NO_TAGS: RiskNode['tags'] = {
    mulighet: false,
    adressebeskyttelse: false,
    konfidensialitet: false,
    egenAnsatt: false,
    integritet: false,
    personvern: false,
    viktigFunn: false,
    ikkeRelevant: false,
    tilgjengelighet: false,
}

function risk(sannsynlighet: number | null, konsekvens: number | null, ikkeRelevant = false): RiskNode {
    return {
        id: `${sannsynlighet}-${konsekvens}`,
        title: 'Risiko',
        sannsynlighet: sannsynlighet == null ? null : ({ level: sannsynlighet } as RiskNode['sannsynlighet']),
        konsekvens: konsekvens == null ? null : ({ level: konsekvens } as RiskNode['konsekvens']),
        kommentar: null,
        opprettet: null,
        sistEndret: null,
        tags: { ...NO_TAGS, ikkeRelevant },
        tiltak: [],
    }
}

function ros(assessmentId: number, overrides: Partial<RosNode> = {}): RosNode {
    return {
        assessmentId,
        title: `ROS ${assessmentId}`,
        opprettet: null,
        sistEndret: null,
        risks: [],
        ...overrides,
    }
}

function ids(list: RosNode[]): number[] {
    return list.map((it) => it.assessmentId)
}

describe('sortRos', () => {
    const list = [
        ros(1, { opprettet: '2025-01-01T00:00:00Z' }),
        ros(2, { opprettet: null }),
        ros(3, { opprettet: '2026-01-01T00:00:00Z' }),
    ]

    test('sorts by date in both directions with missing dates last', () => {
        expect(ids(sortRos(list, 'opprettet-desc'))).toEqual([3, 1, 2])
        expect(ids(sortRos(list, 'opprettet-asc'))).toEqual([1, 3, 2])
    })

    test('sorts by sistEndret independently of opprettet', () => {
        const byChanged = [
            ros(1, { opprettet: '2026-01-01T00:00:00Z', sistEndret: '2025-01-01T00:00:00Z' }),
            ros(2, { opprettet: '2025-01-01T00:00:00Z', sistEndret: '2026-01-01T00:00:00Z' }),
        ]
        expect(ids(sortRos(byChanged, 'sistEndret-desc'))).toEqual([2, 1])
        expect(ids(sortRos(byChanged, 'sistEndret-asc'))).toEqual([1, 2])
    })

    test('falls back to newest opprettet on ties', () => {
        const tied = [
            ros(1, { opprettet: '2025-01-01T00:00:00Z', risks: [risk(1, 1)] }),
            ros(2, { opprettet: '2026-01-01T00:00:00Z', risks: [risk(1, 1)] }),
        ]
        expect(ids(sortRos(tied, 'antallRisikoer'))).toEqual([2, 1])
    })

    test('sorts titles with Norwegian letters after Z in the order Æ, Ø, Å', () => {
        const titles = ['Åpen', 'Zebra', 'Ørret', 'Ærlig', 'Alfa'].map((title, i) => ros(i + 1, { title }))
        expect(sortRos(titles, 'tittel').map((it) => it.title)).toEqual(['Alfa', 'Zebra', 'Ærlig', 'Ørret', 'Åpen'])
    })

    test('sorts by number of risks, most first', () => {
        const byCount = [ros(1, { risks: [risk(1, 1)] }), ros(2, { risks: [risk(1, 1), risk(1, 1)] }), ros(3)]
        expect(ids(sortRos(byCount, 'antallRisikoer'))).toEqual([2, 1, 3])
    })

    test('sorts by highest scored risk, ignoring ikkeRelevant and unscored risks', () => {
        const byRisk = [
            ros(1, { risks: [risk(2, 2)] }),
            ros(2, { risks: [risk(5, 5, true), risk(3, 3)] }),
            ros(3, { risks: [risk(5, null), risk(null, 5)] }),
            ros(4, { risks: [risk(4, 4), risk(1, 1)] }),
            ros(5),
        ]
        expect(ids(sortRos(byRisk, 'hoyesteRisiko'))).toEqual([4, 2, 1, 3, 5])
    })

    test('orders risks by score within each analysis when sorting by highest risk', () => {
        const input = [
            ros(1, {
                risks: [
                    { ...risk(5, 5, true), id: 'ikke-relevant' },
                    { ...risk(2, 2), id: 'low' },
                    { ...risk(3, 4), id: 'tie-first' },
                    { ...risk(null, 5), id: 'unscored' },
                    { ...risk(4, 3), id: 'tie-second' },
                    { ...risk(5, 4), id: 'high' },
                ],
            }),
        ]
        const [sorted] = sortRos(input, 'hoyesteRisiko')
        expect(sorted.risks.map((it) => it.id)).toEqual([
            'high',
            'tie-first',
            'tie-second',
            'low',
            'ikke-relevant',
            'unscored',
        ])
        expect(input[0].risks.map((it) => it.id)[0]).toBe('ikke-relevant')
    })

    test('leaves risk order unchanged for other sorts', () => {
        const input = [
            ros(1, {
                risks: [
                    { ...risk(1, 1), id: 'low' },
                    { ...risk(5, 5), id: 'high' },
                ],
            }),
        ]
        expect(sortRos(input, 'opprettet-desc')[0].risks.map((it) => it.id)).toEqual(['low', 'high'])
    })
})

describe('matchesRosSearch', () => {
    test('matches case-insensitively on a trimmed substring', () => {
        expect(matchesRosSearch('Sykmelding Frontend', '  FRONT ')).toBe(true)
        expect(matchesRosSearch('Backend', 'front')).toBe(false)
    })

    test('matches everything for an empty or blank search', () => {
        expect(matchesRosSearch('Backend', '')).toBe(true)
        expect(matchesRosSearch('Backend', '   ')).toBe(true)
    })
})
