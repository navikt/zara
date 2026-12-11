'use client'

import { BodyShort } from '@navikt/ds-react'
import React, { ReactElement, ReactNode, useState } from 'react'

import { searchRos } from '#features/team/ros/ros-sorting'
import { RosCard, type RosCardRisk } from '#features/team/ros/RosCard'
import { RosListControls } from '#features/team/ros/RosListControls'

export function RosFilterResults({
    items,
}: {
    items: {
        key: number
        title: string
        hasViktigFunn: boolean
        header: ReactNode
        risks: RosCardRisk[]
    }[]
}): ReactElement {
    const [search, setSearch] = useState('')
    const [viktigFunnOnly, setViktigFunnOnly] = useState(false)
    const entries = items.map((item) => {
        const result = searchRos(
            search,
            item.title,
            item.risks.map((risk) => risk.searchText),
        )
        return { item, result, visible: result.visible && (!viktigFunnOnly || item.hasViktigFunn) }
    })

    const anyMatch = entries.some((entry) => entry.visible)

    return (
        <>
            <RosListControls
                search={search}
                onSearchChange={setSearch}
                viktigFunnOnly={viktigFunnOnly}
                onViktigFunnOnlyChange={setViktigFunnOnly}
            />
            {!anyMatch && <BodyShort className="mt-8">Ingen ROS-analyser matcher filtrene</BodyShort>}
            <div className="flex flex-col gap-4 mt-8" hidden={!anyMatch}>
                {entries.map(({ item, result, visible }) => (
                    <div key={item.key} hidden={!visible}>
                        <RosCard
                            assessmentId={item.key}
                            title={item.title}
                            header={item.header}
                            risks={item.risks}
                            search={search}
                            result={result}
                        />
                    </div>
                ))}
            </div>
        </>
    )
}
