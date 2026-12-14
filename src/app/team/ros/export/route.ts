import { NextResponse } from 'next/server'

import { validateUserSession } from '#services/auth/auth'
import { getTryggnokRosResult } from '#services/ros/tryggnok-service'

export async function GET(request: Request): Promise<NextResponse> {
    await validateUserSession('TEAM_MEMBER')

    const result = await getTryggnokRosResult()
    if (result == null) {
        return NextResponse.json({ error: 'Ingen ROS-data er importert enda.' }, { status: 404 })
    }

    const assessmentIds = new Set(new URL(request.url).searchParams.getAll('assessmentId'))
    if (assessmentIds.size === 0) {
        return NextResponse.json({ error: 'Velg minst én risikovurdering.' }, { status: 400 })
    }

    const assessments = result.filter((ros) => assessmentIds.has(String(ros.assessmentId)))
    if (assessments.length !== assessmentIds.size) {
        return NextResponse.json({ error: 'Fant ikke risikovurderingen.' }, { status: 404 })
    }

    return new NextResponse(JSON.stringify(assessments, null, 2), {
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Disposition': 'attachment; filename="risikovurderinger.json"',
            'Cache-Control': 'no-store',
        },
    })
}
