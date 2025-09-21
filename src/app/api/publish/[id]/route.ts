import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'
import { BskyAgent } from '@atproto/api'

export const runtime = 'nodejs'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params

    if (!supabaseServer) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
    }

    // Get the scheduled post
    const { data: scheduledPost, error: fetchError } = await supabaseServer
      .from('scheduled_posts')
      .select('*')
      .eq('id', id)
      .eq('status', 'scheduled') // Only process scheduled posts
      .single()

    if (fetchError || !scheduledPost) {
      console.error('[api/publish] Post not found:', fetchError)
      return NextResponse.json({ error: 'Scheduled post not found' }, { status: 404 })
    }

    // Update status to 'publishing' to prevent double-processing
    await supabaseServer
      .from('scheduled_posts')
      .update({ status: 'publishing' })
      .eq('id', id)

    try {
      // Get credentials for the handle
      let rows: any[] | null = null
      let error: any = null
      
      const q = await supabaseServer
        .from('bluesky_accounts')
        .select('app_password')
        .eq('handle', scheduledPost.handle)
        .limit(1)
      rows = q.data
      error = q.error

      let appPassword: string | undefined
      if (!error && rows && rows.length > 0) {
        appPassword = rows[0].app_password as string
      } else {
        // Fallback to env for dev
        appPassword = process.env.BLUESKY_APP_PASSWORD
      }

      if (!appPassword) {
        throw new Error('No credentials found for handle: ' + scheduledPost.handle)
      }

      // Create BskyAgent and login
      const agent = new BskyAgent({ service: process.env.BLUESKY_SERVICE_URL || 'https://bsky.social' })
      await agent.login({ identifier: scheduledPost.handle, password: appPassword })

      // Process media files if any
      const mediaFiles = scheduledPost.media_files || []
      let postParams: any = { text: scheduledPost.text }

      if (mediaFiles.length > 0) {
        const file = mediaFiles[0] // Handle first file for now
        const buffer = Buffer.from(file.data, 'base64')

        if (file.type?.startsWith('video/')) {
          // Use the same video upload logic from the main post route
          const pdsHost = new URL((agent as any).dispatchUrl).host
          const audienceDid = `did:web:${pdsHost}`
          
          const { data: serviceAuth } = await agent.api.com.atproto.server.getServiceAuth({
            aud: audienceDid,
            lxm: 'com.atproto.repo.uploadBlob',
            exp: Math.floor(Date.now() / 1000) + 60 * 30,
          })
          
          const uploadUrl = new URL('https://video.bsky.app/xrpc/app.bsky.video.uploadVideo')
          uploadUrl.searchParams.set('did', agent.session?.did || '')
          uploadUrl.searchParams.set('name', file.name || 'video.mp4')

          const uploadResponse = await fetch(uploadUrl, {
            method: 'POST',
            headers: {
              'Content-Type': file.type || 'video/mp4',
              'Authorization': `Bearer ${serviceAuth.token}`,
            },
            body: buffer,
          })

          if (!uploadResponse.ok) {
            const errorData = await uploadResponse.json().catch(() => ({}))
            if (errorData.error === 'already_exists' && errorData.jobId) {
              // Handle existing video
              const videoAgent = new BskyAgent({ service: 'https://video.bsky.app' })
              const { data: status } = await videoAgent.api.app.bsky.video.getJobStatus({
                jobId: errorData.jobId
              })
              
              if (status.jobStatus.blob) {
                postParams.embed = {
                  $type: 'app.bsky.embed.video',
                  video: status.jobStatus.blob,
                  alt: 'Scheduled video'
                }
              }
            } else {
              throw new Error(`Video upload failed: ${errorData.message || uploadResponse.statusText}`)
            }
          } else {
            // New video upload - poll for completion
            const uploadResult = await uploadResponse.json()
            let jobStatus = uploadResult
            let blob = jobStatus.blob

            const videoAgent = new BskyAgent({ service: 'https://video.bsky.app' })
            
            while (!blob) {
              const { data: status } = await videoAgent.api.app.bsky.video.getJobStatus({
                jobId: jobStatus.jobId
              })
              
              if (status.jobStatus.state === 'JOB_STATE_FAILED') {
                throw new Error(status.jobStatus.error || 'Video processing failed')
              }
              
              if (status.jobStatus.blob) {
                blob = status.jobStatus.blob
              }
              
              await new Promise((resolve) => setTimeout(resolve, 1000))
            }

            postParams.embed = {
              $type: 'app.bsky.embed.video',
              video: blob,
              alt: 'Scheduled video'
            }
          }
        } else {
          // Image upload
          const encoding = file.type || 'image/jpeg'
          const { data: { blob } } = await agent.uploadBlob(buffer, { encoding })
          postParams.embed = {
            $type: 'app.bsky.embed.images',
            images: [{ image: blob, alt: 'Scheduled image' }]
          }
        }
      }

      // Publish the post
      const post = await agent.post(postParams)

      // Update the scheduled post as published
      await supabaseServer
        .from('scheduled_posts')
        .update({
          status: 'published',
          published_at: new Date().toISOString(),
          post_uri: post.uri
        })
        .eq('id', id)

      console.log('[api/publish] Post published successfully:', post.uri)

      return NextResponse.json({
        ok: true,
        post_uri: post.uri,
        message: 'Post published successfully'
      })

    } catch (publishError: any) {
      console.error('[api/publish] Publish error:', publishError)
      
      // Update the scheduled post as failed
      await supabaseServer
        .from('scheduled_posts')
        .update({
          status: 'failed',
          error: publishError.message || 'Unknown error'
        })
        .eq('id', id)

      throw publishError
    }

  } catch (err: any) {
    console.error('[api/publish] error', err?.message || err)
    const message = typeof err?.message === 'string' ? err.message : 'Failed to publish post'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
