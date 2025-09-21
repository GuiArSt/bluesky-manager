import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'
import { BskyAgent } from '@atproto/api'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const rawIdentifier: string | undefined = body?.identifier
    const handle: string | undefined = rawIdentifier?.trim().replace(/^@/, '')
    const appPassword: string | undefined = body?.password || process.env.BLUESKY_APP_PASSWORD

    if (!handle || !appPassword) {
      return NextResponse.json({ error: 'Missing identifier or password' }, { status: 400 })
    }

    // Validate credentials with Bluesky (no storage yet)
    const agent = new BskyAgent({ service: process.env.BLUESKY_SERVICE_URL || 'https://bsky.social' })
    await agent.login({ identifier: handle, password: appPassword })

    // Optional: store in Supabase (encrypted via Vault if configured)
    if (!supabaseServer) {
      return NextResponse.json({
        ok: true,
        handle: agent.session?.handle || handle,
        did: agent.session?.did,
        stored: false,
      })
    }

    try {
      const { data: userRow, error: userErr } = await supabaseServer
        .from('users')
        .select('id')
        .limit(1)
        .maybeSingle()

      if (userErr) {
        // Table may not exist yet; skip persistence gracefully
        return NextResponse.json({
          ok: true,
          handle: agent.session?.handle || handle,
          did: agent.session?.did,
          stored: false,
        })
      }

      const userId = userRow?.id
      if (!userId) {
        const { data: created, error: createErr } = await supabaseServer
          .from('users')
          .insert({})
          .select('id')
          .single()
        if (createErr) {
          return NextResponse.json({ ok: true, handle, did: agent.session?.did, stored: false })
        }
        const insertedId = created.id
        await supabaseServer
          .from('bluesky_accounts')
          .insert({ user_id: insertedId, handle, app_password: appPassword })
      } else {
        await supabaseServer
          .from('bluesky_accounts')
          .upsert({ user_id: userId, handle, app_password: appPassword }, { onConflict: 'user_id,handle' })
      }
    } catch {
      // Any DB error: proceed without persistence
      return NextResponse.json({ ok: true, handle, did: agent.session?.did, stored: false })
    }

    return NextResponse.json({
      ok: true,
      handle: agent.session?.handle || handle,
      did: agent.session?.did,
      stored: true,
    })
  } catch (err: unknown) {
    return NextResponse.json({ error: 'Login failed' }, { status: 400 })
  }
}


