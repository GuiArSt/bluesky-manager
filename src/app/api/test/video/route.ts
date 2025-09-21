import { NextRequest, NextResponse } from 'next/server'
import { BskyAgent } from '@atproto/api'
import { supabaseServer } from '@/lib/supabaseServer'

export const runtime = 'nodejs'

async function getCreds(handle: string): Promise<string | undefined> {
  if (supabaseServer) {
    const q = await supabaseServer
      .from('bluesky_accounts')
      .select('app_password')
      .eq('handle', handle)
      .limit(1)
    if (!q.error && q.data && q.data.length > 0) {
      return q.data[0].app_password as string
    }
  }
  return process.env.BLUESKY_APP_PASSWORD
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const raw = searchParams.get('handle') || ''
    const handle = raw.trim().replace(/^@/, '')
    const testUrl =
      searchParams.get('url') ||
      'https://filesamples.com/samples/video/mp4/sample_640x360.mp4'

    if (!handle) return NextResponse.json({ error: 'Missing handle' }, { status: 400 })
    const appPassword = await getCreds(handle)
    if (!appPassword) return NextResponse.json({ error: 'Missing credentials' }, { status: 400 })

    // Resolve DID via bsky.social, then derive PDS and mint token on PDS
    const primaryAgent = new BskyAgent({ service: 'https://bsky.social' })
    await primaryAgent.login({ identifier: handle, password: appPassword })
    const userDid = primaryAgent.session?.did as string

    // Discover PDS endpoint from DID doc
    let pdsEndpoint = 'https://bsky.social'
    let pdsDid = 'did:web:bsky.social'
    try {
      const repoDesc = await primaryAgent.api.com.atproto.repo.describeRepo({ repo: userDid })
      const didDoc: any = (repoDesc.data as any)?.didDoc
      const services: any[] = Array.isArray(didDoc?.service) ? didDoc.service : []
      const pds = services.find((s) => s?.id === '#atproto_pds' || s?.type === 'AtprotoPersonalDataServer')
      const endpoint: string | undefined = pds?.serviceEndpoint
      if (endpoint) {
        pdsEndpoint = endpoint
        const { host } = new URL(endpoint)
        pdsDid = `did:web:${host}`
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('[test.video] failed to derive PDS from DID doc', e)
    }

    const pdsAgent = new BskyAgent({ service: pdsEndpoint })
    await pdsAgent.login({ identifier: handle, password: appPassword })

    const exp = Math.floor(Date.now() / 1000) + 60
    const { data: svc } = await pdsAgent.api.com.atproto.server.getServiceAuth({
      aud: pdsDid,
      lxm: 'com.atproto.repo.uploadBlob',
      exp,
    })
    const serviceToken = svc.token

    // Fetch tiny test MP4
    const fileRes = await fetch(testUrl)
    const fileBuf = Buffer.from(await fileRes.arrayBuffer())
    const headers: Record<string, string> = {
      Authorization: `Bearer ${serviceToken}`,
      Accept: 'application/json',
      'Content-Type': 'video/mp4',
      'Content-Disposition': 'attachment; filename="test.mp4"',
      'atproto-proxy': `name=${handle};did=${userDid};aud=${pdsDid}`,
    }
    const debug = {
      handle,
      userDid,
      pdsDid,
      pdsEndpoint,
      proxyHeader: headers['atproto-proxy'],
    }

    const up = await fetch('https://video.bsky.app/xrpc/app.bsky.video.uploadVideo', {
      method: 'POST',
      headers,
      body: fileBuf,
    })
    let upJson: any = null
    try { upJson = await up.json() } catch {}
    if (!up.ok) {
      return NextResponse.json({ step: 'upload', ok: false, status: up.status, body: upJson, sent: debug })
    }
    let job = upJson?.jobStatus
    const until = Date.now() + 120_000
    while (job?.state !== 'JOB_STATE_COMPLETED') {
      if (job?.state === 'JOB_STATE_FAILED') {
        return NextResponse.json({ step: 'status', ok: false, body: job })
      }
      if (Date.now() > until) {
        return NextResponse.json({ step: 'status', ok: false, error: 'timeout' })
      }
      await new Promise((r) => setTimeout(r, 1200))
      const st = await fetch(`https://video.bsky.app/xrpc/app.bsky.video.getJobStatus?jobId=${encodeURIComponent(job.jobId)}`, {
        headers,
      })
      let stJson: any = null
      try { stJson = await st.json() } catch {}
      if (!st.ok) {
        return NextResponse.json({ step: 'status', ok: false, status: st.status, body: stJson, sent: debug })
      }
      job = stJson?.jobStatus
    }

    const videoBlob = job.blob
    const post = await pdsAgent.post({
      text: 'Video test via /api/test/video',
      embed: { $type: 'app.bsky.embed.video', video: videoBlob, alt: 'Test video' } as any,
    })

    return NextResponse.json({ ok: true, uri: post.uri, job, sent: debug })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message || e) })
  }
}


