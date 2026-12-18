import { Heading, Skeleton } from '@navikt/ds-react'
import React, { ReactElement, Suspense } from 'react'

import { produksjonsFeatures } from '#features/vakt/produksjons-feature-list'
import VaktFeaturePage from '#features/vakt/shared/VaktFeaturePage'
import SykmeldingsrettLookupForm from '#features/vakt/sykmeldingsrett/SykmeldingsrettLookupForm'
import SykmeldingsrettSearchInfo from '#features/vakt/sykmeldingsrett/SykmeldingsrettSearchInfo'

async function Page({ searchParams }: PageProps<'/vakt/sykmeldingsrett'>): Promise<ReactElement> {
    const { hpr } = await searchParams

    return (
        <VaktFeaturePage feature={produksjonsFeatures.functional.sykmeldingsrett}>
            <SykmeldingsrettLookupForm />
            {(hpr?.length ?? 0) > 3 && (
                <Suspense
                    fallback={
                        <div className="max-w-prose mt-4">
                            <Heading size="small" level="4">
                                Sykmeldingsrett for behandler
                            </Heading>
                            <Skeleton variant="rounded" width="100%" height={200} />
                        </div>
                    }
                >
                    <SykmeldingsrettSearchInfo hpr={hpr as string} />
                </Suspense>
            )}
        </VaktFeaturePage>
    )
}

export default Page
