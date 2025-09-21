import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const handle = ((form.get('handle') as string) || '').trim().replace(/^@/, '')
    const text = (form.get('text') as string) || ''
    const scheduledTime = form.get('scheduledTime') as string
    const files = form.getAll('files') as File[]

    if (!handle || !scheduledTime) {
      return NextResponse.json({ error: 'Missing handle or scheduled time' }, { status: 400 })
    }

    if (!text && files.length === 0) {
      return NextResponse.json({ error: 'Post must have text or media' }, { status: 400 })
    }

    // Validate scheduled time is in the future
    const scheduledAt = new Date(scheduledTime)
    if (scheduledAt <= new Date()) {
      return NextResponse.json({ error: 'Scheduled time must be in the future' }, { status: 400 })
    }

    if (!supabaseServer) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
    }

    // Process media files - convert to JSON for storage
    const mediaFiles = []
    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      
      mediaFiles.push({
        name: file.name,
        type: file.type,
        size: file.size,
        data: buffer.toString('base64') // Store as base64 for JSON compatibility
      })
    }

    // Get current user (this would come from your auth system)
    // For now, we'll use a placeholder - you'll need to implement proper user auth
    const { data: { user } } = await supabaseServer.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // Insert scheduled post
    const { data, error } = await supabaseServer
      .from('scheduled_posts')
      .insert({
        user_id: user.id,
        handle,
        text,
        media_files: mediaFiles,
        scheduled_at: scheduledAt.toISOString(),
        status: 'scheduled'
      })
      .select()
      .single()

    if (error) {
      console.error('[api/schedule] Database error:', error)
      return NextResponse.json({ error: 'Failed to schedule post' }, { status: 500 })
    }

    console.log('[api/schedule] Post scheduled successfully:', data.id)
    
    return NextResponse.json({ 
      ok: true, 
      id: data.id,
      scheduledAt: data.scheduled_at,
      message: 'Post scheduled successfully' 
    })

  } catch (err: any) {
    console.error('[api/schedule] error', err?.message || err)
    const message = typeof err?.message === 'string' ? err.message : 'Failed to schedule post'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
