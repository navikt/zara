import { Heading, LocalAlert } from '@navikt/ds-react'
import { LocalAlertContent, LocalAlertHeader, LocalAlertTitle } from '@navikt/ds-react/LocalAlert'
import { logger } from '@navikt/next-logger'
import React, { ReactElement, ReactNode } from 'react'
import * as R from 'remeda'

import { validateUserSession } from '#services/auth/auth'
import { sykmeldingsrettService } from '#services/sykmeldingsrett/sykmeldingsrett-service'

type Props = {
    hpr: string
}

async function SykmeldingsrettSearchInfo({ hpr }: Props): Promise<ReactElement> {
    await validateUserSession('TEAM_MEMBER')

    const sykmeldingsrett = await sykmeldingsrettService.getBehandlerSykmeldingsrett(hpr)
    if ('errorType' in sykmeldingsrett) {
        logger.error(`Unable to find sykmeldingsrett for hpr: ${hpr}, cause: ${sykmeldingsrett.errorType}`)

        return (
            <BehandlerError
                title="Henting av sykmeldingsrett feilet"
                description={`Teknisk feilmelding: ${sykmeldingsrett.errorType}`}
            />
        )
    }

    return (
        <div className="mt-4 max-w-prose">
            <Heading size="small" level="4">
                Sykmeldingsrett for behandler
            </Heading>
            <div className="max-w-prose border border-ax-border-neutral-subtle bg-ax-bg-raised p-4 rounded-md rounded-r-none grow">
                {R.pipe(
                    sykmeldingsrett,
                    R.entries(),
                    R.map(([key, data]) => (
                        <div key={key} className="mb-4">
                            <Heading size="xsmall" level="5" className="mb-1">
                                {key}
                            </Heading>
                            <pre className="p-1 border border-dashed border-ax-border-info-subtle rounded-md">
                                {JSON.stringify(data, null, 2)}
                            </pre>
                        </div>
                    )),
                )}
            </div>
        </div>
    )
}

function BehandlerError({ title, description }: { title: string; description: string | ReactNode }): ReactElement {
    return (
        <LocalAlert status="error" className="max-w-prose mt-4">
            <LocalAlertHeader>
                <LocalAlertTitle>{title}</LocalAlertTitle>
            </LocalAlertHeader>
            <LocalAlertContent>{description}</LocalAlertContent>
        </LocalAlert>
    )
}

export default SykmeldingsrettSearchInfo
