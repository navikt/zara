import { createLoader, parseAsString, parseAsStringLiteral } from 'nuqs/server'

import type { RosNode } from '#services/ros/tryggnok-mapper'

export const ROS_SORT_OPTIONS = [
    { value: 'opprettet-desc', label: 'Opprettet, nyest først' },
    { value: 'opprettet-asc', label: 'Opprettet, eldst først' },
    { value: 'sistEndret-desc', label: 'Sist endret, nyest først' },
    { value: 'sistEndret-asc', label: 'Sist endret, eldst først' },
    { value: 'tittel', label: 'Tittel (A–Å)' },
    { value: 'antallRisikoer', label: 'Flest risikoer først' },
    { value: 'hoyesteRisiko', label: 'Høyeste risiko først' },
] as const

export type RosSort = (typeof ROS_SORT_OPTIONS)[number]['value']

const DEFAULT_SORT: RosSort = 'opprettet-desc'

export const rosSortParser = parseAsStringLiteral(ROS_SORT_OPTIONS.map((option) => option.value))
    .withDefault(DEFAULT_SORT)
    .withOptions({ clearOnDefault: true, shallow: false })

export const rosSearchParser = parseAsString.withDefault('').withOptions({ clearOnDefault: true, shallow: false })

export const loadRosSearchParams = createLoader({ sort: rosSortParser, search: rosSearchParser })

function compareDates(a: string | null, b: string | null, direction: 'asc' | 'desc'): number {
    if (a == null && b == null) return 0
    if (a == null) return 1
    if (b == null) return -1
    const diff = Date.parse(a) - Date.parse(b)
    return direction === 'asc' ? diff : -diff
}

function highestRiskScore(ros: RosNode): number | null {
    let highest: number | null = null
    for (const risk of ros.risks) {
        if (risk.tags.ikkeRelevant || risk.sannsynlighet == null || risk.konsekvens == null) continue
        const score = risk.sannsynlighet.level * risk.konsekvens.level
        if (highest == null || score > highest) highest = score
    }
    return highest
}

function compareRos(a: RosNode, b: RosNode, sort: RosSort): number {
    switch (sort) {
        case 'opprettet-desc':
            return compareDates(a.opprettet, b.opprettet, 'desc')
        case 'opprettet-asc':
            return compareDates(a.opprettet, b.opprettet, 'asc')
        case 'sistEndret-desc':
            return compareDates(a.sistEndret, b.sistEndret, 'desc')
        case 'sistEndret-asc':
            return compareDates(a.sistEndret, b.sistEndret, 'asc')
        case 'tittel':
            return String(a.title).localeCompare(String(b.title), 'nb')
        case 'antallRisikoer':
            return b.risks.length - a.risks.length
        case 'hoyesteRisiko': {
            const scoreA = highestRiskScore(a)
            const scoreB = highestRiskScore(b)
            if (scoreA == null && scoreB == null) return 0
            if (scoreA == null) return 1
            if (scoreB == null) return -1
            return scoreB - scoreA
        }
    }
}

export function sortRos(list: RosNode[], sort: RosSort): RosNode[] {
    return [...list].sort((a, b) => compareRos(a, b, sort) || compareRos(a, b, DEFAULT_SORT))
}

export function filterRos(list: RosNode[], search: string): RosNode[] {
    const query = search.trim().toLowerCase()
    if (query === '') return list
    return list.filter((ros) => String(ros.title).toLowerCase().includes(query))
}
