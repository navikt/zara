'use client'

import { Search, Select } from '@navikt/ds-react'
import { debounce, useQueryState } from 'nuqs'
import React, { ReactElement } from 'react'

import { ROS_SORT_OPTIONS, rosSearchParser, rosSortParser, type RosSort } from '#features/team/ros/ros-sorting'

export function RosListControls(): ReactElement {
    const [search, setSearch] = useQueryState('search', rosSearchParser)
    const [sort, setSort] = useQueryState('sort', rosSortParser)

    return (
        <div className="flex flex-wrap items-end gap-4 mt-8">
            <div className="w-full max-w-sm">
                <Search
                    label="Søk i ROS-analyser"
                    variant="simple"
                    size="small"
                    value={search}
                    onChange={(value) =>
                        setSearch(value, { limitUrlUpdates: value === '' ? undefined : debounce(300) })
                    }
                />
            </div>
            <Select label="Sorter etter" size="small" value={sort} onChange={(e) => setSort(e.target.value as RosSort)}>
                {ROS_SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </Select>
        </div>
    )
}
