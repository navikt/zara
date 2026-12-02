import { NuqsAdapter } from 'nuqs/adapters/next/app'
import React, { ReactElement } from 'react'

export default function TeamLayout({ children }: LayoutProps<'/team'>): ReactElement {
    return <NuqsAdapter>{children}</NuqsAdapter>
}
