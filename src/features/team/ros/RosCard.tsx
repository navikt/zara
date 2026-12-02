'use client'

import { BodyShort } from '@navikt/ds-react'
import { ExpansionCard, ExpansionCardContent } from '@navikt/ds-react/ExpansionCard'
import React, { ReactElement, ReactNode, useState } from 'react'

import type { RosSearchResult } from '#features/team/ros/ros-sorting'

export type RosCardRisk = { key: string; searchText: string; node: ReactNode }

export function RosCard({
    titleId,
    header,
    risks,
    search,
    result,
}: {
    titleId: string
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
        <ExpansionCard
            size="small"
            aria-labelledby={titleId}
            className="overflow-hidden"
            open={open}
            onToggle={setOpen}
        >
            {header}
            <ExpansionCardContent className="p-0">
                {risks.length === 0 ? (
                    <BodyShort className="italic px-5 py-4">Ingen risikoer</BodyShort>
                ) : (
                    <div className="flex flex-col *:border-ax-border-neutral-subtle [&>:not([hidden])~:not([hidden])]:border-t">
                        {risks.map((risk, i) => (
                            <div key={risk.key} hidden={!result.visibleRisks[i]}>
                                {risk.node}
                            </div>
                        ))}
                    </div>
                )}
            </ExpansionCardContent>
        </ExpansionCard>
    )
}
