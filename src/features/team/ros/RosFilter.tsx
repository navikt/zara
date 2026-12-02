'use client'

import { BodyShort } from '@navikt/ds-react'
import React, { createContext, ReactElement, ReactNode, useContext, useState } from 'react'

import { matchesRosSearch } from '#features/team/ros/ros-sorting'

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
    items: { key: number; title: string; hasViktigFunn: boolean; card: ReactNode }[]
}): ReactElement {
    const { search, viktigFunnOnly } = useRosFilter()
    const matches = (item: { title: string; hasViktigFunn: boolean }): boolean =>
        matchesRosSearch(item.title, search) && (!viktigFunnOnly || item.hasViktigFunn)

    const anyMatch = items.some(matches)

    return (
        <>
            {!anyMatch && <BodyShort className="mt-8">Ingen ROS-analyser matcher filtrene</BodyShort>}
            <div className="flex flex-col gap-4 mt-8" hidden={!anyMatch}>
                {items.map((item) => (
                    <div key={item.key} hidden={!matches(item)}>
                        {item.card}
                    </div>
                ))}
            </div>
        </>
    )
}
