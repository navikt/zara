'use client'

import { BodyShort } from '@navikt/ds-react'
import React, { createContext, ReactElement, ReactNode, useContext, useState } from 'react'

import { matchesRosSearch } from '#features/team/ros/ros-sorting'

type RosSearchState = [string, (search: string) => void]

const RosSearchContext = createContext<RosSearchState | null>(null)

export function RosSearchProvider({ children }: { children: ReactNode }): ReactElement {
    const state = useState('')
    return <RosSearchContext value={state}>{children}</RosSearchContext>
}

export function useRosSearch(): RosSearchState {
    const state = useContext(RosSearchContext)
    if (state == null) throw new Error('useRosSearch must be used within a RosSearchProvider')
    return state
}

export function RosSearchResults({
    items,
}: {
    items: { key: number; title: string; card: ReactNode }[]
}): ReactElement {
    const [search] = useRosSearch()
    const matches = (item: { title: string }): boolean => matchesRosSearch(item.title, search)

    if (!items.some(matches)) {
        return <BodyShort className="mt-8">Ingen ROS-analyser matcher søket</BodyShort>
    }

    return (
        <div className="flex flex-col gap-4 mt-8">
            {items.map((item) => (
                <div key={item.key} hidden={!matches(item)}>
                    {item.card}
                </div>
            ))}
        </div>
    )
}
