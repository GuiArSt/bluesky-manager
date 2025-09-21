import { NextRequest, NextResponse } from 'next/server'
import { BskyAgent } from '@atproto/api'
import { supabaseServer } from '@/lib/supabaseServer'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const raw = searchParams.get('handle') || ''
    const handle = raw.trim().replace(/^@/, '')
    if (!handle) {
      return NextResponse.json({ error: 'Missing handle' }, { status: 400 })
    }

    const agent = new BskyAgent({ service: process.env.BLUESKY_SERVICE_URL || 'https://bsky.social' })

    // Try to login using stored credentials; fall back to env; if none, proceed unauthenticated
    let loggedIn = false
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
        loggedIn = true
      }
    } catch {
      // continue without auth
      loggedIn = false
    }

    const profile = await agent.getProfile({ actor: handle })
    const followers = profile.data.followersCount || 0
    const follows = profile.data.followsCount || 0
    const postsCount = profile.data.postsCount || 0

    // Recent feed to extract engagements
    const feedRes = await agent.getAuthorFeed({ actor: handle, limit: 15 })
    const items = feedRes.data.feed || []
    const recent = items.map((it: any) => {
      const r = it.post?.record || {}
      return {
        uri: it.post?.uri,
        text: r?.text || '',
        createdAt: r?.createdAt || null,
        likes: it.post?.likeCount || 0,
        reposts: it.post?.repostCount || 0,
        replies: it.post?.replyCount || 0,
        engagement: (it.post?.likeCount || 0) + (it.post?.repostCount || 0) + (it.post?.replyCount || 0),
      }
    })

    return NextResponse.json({
      ok: true,
      handle,
      loggedIn,
      metrics: {
        followers,
        follows,
        postsCount,
      },
      recent,
    })
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('[api/metrics] error', err?.message || err)
    return NextResponse.json({ error: 'Metrics fetch failed' }, { status: 400 })
  }
}



