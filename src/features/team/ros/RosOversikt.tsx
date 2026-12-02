import {
    CheckmarkCircleIcon,
    ClockDashedIcon,
    PushPinIcon,
    QuestionmarkCircleIcon,
    XMarkOctagonIcon,
} from '@navikt/aksel-icons'
import { BodyShort, Detail, Heading, Tag, type TagProps } from '@navikt/ds-react'
import {
    ExpansionCard,
    ExpansionCardContent,
    ExpansionCardHeader,
    ExpansionCardTitle,
} from '@navikt/ds-react/ExpansionCard'
import { format } from 'date-fns'
import { nb } from 'date-fns/locale'
import React, { ReactElement } from 'react'

import { sortRos, type RosSort } from '#features/team/ros/ros-sorting'
import { RosFilterResults } from '#features/team/ros/RosFilter'
import { validateUserSession } from '#services/auth/auth'
import type { RiskNode, RiskTags, RosNode, TiltakStatus } from '#services/ros/tryggnok-mapper'
import { getTryggnokRosResult } from '#services/ros/tryggnok-service'

function formatDate(value: string | null): string | null {
    if (value == null) return null
    return format(new Date(value), 'd. MMMM yyyy', { locale: nb })
}

// Human-readable labels for the risk tags. `viktigFunn` is surfaced separately
// as a highlighted pin, so it is intentionally omitted here.
const RISK_TAG_LABELS: Partial<Record<keyof RiskTags, string>> = {
    konfidensialitet: 'Konfidensialitet',
    integritet: 'Integritet',
    tilgjengelighet: 'Tilgjengelighet',
    personvern: 'Personvern',
    adressebeskyttelse: 'Adressebeskyttelse',
    egenAnsatt: 'Egen ansatt',
    mulighet: 'Mulighet',
    ikkeRelevant: 'Ikke relevant',
}

const TILTAK_STATUS_CONFIG: Record<TiltakStatus, { variant: TagProps['variant']; Icon: typeof CheckmarkCircleIcon }> = {
    'Mulig tiltak': { variant: 'neutral', Icon: QuestionmarkCircleIcon },
    'Skal gjennomføres': { variant: 'neutral', Icon: ClockDashedIcon },
    Implementert: { variant: 'success', Icon: CheckmarkCircleIcon },
    'Besluttet å ikke gjennomføre': { variant: 'error', Icon: XMarkOctagonIcon },
}

function TiltakStatusTag({ status }: { status: TiltakStatus }): ReactElement {
    const { variant, Icon } = TILTAK_STATUS_CONFIG[status]
    return (
        <Tag size="xsmall" variant={variant} icon={<Icon aria-hidden />} className="mt-1">
            {status}
        </Tag>
    )
}

export async function RosOversikt({ sort }: { sort: RosSort }): Promise<ReactElement> {
    await validateUserSession('TEAM_MEMBER')

    const result = await getTryggnokRosResult()

    if (result == null || result.length === 0) {
        return <BodyShort>Ingen ROS-data er importert enda. Kjør en ROS-import for å hente data.</BodyShort>
    }

    const sorted = sortRos(result, sort)

    return (
        <RosFilterResults
            items={sorted.map((ros) => ({
                key: ros.assessmentId,
                title: String(ros.title),
                hasViktigFunn: ros.risks.some((risk) => risk.tags.viktigFunn),
                card: <RosAssessment ros={ros} />,
            }))}
        />
    )
}

function RosAssessment({ ros }: { ros: RosNode }): ReactElement {
    const titleId = `ros-${ros.assessmentId}-title`

    return (
        <ExpansionCard size="small" aria-labelledby={titleId} className="overflow-hidden">
            <ExpansionCardHeader>
                <Detail uppercase>ROS-analyse #{ros.assessmentId}</Detail>
                <ExpansionCardTitle as="h2" size="medium" id={titleId} className="mt-0">
                    {String(ros.title)}
                </ExpansionCardTitle>
                <Detail className="text-ax-text-neutral-subtle mt-1">
                    {ros.risks.length === 1 ? '1 risiko' : `${ros.risks.length} risikoer`}
                    {ros.opprettet && <> · Opprettet {formatDate(ros.opprettet)}</>}
                    {ros.sistEndret && <> · Sist endret {formatDate(ros.sistEndret)}</>}
                </Detail>
            </ExpansionCardHeader>
            <ExpansionCardContent className="p-0">
                {ros.risks.length === 0 ? (
                    <BodyShort className="italic px-5 py-4">Ingen risikoer</BodyShort>
                ) : (
                    <div className="flex flex-col divide-y divide-ax-border-neutral-subtle">
                        {ros.risks.map((risk) => (
                            <Risk key={risk.id} risk={risk} />
                        ))}
                    </div>
                )}
            </ExpansionCardContent>
        </ExpansionCard>
    )
}

function Risk({ risk }: { risk: RiskNode }): ReactElement {
    // Colour follows likelihood (Sannsynlighet): low/moderate (1–2) is green, higher (3–4+) is yellow.
    const likelihood = risk.sannsynlighet?.level ?? null
    const likelihoodColor =
        likelihood == null
            ? 'bg-ax-border-neutral-subtle'
            : likelihood <= 2
              ? 'bg-ax-bg-success-strong'
              : 'bg-ax-bg-warning-strong'
    const viktigFunn = risk.tags.viktigFunn
    const activeTags = (Object.keys(RISK_TAG_LABELS) as (keyof RiskTags)[]).filter((key) => risk.tags[key])

    return (
        <div className={viktigFunn ? 'flex bg-ax-bg-info-softA' : 'flex'}>
            {/* Likelihood indicator strip, matching the coloured column in TryggNok. */}
            <div className={`w-1.5 shrink-0 ${likelihoodColor}`} aria-hidden />
            <div className="grid flex-1 grid-cols-1 md:grid-cols-[2fr_1fr]">
                <div className="p-5 md:border-r border-ax-border-neutral-subtle">
                    <div className="flex items-start justify-between gap-3">
                        <Heading level="3" size="small" spacing>
                            {String(risk.title)}
                        </Heading>
                        {viktigFunn && (
                            <Tag
                                size="small"
                                variant="info-moderate"
                                icon={<PushPinIcon aria-hidden />}
                                className="shrink-0"
                            >
                                Viktig funn
                            </Tag>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2 mb-3">
                        {risk.sannsynlighet && (
                            <Tag size="small" variant="info">
                                Sannsynlighet: {risk.sannsynlighet.level} – {risk.sannsynlighet.label}
                            </Tag>
                        )}
                        {risk.konsekvens && (
                            <Tag size="small" variant="warning">
                                Konsekvens: {risk.konsekvens.level} – {risk.konsekvens.label}
                            </Tag>
                        )}
                    </div>
                    {activeTags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-3">
                            {activeTags.map((key) => (
                                <Tag key={key} size="small" variant="neutral-moderate">
                                    {RISK_TAG_LABELS[key]}
                                </Tag>
                            ))}
                        </div>
                    )}
                    {risk.kommentar && (
                        <BodyShort size="small" className="whitespace-pre-line text-ax-text-neutral-subtle">
                            {risk.kommentar}
                        </BodyShort>
                    )}
                    {(risk.opprettet || risk.sistEndret) && (
                        <Detail className="text-ax-text-neutral-subtle mt-3">
                            {risk.opprettet && <>Opprettet {formatDate(risk.opprettet)}</>}
                            {risk.opprettet && risk.sistEndret && ' · '}
                            {risk.sistEndret && <>Sist endret {formatDate(risk.sistEndret)}</>}
                        </Detail>
                    )}
                </div>
                <div className="p-5 bg-ax-bg-sunken">
                    <Detail uppercase spacing>
                        Foreslåtte tiltak
                    </Detail>
                    {risk.tiltak.length > 0 ? (
                        <ul className="flex flex-col gap-2">
                            {risk.tiltak.map((tiltak, i) => (
                                <li
                                    key={i}
                                    className="rounded border border-ax-border-neutral-subtle bg-ax-bg-default p-2"
                                >
                                    <BodyShort size="small">{String(tiltak.title)}</BodyShort>
                                    {tiltak.status && <TiltakStatusTag status={tiltak.status} />}
                                    {tiltak.sistEndret && (
                                        <Detail className="text-ax-text-neutral-subtle mt-1">
                                            Sist endret {formatDate(tiltak.sistEndret)}
                                        </Detail>
                                    )}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <BodyShort size="small" className="italic text-ax-text-neutral-subtle">
                            Ingen tiltak
                        </BodyShort>
                    )}
                </div>
            </div>
        </div>
    )
}
