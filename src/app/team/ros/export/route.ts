import { NextResponse } from 'next/server'

import { validateUserSession } from '#services/auth/auth'
import { getTryggnokRosResult } from '#services/ros/tryggnok-service'

export async function GET(request: Request): Promise<NextResponse> {
    await validateUserSession('TEAM_MEMBER')

    const result = await getTryggnokRosResult()
    if (result == null) {
        return NextResponse.json({ error: 'Ingen ROS-data er importert enda.' }, { status: 404 })
    }

    const assessmentId = new URL(request.url).searchParams.get('assessmentId')
    if (assessmentId == null) {
        return NextResponse.json(result)
    }

    const assessment = result.find((ros) => String(ros.assessmentId) === assessmentId)
    if (assessment == null) {
        return NextResponse.json({ error: 'Fant ikke risikovurderingen.' }, { status: 404 })
    }

    return new NextResponse(JSON.stringify(assessment, null, 2), {
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Disposition': `attachment; filename="risikovurdering-${assessment.assessmentId}.json"`,
            'Cache-Control': 'no-store',
        },
    })
}
