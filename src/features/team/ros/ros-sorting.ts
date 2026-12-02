import { parseAsStringLiteral } from 'nuqs/server'

import type { RiskNode, RosNode } from '#services/ros/tryggnok-mapper'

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

function compareDates(a: string | null, b: string | null, direction: 'asc' | 'desc'): number {
    if (a == null && b == null) return 0
    if (a == null) return 1
    if (b == null) return -1
    const diff = Date.parse(a) - Date.parse(b)
    return direction === 'asc' ? diff : -diff
}

function riskScore(risk: RiskNode): number {
    if (risk.tags.ikkeRelevant || risk.sannsynlighet == null || risk.konsekvens == null) return 0
    return risk.sannsynlighet.level * risk.konsekvens.level
}

function highestRiskScore(ros: RosNode): number {
    return Math.max(0, ...ros.risks.map(riskScore))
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
        case 'hoyesteRisiko':
            return highestRiskScore(b) - highestRiskScore(a)
    }
}

export function sortRos(list: RosNode[], sort: RosSort): RosNode[] {
    const sorted = [...list].sort((a, b) => compareRos(a, b, sort) || compareRos(a, b, DEFAULT_SORT))
    if (sort !== 'hoyesteRisiko') return sorted
    return sorted.map((ros) => ({ ...ros, risks: [...ros.risks].sort((a, b) => riskScore(b) - riskScore(a)) }))
}

export function matchesRosSearch(title: string, search: string): boolean {
    return title.toLowerCase().includes(search.trim().toLowerCase())
}
