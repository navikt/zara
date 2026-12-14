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
    const [selecting, setSelecting] = useState(false)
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

    function toggle(ids: number[], checked: boolean): void {
        const next = new Set(selected)
        for (const id of ids) {
            if (checked) next.add(id)
            else next.delete(id)
        }
        setSelected(next)
    }

    function stopSelecting(): void {
        setSelecting(false)
        setSelected(new Set())
    }

    const selectedIds = items.map((item) => item.key).filter((id) => selected.has(id))
    const exportHref = `/team/ros/export?${selectedIds.map((id) => `assessmentId=${id}`).join('&')}`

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
                {selecting ? (
                    <>
                        <Checkbox
                            checked={allVisibleSelected}
                            indeterminate={selectedVisibleCount > 0 && !allVisibleSelected}
                            onChange={(e) => toggle(visibleIds, e.target.checked)}
                        >
                            Velg alle
                        </Checkbox>
                        <div className="flex gap-2">
                            <Button variant="tertiary" size="small" onClick={stopSelecting}>
                                Avbryt
                            </Button>
                            {selectedIds.length > 0 ? (
                                <Button as="a" href={exportHref} variant="secondary" size="small">
                                    Eksporter valgte ({selectedIds.length})
                                </Button>
                            ) : (
                                <Button variant="secondary" size="small" disabled>
                                    Eksporter valgte
                                </Button>
                            )}
                        </div>
                    </>
                ) : (
                    <Button variant="tertiary" size="small" className="ml-auto" onClick={() => setSelecting(true)}>
                        Velg for eksport
                    </Button>
                )}
            </div>
            <div className="flex flex-col gap-4 mt-4" hidden={!anyMatch}>
                {entries.map(({ item, result, visible }) => (
                    <div key={item.key} hidden={!visible}>
                        <div className="flex items-start gap-2">
                            {selecting && (
                                <Checkbox
                                    hideLabel
                                    checked={selected.has(item.key)}
                                    onChange={(e) => toggle([item.key], e.target.checked)}
                                >
                                    {`Velg ${item.title}`}
                                </Checkbox>
                            )}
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
