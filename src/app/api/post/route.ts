import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'
import { BskyAgent } from '@atproto/api'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const handle = ((form.get('handle') as string) || '').trim().replace(/^@/, '')
    const text = (form.get('text') as string) || ''
    const files = form.getAll('files') as File[]

    if (!handle || (!text && files.length === 0)) {
      return NextResponse.json({ error: 'Missing handle or content' }, { status: 400 })
    }

    // Supabase optional: if unavailable, we'll fallback to env-based credential

    // Lookup credentials
    let rows: any[] | null = null
    let error: any = null
    if (supabaseServer) {
      const q = await supabaseServer
        .from('bluesky_accounts')
        .select('app_password')
        .eq('handle', handle)
        .limit(1)
      rows = q.data
      error = q.error
    }
    let appPassword: string | undefined
    if (!error && rows && rows.length > 0) {
      appPassword = rows[0].app_password as string
    } else {
      // Fallback to env for dev
      appPassword = process.env.BLUESKY_APP_PASSWORD
    }
    if (!appPassword) {
      return NextResponse.json({ error: 'No credentials found' }, { status: 404 })
    }

    const agent = new BskyAgent({ service: process.env.BLUESKY_SERVICE_URL || 'https://bsky.social' })
    await agent.login({ identifier: handle, password: appPassword })

    // If media present, upload and embed
    if (files.length > 0) {
      const file = files[0]
      const arrayBuffer = await file.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)

      if (file.type?.startsWith('video/')) {
        // Proper video service flow
        const primaryAgent = new BskyAgent({ service: 'https://bsky.social' })
        await primaryAgent.login({ identifier: handle, password: appPassword })
        const userDid = primaryAgent.session?.did as string
        // Derive user's PDS DID from DID doc
        let pdsDid = 'did:web:bsky.social'
        try {
          const repoDesc = await primaryAgent.api.com.atproto.repo.describeRepo({ repo: userDid })
          const didDoc: any = (repoDesc.data as any)?.didDoc
          const services: any[] = Array.isArray(didDoc?.service) ? didDoc.service : []
          const pds = services.find((s) => s?.id === '#atproto_pds' || s?.type === 'AtprotoPersonalDataServer')
          const endpoint: string | undefined = pds?.serviceEndpoint
          if (endpoint) {
            const { host } = new URL(endpoint)
            pdsDid = `did:web:${host}`
          }
        } catch {}

        const exp = Math.floor(Date.now() / 1000) + 60
        const { data: svc } = await primaryAgent.api.com.atproto.server.getServiceAuth({
          aud: pdsDid,
          lxm: 'com.atproto.repo.uploadBlob',
          exp,
        })
        const serviceToken = svc.token

        const filename = (file as any).name || 'video.mp4'
        const commonHeaders: Record<string, string> = {
          Authorization: `Bearer ${serviceToken}`,
          Accept: 'application/json',
          'Content-Type': 'video/mp4',
          'Content-Disposition': `attachment; filename="${filename.replace(/"/g, '')}"`,
        }
        if (userDid && pdsDid) {
          // Try comma-delimited, no spaces
          commonHeaders['atproto-proxy'] = `name=${handle},did=${userDid},aud=${pdsDid}`
        }

        // Upload
        let uploadRes = await fetch('https://video.bsky.app/xrpc/app.bsky.video.uploadVideo', {
          method: 'POST',
          headers: commonHeaders,
          body: buffer,
        })
        let uploadJson: any = null
        try { uploadJson = await uploadRes.json() } catch { uploadJson = null }
        if (!uploadRes.ok) {
          const detail = uploadJson?.error || uploadJson?.message || `${uploadRes.status} ${uploadRes.statusText}`
          // eslint-disable-next-line no-console
          console.error('[video.upload] status', uploadRes.status, 'body', uploadJson)
          throw new Error(`Video upload failed: ${detail}`)
        }
        let job = uploadJson?.jobStatus

        // Poll
        const until = Date.now() + 120_000
        while (job?.state !== 'JOB_STATE_COMPLETED') {
          if (job?.state === 'JOB_STATE_FAILED') throw new Error(job?.error || job?.message || 'Video processing failed')
          if (Date.now() > until) throw new Error('Video processing timed out')
          await new Promise((r) => setTimeout(r, 1500))
          const statusRes = await fetch(`https://video.bsky.app/xrpc/app.bsky.video.getJobStatus?jobId=${encodeURIComponent(job.jobId)}`, {
            headers: commonHeaders,
          })
            let statusJson: any = null
            try { statusJson = await statusRes.json() } catch { statusJson = null }
          if (!statusRes.ok) {
            const detail = statusJson?.error || statusJson?.message || `${statusRes.status} ${statusRes.statusText}`
              // eslint-disable-next-line no-console
              console.error('[video.status] status', statusRes.status, 'body', statusJson)
            throw new Error(`Video status failed: ${detail}`)
          }
          job = statusJson?.jobStatus
        }

        const videoBlob = job.blob
        const post = await primaryAgent.post({
          text,
          embed: { $type: 'app.bsky.embed.video', video: videoBlob, alt: 'Uploaded via Janus' } as any,
        })
        return NextResponse.json({ ok: true, uri: post.uri })
      } else {
        // Images via uploadBlob
        const encoding = file.type || 'image/jpeg'
        const { data: { blob } } = await agent.uploadBlob(buffer, { encoding })
        const embed = { $type: 'app.bsky.embed.images', images: [{ image: blob, alt: 'Uploaded via Janus' }] } as const
        const post = await agent.post({ text, embed })
        return NextResponse.json({ ok: true, uri: post.uri })
      }
    } else {
      const post = await agent.post({ text })
      return NextResponse.json({ ok: true, uri: post.uri })
    }
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('[api/post] error', err?.message || err)
    const message = typeof err?.message === 'string' ? err.message : 'Post failed'
    const status = /unauthorized|auth/i.test(message) ? 401 : 400
    return NextResponse.json({ error: message }, { status })
  }
}


