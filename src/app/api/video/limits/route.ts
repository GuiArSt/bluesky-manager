import { NextRequest, NextResponse } from 'next/server'
import { BskyAgent } from '@atproto/api'
import { supabaseServer } from '@/lib/supabaseServer'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const raw = searchParams.get('handle') || ''
    const handle = raw.trim().replace(/^@/, '')

    const agent = new BskyAgent({ service: process.env.BLUESKY_SERVICE_URL || 'https://bsky.social' })

    // Try to authenticate with stored creds for accurate limits
    if (handle) {
      try {
        let appPassword: string | undefined
        if (supabaseServer) {
          const q = await supabaseServer
            .from('bluesky_accounts')
            .select('app_password')
            .eq('handle', handle)
            .limit(1)
          if (!q.error && q.data && q.data.length > 0) {
            appPassword = q.data[0].app_password as string
          }
        }
        appPassword = appPassword || process.env.BLUESKY_APP_PASSWORD
        if (appPassword) {
          await agent.login({ identifier: handle, password: appPassword })
        }
      } catch {
        // ignore auth failure; we'll still try unauthenticated
      }
    }

    try {
      const res = await agent.api.app.bsky.video.getUploadLimits()
      return NextResponse.json({ supported: true, limits: res.data })
    } catch (err: any) {
      const message = String(err?.message || err)
      if (/XRPCNotSupported|404/i.test(message)) {
        return NextResponse.json({ supported: false, error: 'XRPCNotSupported' }, { status: 200 })
      }
      if (/Auth|Unauthorized|Authentication/i.test(message)) {
        return NextResponse.json({ supported: false, error: 'Authentication Required' }, { status: 200 })
      }
      return NextResponse.json({ supported: false, error: message }, { status: 200 })
    }
  } catch (e: any) {
    return NextResponse.json({ supported: false, error: 'Unknown error' }, { status: 200 })
  }
}


