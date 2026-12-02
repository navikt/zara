'use client'

import { Search, Select, Switch } from '@navikt/ds-react'
import { useQueryState } from 'nuqs'
import React, { ReactElement } from 'react'

import { ROS_SORT_OPTIONS, rosSortParser, type RosSort } from '#features/team/ros/ros-sorting'

export function RosListControls({
    search,
    onSearchChange,
    viktigFunnOnly,
    onViktigFunnOnlyChange,
}: {
    search: string
    onSearchChange: (search: string) => void
    viktigFunnOnly: boolean
    onViktigFunnOnlyChange: (viktigFunnOnly: boolean) => void
}): ReactElement {
    const [sort, setSort] = useQueryState('sort', rosSortParser)

    return (
        <div className="flex flex-wrap items-end gap-4 mt-8">
            <div className="w-full max-w-sm">
                <Search
                    label="Søk i ROS-analyser"
                    variant="simple"
                    size="small"
                    value={search}
                    onChange={onSearchChange}
                />
            </div>
            <Select
                label="Sorter etter"
                size="small"
                className="w-64"
                value={sort}
                onChange={(e) => setSort(e.target.value as RosSort)}
            >
                {ROS_SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </Select>
            <Switch size="small" checked={viktigFunnOnly} onChange={(e) => onViktigFunnOnlyChange(e.target.checked)}>
                Kun med viktige funn
            </Switch>
        </div>
    )
}
