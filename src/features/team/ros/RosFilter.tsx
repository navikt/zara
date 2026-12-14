'use client'

import { BodyShort, Button, Checkbox } from '@navikt/ds-react'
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
    const [selected, setSelected] = useState<ReadonlySet<number>>(new Set())
    const entries = items.map((item) => {
        const result = searchRos(
            search,
            item.title,
            item.risks.map((risk) => risk.searchText),
        )
        return { item, result, visible: result.visible && (!viktigFunnOnly || item.hasViktigFunn) }
    })

    const anyMatch = entries.some((entry) => entry.visible)
    const visibleIds = entries.filter((entry) => entry.visible).map((entry) => entry.item.key)
    const selectedVisibleCount = visibleIds.filter((id) => selected.has(id)).length
    const allVisibleSelected = visibleIds.length > 0 && selectedVisibleCount === visibleIds.length

    function toggle(id: number, checked: boolean): void {
        const next = new Set(selected)
        if (checked) next.add(id)
        else next.delete(id)
        setSelected(next)
    }

    function toggleAllVisible(checked: boolean): void {
        const next = new Set(selected)
        for (const id of visibleIds) {
            if (checked) next.add(id)
            else next.delete(id)
        }
        setSelected(next)
    }

    const exportHref = `/team/ros/export?${[...selected].map((id) => `assessmentId=${id}`).join('&')}`

    return (
        <>
            <RosListControls
                search={search}
                onSearchChange={setSearch}
                viktigFunnOnly={viktigFunnOnly}
                onViktigFunnOnlyChange={setViktigFunnOnly}
            />
            {!anyMatch && <BodyShort className="mt-8">Ingen ROS-analyser matcher filtrene</BodyShort>}
            <div className="flex items-center justify-between gap-4 mt-8" hidden={!anyMatch}>
                <Checkbox
                    checked={allVisibleSelected}
                    indeterminate={selectedVisibleCount > 0 && !allVisibleSelected}
                    onChange={(e) => toggleAllVisible(e.target.checked)}
                >
                    Velg alle
                </Checkbox>
                {selected.size > 0 ? (
                    <Button as="a" href={exportHref} target="_blank" variant="secondary" size="small">
                        Eksporter valgte ({selected.size})
                    </Button>
                ) : (
                    <Button variant="secondary" size="small" disabled>
                        Eksporter valgte
                    </Button>
                )}
            </div>
            <div className="flex flex-col gap-4 mt-4" hidden={!anyMatch}>
                {entries.map(({ item, result, visible }) => (
                    <div key={item.key} hidden={!visible}>
                        <div className="flex items-start gap-2">
                            <Checkbox
                                hideLabel
                                checked={selected.has(item.key)}
                                onChange={(e) => toggle(item.key, e.target.checked)}
                            >
                                {`Velg ${item.title}`}
                            </Checkbox>
                            <div className="flex-1 min-w-0">
                                <RosCard
                                    title={item.title}
                                    header={item.header}
                                    risks={item.risks}
                                    search={search}
                                    result={result}
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </>
    )
}
