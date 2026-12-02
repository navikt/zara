'use client'

import { BodyShort } from '@navikt/ds-react'
import React, { createContext, ReactElement, ReactNode, useContext, useState } from 'react'

import { searchRos } from '#features/team/ros/ros-sorting'
import { RosCard, type RosCardRisk } from '#features/team/ros/RosCard'

type RosFilterState = {
    search: string
    setSearch: (search: string) => void
    viktigFunnOnly: boolean
    setViktigFunnOnly: (viktigFunnOnly: boolean) => void
}

const RosFilterContext = createContext<RosFilterState | null>(null)

export function RosFilterProvider({ children }: { children: ReactNode }): ReactElement {
    const [search, setSearch] = useState('')
    const [viktigFunnOnly, setViktigFunnOnly] = useState(false)
    return (
        <RosFilterContext value={{ search, setSearch, viktigFunnOnly, setViktigFunnOnly }}>{children}</RosFilterContext>
    )
}

export function useRosFilter(): RosFilterState {
    const state = useContext(RosFilterContext)
    if (state == null) throw new Error('useRosFilter must be used within a RosFilterProvider')
    return state
}

export function RosFilterResults({
    items,
}: {
    items: {
        key: number
        title: string
        hasViktigFunn: boolean
        titleId: string
        header: ReactNode
        risks: RosCardRisk[]
    }[]
}): ReactElement {
    const { search, viktigFunnOnly } = useRosFilter()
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
            {!anyMatch && <BodyShort className="mt-8">Ingen ROS-analyser matcher filtrene</BodyShort>}
            <div className="flex flex-col gap-4 mt-8" hidden={!anyMatch}>
                {entries.map(({ item, result, visible }) => (
                    <div key={item.key} hidden={!visible}>
                        <RosCard
                            titleId={item.titleId}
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
