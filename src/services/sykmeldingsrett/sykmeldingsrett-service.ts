import { logger } from '@navikt/next-logger'

import { bundledEnv } from '#lib/env'
import { ApiFetchErrors, fetchInternalAPI } from '#services/shared/api-fetcher'
import { Sykmeldingsrett, sykmeldingsrettSchema } from '#services/sykmeldingsrett/sykmeldingsrett-schema'

export const sykmeldingsrettService = {
    getBehandlerSykmeldingsrett: async (
        hpr: string,
    ): Promise<Sykmeldingsrett | ApiFetchErrors<'BEHANDLER_NOT_FOUND'>> => {
        if (bundledEnv.runtimeEnv === 'local') {
            logger.warn('Running locally, returning mocked sykmeldingsrett')
            return { type: 'IKKE_SYKMELDINGSRETT', helsepersonellkategori: ['JO', 'OS'] }
        }

        return fetchInternalAPI({
            api: 'tsm-behandler',
            path: `/api/behandler/${encodeURIComponent(hpr)}/sykmeldingsrett`,
            method: 'GET',
            responseSchema: sykmeldingsrettSchema,
            onApiError: (response) => (response.status === 404 ? 'BEHANDLER_NOT_FOUND' : undefined),
        })
    },
}
