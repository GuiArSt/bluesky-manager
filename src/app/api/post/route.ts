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
        // Support Bluesky's accepted video formats: mp4, mov, webm, mpeg
        const supportedVideoTypes = ['video/mp4', 'video/quicktime', 'video/webm', 'video/mpeg'];
        if (!supportedVideoTypes.includes(file.type)) {
          return NextResponse.json({ error: 'Only MP4, MOV, WebM, and MPEG videos are supported' }, { status: 400 })
        }
        
        // DEBUG: Log current agent state
        console.log('[DEBUG] Agent info:', {
          service: agent.service,
          session: agent.session,
          dispatchUrl: (agent as any).dispatchUrl,
        })

        // OFFICIAL METHOD from docs.bsky.app/docs/tutorials/video with debugging
        try {
          // Step 1: Create service token with PDS audience, uploadBlob scope, 30min expiry  
          // Use the user's actual PDS (dispatchUrl), not the main service URL
          const pdsHost = new URL((agent as any).dispatchUrl).host
          const audienceDid = `did:web:${pdsHost}`
          const serviceAuthRequest = {
            aud: audienceDid,
            lxm: 'com.atproto.repo.uploadBlob',
            exp: Math.floor(Date.now() / 1000) + 60 * 30, // 30 minutes
          }
          
          console.log('[DEBUG] Service auth request:', serviceAuthRequest)
          
          const { data: serviceAuth } = await agent.api.com.atproto.server.getServiceAuth(serviceAuthRequest)
          
          console.log('[DEBUG] Service auth response:', {
            token: serviceAuth.token ? `${serviceAuth.token.substring(0, 20)}...` : 'null',
            tokenLength: serviceAuth.token?.length || 0
          })
          
          const token = serviceAuth.token

          // Step 2: Upload video directly to https://video.bsky.app
          const uploadUrl = new URL('https://video.bsky.app/xrpc/app.bsky.video.uploadVideo')
          uploadUrl.searchParams.set('did', agent.session?.did || '')
          uploadUrl.searchParams.set('name', file.name || 'video.mp4')

          const uploadHeaders = {
            'Content-Type': file.type || 'video/mp4',
            'Authorization': `Bearer ${token}`,
          }

          console.log('[DEBUG] Upload request:', {
            url: uploadUrl.toString(),
            headers: {
              ...uploadHeaders,
              'Authorization': `Bearer ${token.substring(0, 20)}...`
            },
            bodySize: buffer.length,
            fileName: file.name,
            fileType: file.type
          })

          const uploadResponse = await fetch(uploadUrl, {
            method: 'POST',
            headers: uploadHeaders,
            body: buffer,
          })

          console.log('[DEBUG] Upload response:', {
            status: uploadResponse.status,
            statusText: uploadResponse.statusText,
            headers: Object.fromEntries(uploadResponse.headers.entries())
          })

          if (!uploadResponse.ok) {
            const errorData = await uploadResponse.json().catch(() => ({}))
            console.log('[DEBUG] Upload error data:', errorData)
            
            // Handle "already_exists" case - video already processed, we can use it!
            if (errorData.error === 'already_exists' && errorData.jobId) {
              console.log('[DEBUG] Video already processed, using existing job:', errorData.jobId)
              
              // Get the existing processed video's BlobRef
              const videoAgent = new BskyAgent({ service: 'https://video.bsky.app' })
              const { data: status } = await videoAgent.api.app.bsky.video.getJobStatus({
                jobId: errorData.jobId
              })
              
              console.log('[DEBUG] Existing job status:', status.jobStatus)
              
              if (status.jobStatus.blob) {
                const embed = { 
                  $type: 'app.bsky.embed.video', 
                  video: status.jobStatus.blob, 
                  alt: 'Uploaded video'
                } as any
                
                const post = await agent.post({ text, embed })
                console.log('[DEBUG] Post created with existing video:', post.uri)
                
                return NextResponse.json({ ok: true, uri: post.uri })
              }
            }
            
            throw new Error(`Video upload failed: ${errorData.message || uploadResponse.statusText}`)
          }

          // Step 3: Poll job status until processing complete
          const uploadResult = await uploadResponse.json()
          console.log('[DEBUG] Upload result:', uploadResult)
          
          // The upload result directly contains job info, not nested under jobStatus
          let jobStatus = uploadResult
          let blob = jobStatus.blob

          const videoAgent = new BskyAgent({ service: 'https://video.bsky.app' })
          
          while (!blob) {
            console.log('[DEBUG] Polling job status for:', jobStatus.jobId)
            
            const { data: status } = await videoAgent.api.app.bsky.video.getJobStatus({
              jobId: jobStatus.jobId
            })
            
            console.log('[DEBUG] Job status:', status.jobStatus)
            
            if (status.jobStatus.state === 'JOB_STATE_FAILED') {
              throw new Error(status.jobStatus.error || status.jobStatus.message || 'Video processing failed')
            }
            
            if (status.jobStatus.blob) {
              blob = status.jobStatus.blob
            }
            
            // Wait 1 second before checking again
            await new Promise((resolve) => setTimeout(resolve, 1000))
          }

          console.log('[DEBUG] Final blob:', blob)

          // Step 4: Create post with the BlobRef
          const embed = { 
            $type: 'app.bsky.embed.video', 
            video: blob, 
            alt: 'Uploaded video'
          } as any
          
          const post = await agent.post({ text, embed })
          console.log('[DEBUG] Post created:', post.uri)
          
          return NextResponse.json({ ok: true, uri: post.uri })
        } catch (debugError: any) {
          console.error('[DEBUG] Video upload error:', {
            message: debugError.message,
            stack: debugError.stack,
            cause: debugError.cause
          })
          throw debugError
        }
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


