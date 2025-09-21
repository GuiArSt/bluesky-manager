"use client";

import { useState, useEffect } from "react";
import {
  Calendar,
  Clock,
  Plus,
  Edit,
  Trash2,
  Play,
  Pause,
  CheckCircle,
  AlertCircle,
  Send,
  XCircle,
  RefreshCw,
} from "lucide-react";

interface ScheduledPost {
  id: string;
  handle: string;
  text: string;
  media_files: Array<{ name: string; type: string; size: number }>;
  scheduled_at: string;
  status: "scheduled" | "publishing" | "published" | "failed";
  created_at: string;
  published_at?: string;
  post_uri?: string;
  error?: string;
}

export function SchedulingPanel({ handle }: { handle?: string }) {
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    handle: '',
    text: '',
    scheduledTime: '',
  });
  const [formFiles, setFormFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch scheduled posts
  const fetchScheduledPosts = async () => {
    if (!handle) {
      setError('No handle found. Please log in again.');
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      const res = await fetch(`/api/scheduled?handle=${encodeURIComponent(handle)}`);
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch scheduled posts');
      }
      
      setScheduledPosts(data.posts || []);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching scheduled posts:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete a scheduled post
  const deletePost = async (id: string) => {
    if (!confirm('Are you sure you want to delete this scheduled post?')) {
      return;
    }
    
    if (!handle) {
      alert('No handle found. Please log in again.');
      return;
    }
    
    try {
      const res = await fetch(`/api/scheduled?id=${id}&handle=${encodeURIComponent(handle)}`, { method: 'DELETE' });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete post');
      }
      
      // Remove from local state
      setScheduledPosts(posts => posts.filter(p => p.id !== id));
    } catch (err: any) {
      console.error('Error deleting post:', err);
      alert('Failed to delete post: ' + err.message);
    }
  };

  // Manually publish a scheduled post
  const publishPost = async (id: string) => {
    try {
      const res = await fetch(`/api/publish/${id}`, { method: 'POST' });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to publish post');
      }
      
      // Refresh the list
      fetchScheduledPosts();
      alert('Post published successfully!');
    } catch (err: any) {
      console.error('Error publishing post:', err);
      alert('Failed to publish post: ' + err.message);
    }
  };

  // Submit the scheduling form
  const handleSubmitSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.handle || !formData.scheduledTime) {
      alert('Please fill in handle and scheduled time');
      return;
    }
    
    if (!formData.text && formFiles.length === 0) {
      alert('Please add text or media');
      return;
    }

    const scheduledDate = new Date(formData.scheduledTime);
    if (scheduledDate <= new Date()) {
      alert('Scheduled time must be in the future');
      return;
    }

    try {
      setIsSubmitting(true);
      
      const form = new FormData();
      form.append('handle', formData.handle);
      form.append('text', formData.text);
      form.append('scheduledTime', formData.scheduledTime);
      
      for (const file of formFiles) {
        form.append('files', file);
      }

      const res = await fetch('/api/schedule', { 
        method: 'POST', 
        body: form 
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to schedule post');
      }

      alert(`Post scheduled successfully for ${scheduledDate.toLocaleString()}!`);
      
      // Reset form
      setFormData({ handle: '', text: '', scheduledTime: '' });
      setFormFiles([]);
      setShowCreateForm(false);
      
      // Refresh the list
      fetchScheduledPosts();
      
    } catch (err: any) {
      console.error('Error scheduling post:', err);
      alert('Failed to schedule post: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    // Basic validation
    const validFiles = files.filter(file => {
      if (file.type.startsWith('image/')) return true;
      if (file.type.startsWith('video/')) {
        if (file.size > 50 * 1024 * 1024) {
          alert(`Video file ${file.name} is too large (max 50MB)`);
          return false;
        }
        return true;
      }
      return false;
    });
    
    setFormFiles(validFiles.slice(0, 1)); // Limit to 1 file for now
  };

  useEffect(() => {
    // Fetch posts when component mounts or handle changes
    if (handle) {
      fetchScheduledPosts();
    } else {
      setLoading(false);
      setError('Please log in to view scheduled posts');
    }
  }, [handle]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "scheduled":
        return <Clock className="w-4 h-4 text-blue-500" />;
      case "publishing":
        return <Send className="w-4 h-4 text-yellow-500 animate-pulse" />;
      case "published":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "publishing":
        return "bg-yellow-100 text-yellow-800";
      case "published":
        return "bg-green-100 text-green-800";
      case "failed":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatDateTime = (dateTime: string) => {
    return new Date(dateTime).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Scheduled Posts</h2>
          <p className="text-gray-600">Manage your scheduled content</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={fetchScheduledPosts}
            disabled={loading}
            className="flex items-center space-x-2 px-3 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Post</span>
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm">
            Error loading scheduled posts: {error}
            <button 
              onClick={fetchScheduledPosts}
              className="ml-2 underline hover:no-underline"
            >
              Retry
            </button>
          </p>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Scheduled</p>
              <p className="text-2xl font-bold text-blue-600">
                {loading ? "..." : scheduledPosts.filter((p) => p.status === "scheduled").length}
              </p>
            </div>
            <Clock className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Publishing</p>
              <p className="text-2xl font-bold text-yellow-600">
                {loading ? "..." : scheduledPosts.filter((p) => p.status === "publishing").length}
              </p>
            </div>
            <Send className="w-8 h-8 text-yellow-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Published</p>
              <p className="text-2xl font-bold text-green-600">
                {loading ? "..." : scheduledPosts.filter((p) => p.status === "published").length}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Failed</p>
              <p className="text-2xl font-bold text-red-600">
                {loading ? "..." : scheduledPosts.filter((p) => p.status === "failed").length}
              </p>
            </div>
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
        </div>
      </div>

      {/* Scheduled Posts List */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="p-6 border-b">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              All Posts
            </h3>
            <span className="text-sm text-gray-500">
              {loading ? "Loading..." : `${scheduledPosts.length} total`}
            </span>
          </div>
        </div>

        <div className="divide-y">
          {loading ? (
            <div className="p-6 text-center text-gray-500">
              <div className="animate-spin w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-2"></div>
              Loading scheduled posts...
            </div>
          ) : scheduledPosts.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-lg font-medium mb-2">No scheduled posts yet</p>
              <p className="text-sm">Posts you schedule will appear here</p>
            </div>
          ) : (
            scheduledPosts.map((post) => (
              <div
                key={post.id}
                className="p-6 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      {getStatusIcon(post.status)}
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(post.status)}`}
                      >
                        {post.status.charAt(0).toUpperCase() +
                          post.status.slice(1)}
                      </span>
                      <span className="text-sm text-gray-500">
                        Scheduled: {formatDateTime(post.scheduled_at)}
                      </span>
                      {post.published_at && (
                        <span className="text-sm text-green-600">
                          Published: {formatDateTime(post.published_at)}
                        </span>
                      )}
                    </div>

                    <div className="mb-2">
                      <span className="text-sm text-gray-600 font-medium">@{post.handle}</span>
                    </div>

                    <p className="text-gray-900 mb-3">{post.text || "(No text)"}</p>

                    {post.media_files && post.media_files.length > 0 && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mb-3">
                        <span>{post.media_files.length} file(s):</span>
                        {post.media_files.map((file, index) => (
                          <span key={index} className="bg-gray-100 px-2 py-1 rounded text-xs">
                            {file.name} ({file.type})
                          </span>
                        ))}
                      </div>
                    )}

                    {post.error && (
                      <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-800">
                        Error: {post.error}
                      </div>
                    )}

                    {post.post_uri && (
                      <div className="mt-2">
                        <a 
                          href={`https://bsky.app/profile/${post.handle}/post/${post.post_uri.split('/').pop()}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:underline"
                        >
                          View on Bluesky →
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 ml-4">
                    {(post.status === "scheduled" || post.status === "failed") && (
                      <button 
                        onClick={() => publishPost(post.id)}
                        className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg"
                        title={post.status === "failed" ? "Retry publishing" : "Publish now"}
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    )}
                    {post.status === "scheduled" && (
                      <button 
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Edit (coming soon)"
                        disabled
                      >
                        <Edit className="w-4 h-4 opacity-50" />
                      </button>
                    )}
                    <button 
                      onClick={() => deletePost(post.id)}
                      className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create Form Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Schedule New Post</h3>
              <button
                onClick={() => setShowCreateForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleSubmitSchedule} className="space-y-4">
              {/* Handle Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bluesky Handle *
                </label>
                <input
                  type="text"
                  value={formData.handle || handle || ''}
                  onChange={(e) => setFormData({ ...formData, handle: e.target.value.replace(/^@/, '') })}
                  placeholder={handle || "your-handle.bsky.social"}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Text Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Post Text
                </label>
                <textarea
                  value={formData.text}
                  onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                  placeholder="What's on your mind?"
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  maxLength={300}
                />
                <div className="text-right text-sm text-gray-500 mt-1">
                  {formData.text.length}/300
                </div>
              </div>

              {/* File Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Media (Optional)
                </label>
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept="image/*,video/mp4,video/quicktime,video/webm,video/mpeg"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Images auto-compressed. Videos: MP4, MOV, WebM, MPEG (≤ 50MB, ≤ 60s)
                </p>
                {formFiles.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {formFiles.map((file, index) => (
                      <div key={index} className="flex items-center space-x-2 text-sm text-gray-600">
                        <span className="bg-gray-100 px-2 py-1 rounded">
                          {file.name} ({(file.size / 1024 / 1024).toFixed(1)}MB)
                        </span>
                        <button
                          type="button"
                          onClick={() => setFormFiles([])}
                          className="text-red-500 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Scheduled Time */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Scheduled Time *
                </label>
                <input
                  type="datetime-local"
                  value={formData.scheduledTime}
                  onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })}
                  min={new Date(Date.now() + 5 * 60000).toISOString().slice(0, 16)} // 5 minutes from now
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || (!formData.text && formFiles.length === 0)}
                  className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                  <span>{isSubmitting ? 'Scheduling...' : 'Schedule Post'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}