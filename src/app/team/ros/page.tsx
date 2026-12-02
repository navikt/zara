import { PageBlock } from '@navikt/ds-react/Page'
import { notFound } from 'next/navigation'
import React, { ReactElement, Suspense } from 'react'

import { CringeCatIcon } from '#components/FakeIcons'
import PageHeader from '#components/page/PageHeader'
import { rosSortParser } from '#features/team/ros/ros-sorting'
import { RosFilterProvider } from '#features/team/ros/RosFilter'
import { RosListControls } from '#features/team/ros/RosListControls'
import { RosOversikt } from '#features/team/ros/RosOversikt'
import { RosOversiktSkeleton } from '#features/team/ros/RosOversiktSkeleton'
import { RosStatus } from '#features/team/ros/RosStatus'
import { bundledEnv } from '#lib/env'

async function RosPage({ searchParams }: PageProps<'/team/ros'>): Promise<ReactElement> {
    if (bundledEnv.runtimeEnv === 'dev-gcp') notFound()

    const sort = rosSortParser.parseServerSide((await searchParams).sort)

    return (
        <PageBlock as="main" width="2xl" gutters>
            <PageHeader heading="Risikovurderinger" Icon={CringeCatIcon}>
                <Suspense fallback={null}>
                    <RosStatus />
                </Suspense>
            </PageHeader>
            <RosFilterProvider>
                <RosListControls />
                <Suspense fallback={<RosOversiktSkeleton />}>
                    <RosOversikt sort={sort} />
                </Suspense>
            </RosFilterProvider>
        </PageBlock>
    )
}

export default RosPage
