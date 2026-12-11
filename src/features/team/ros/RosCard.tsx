'use client'

import { BodyShort, Button } from '@navikt/ds-react'
import { ExpansionCard, ExpansionCardContent } from '@navikt/ds-react/ExpansionCard'
import React, { ReactElement, ReactNode, useState } from 'react'

import type { RosSearchResult } from '#features/team/ros/ros-sorting'

export type RosCardRisk = { key: string; searchText: string; node: ReactNode }

export function RosCard({
    assessmentId,
    title,
    header,
    risks,
    search,
    result,
}: {
    assessmentId: number
    title: string
    header: ReactNode
    risks: RosCardRisk[]
    search: string
    result: RosSearchResult
}): ReactElement {
    const [open, setOpen] = useState(result.matchedOnlyViaRisks)
    const [previousSearch, setPreviousSearch] = useState(search.trim())

    if (search.trim() !== previousSearch) {
        setPreviousSearch(search.trim())
        if (result.matchedOnlyViaRisks) setOpen(true)
    }

    return (
        <ExpansionCard size="small" aria-label={title} className="overflow-hidden" open={open} onToggle={setOpen}>
            {header}
            <ExpansionCardContent className="p-0">
                <div className="px-5 py-4">
                    <Button
                        as="a"
                        href={`/team/ros/export?assessmentId=${assessmentId}`}
                        variant="secondary"
                        size="small"
                        aria-label={`Last ned JSON for ${title} (ROS ${assessmentId})`}
                    >
                        Last ned JSON
                    </Button>
                </div>
                {risks.length === 0 ? (
                    <BodyShort className="italic px-5 py-4">Ingen risikoer</BodyShort>
                ) : (
                    <div className="flex flex-col divide-y divide-ax-border-neutral-subtle">
                        {risks.map((risk, i) => result.visibleRisks[i] && <div key={risk.key}>{risk.node}</div>)}
                    </div>
                )}
            </ExpansionCardContent>
        </ExpansionCard>
    )
}
