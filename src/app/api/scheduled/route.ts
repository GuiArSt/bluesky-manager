import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabaseServer'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  try {
    if (!supabaseServer) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
    }

    // Get current user
    const { data: { user } } = await supabaseServer.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // Get query parameters for filtering
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status') // 'scheduled', 'published', 'failed', or null for all
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    let query = supabaseServer
      .from('scheduled_posts')
      .select('*')
      .eq('user_id', user.id)
      .order('scheduled_at', { ascending: true })
      .range(offset, offset + limit - 1)

    // Apply status filter if provided
    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) {
      console.error('[api/scheduled] Database error:', error)
      return NextResponse.json({ error: 'Failed to fetch scheduled posts' }, { status: 500 })
    }

    // Transform media_files back from base64 to metadata only (don't send full data)
    const posts = data.map(post => ({
      ...post,
      media_files: post.media_files?.map((file: any) => ({
        name: file.name,
        type: file.type,
        size: file.size
        // Don't send the base64 data in the response
      })) || []
    }))

    return NextResponse.json({ 
      ok: true, 
      posts,
      total: data.length 
    })

  } catch (err: any) {
    console.error('[api/scheduled] error', err?.message || err)
    const message = typeof err?.message === 'string' ? err.message : 'Failed to fetch scheduled posts'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Post ID required' }, { status: 400 })
    }

    if (!supabaseServer) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
    }

    // Get current user
    const { data: { user } } = await supabaseServer.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // Delete the scheduled post (RLS will ensure user can only delete their own)
    const { error } = await supabaseServer
      .from('scheduled_posts')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id) // Extra safety check

    if (error) {
      console.error('[api/scheduled] Delete error:', error)
      return NextResponse.json({ error: 'Failed to delete scheduled post' }, { status: 500 })
    }

    return NextResponse.json({ 
      ok: true, 
      message: 'Scheduled post deleted successfully' 
    })

  } catch (err: any) {
    console.error('[api/scheduled] delete error', err?.message || err)
    const message = typeof err?.message === 'string' ? err.message : 'Failed to delete scheduled post'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
