"use client";

import { useState } from "react";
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
} from "lucide-react";

interface ScheduledPost {
  id: string;
  text: string;
  media: string[];
  scheduledTime: string;
  status: "scheduled" | "published" | "failed";
  createdAt: string;
}

export function SchedulingPanel() {
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([
    {
      id: "1",
      text: "Just finished an amazing photoshoot! 📸 Can't wait to share the results with you all.",
      media: ["image1.jpg"],
      scheduledTime: "2024-01-15T14:30:00",
      status: "scheduled",
      createdAt: "2024-01-14T10:00:00",
    },
    {
      id: "2",
      text: "Behind the scenes of our latest project. The team has been working incredibly hard!",
      media: ["video1.mp4", "image2.jpg"],
      scheduledTime: "2024-01-16T09:00:00",
      status: "scheduled",
      createdAt: "2024-01-14T11:30:00",
    },
    {
      id: "3",
      text: "Thank you for all the support! Your engagement means everything to us.",
      media: [],
      scheduledTime: "2024-01-14T16:00:00",
      status: "published",
      createdAt: "2024-01-14T15:45:00",
    },
  ]);

  const [showCreateForm, setShowCreateForm] = useState(false);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "scheduled":
        return <Clock className="w-4 h-4 text-blue-500" />;
      case "published":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "failed":
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800";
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
        <button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Post</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Scheduled</p>
              <p className="text-2xl font-bold text-blue-600">
                {scheduledPosts.filter((p) => p.status === "scheduled").length}
              </p>
            </div>
            <Clock className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Published</p>
              <p className="text-2xl font-bold text-green-600">
                {scheduledPosts.filter((p) => p.status === "published").length}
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
                {scheduledPosts.filter((p) => p.status === "failed").length}
              </p>
            </div>
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
        </div>
      </div>

      {/* Scheduled Posts List */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">
            Upcoming Posts
          </h3>
        </div>

        <div className="divide-y">
          {scheduledPosts.map((post) => (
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
                      {formatDateTime(post.scheduledTime)}
                    </span>
                  </div>

                  <p className="text-gray-900 mb-3">{post.text}</p>

                  {post.media.length > 0 && (
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <span>
                        {post.media.length} media file
                        {post.media.length > 1 ? "s" : ""}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2 ml-4">
                  {post.status === "scheduled" && (
                    <>
                      <button className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg">
                        <Play className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Form Modal Placeholder */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Schedule New Post</h3>
            <p className="text-gray-600 mb-4">
              This would open a form to create a new scheduled post.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
