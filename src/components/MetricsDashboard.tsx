"use client";

import React, { useEffect, useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Users,
  Heart,
  Repeat2,
  MessageSquare,
  Eye,
  Calendar,
  BarChart3,
  PieChart,
  Activity,
} from "lucide-react";

interface MetricCard {
  title: string;
  value: string;
  change: number;
  changeType: "increase" | "decrease";
  icon: React.ReactNode;
  color: string;
}

interface PostMetric {
  id: string;
  text: string;
  date: string;
  likes: number;
  reposts: number;
  replies: number;
  views: number;
  engagement: number;
}

export function MetricsDashboard({ handle }: { handle?: string }) {
  const [timeRange, setTimeRange] = useState("7d");
  const [loading, setLoading] = useState(false);
  const [followers, setFollowers] = useState(0);
  const [follows, setFollows] = useState(0);
  const [postsCount, setPostsCount] = useState(0);
  const [recent, setRecent] = useState<PostMetric[]>([]);

  const metrics: MetricCard[] = [
    {
      title: "Followers",
      value: followers.toLocaleString(),
      change: 0,
      changeType: "increase",
      icon: <Users className="w-5 h-5" />,
      color: "text-blue-600",
    },
    {
      title: "Following",
      value: follows.toLocaleString(),
      change: 0,
      changeType: "increase",
      icon: <Users className="w-5 h-5" />,
      color: "text-green-600",
    },
    {
      title: "Posts",
      value: postsCount.toLocaleString(),
      change: 0,
      changeType: "increase",
      icon: <Activity className="w-5 h-5" />,
      color: "text-indigo-600",
    },
  ];

  const engagementData = recent.slice(0, 7).map((p) => ({
    day: p.date ? new Date(p.date).toLocaleDateString(undefined, { weekday: "short" }) : "",
    likes: p.likes,
    reposts: p.reposts,
    replies: p.replies,
  }));

  async function load() {
    if (!handle) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/metrics?handle=${encodeURIComponent(handle)}`);
      const data = await res.json();
      if (res.ok) {
        setFollowers(data.metrics?.followers || 0);
        setFollows(data.metrics?.follows || 0);
        setPostsCount(data.metrics?.postsCount || 0);
        const posts: PostMetric[] = (data.recent || []).map((r: any, idx: number) => ({
          id: r.uri || String(idx),
          text: r.text || "",
          date: r.createdAt ? String(r.createdAt).slice(0, 10) : "",
          likes: r.likes || 0,
          reposts: r.reposts || 0,
          replies: r.replies || 0,
          views: 0,
          engagement: r.engagement || 0,
        }));
        setRecent(posts);
      }
    } finally {
      setLoading(false);
    }
  }

  // Load when handle changes
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handle]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h2>
          <p className="text-gray-600">Track your performance and engagement metrics</p>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {metrics.map((metric, index) => (
          <div key={index} className="bg-white rounded-xl p-6 shadow-sm border">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-2 rounded-lg ${metric.color.replace("text-", "bg-").replace("-600", "-100")}`}>
                <div className={metric.color}>{metric.icon}</div>
              </div>
              <div
                className={`flex items-center space-x-1 text-sm ${metric.changeType === "increase" ? "text-green-600" : "text-red-600"}`}
              >
                {metric.changeType === "increase" ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                <span>{Math.abs(metric.change)}%</span>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-1">{metric.value}</h3>
            <p className="text-sm text-gray-600">{metric.title}</p>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Engagement Chart */}
        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Engagement Over Time</h3>
            <BarChart3 className="w-5 h-5 text-gray-500" />
          </div>
          <div className="space-y-4">
            {engagementData.map((data, index) => (
              <div key={index} className="flex items-center space-x-4">
                <div className="w-12 text-sm text-gray-600">{data.day}</div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-16 text-xs text-gray-500">Likes</div>
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div className="bg-red-500 h-2 rounded-full" style={{ width: `${(data.likes / 100) * 100}%` }}></div>
                    </div>
                    <div className="w-8 text-xs text-gray-600">{data.likes}</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-16 text-xs text-gray-500">Reposts</div>
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div className="bg-green-500 h-2 rounded-full" style={{ width: `${(data.reposts / 25) * 100}%` }}></div>
                    </div>
                    <div className="w-8 text-xs text-gray-600">{data.reposts}</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-16 text-xs text-gray-500">Replies</div>
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${(data.replies / 20) * 100}%` }}></div>
                    </div>
                    <div className="w-8 text-xs text-gray-600">{data.replies}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Posts */}
        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Top Performing Posts</h3>
            <PieChart className="w-5 h-5 text-gray-500" />
          </div>
          <div className="space-y-4">
            {recent.map((post) => (
              <div key={post.id} className="border-b border-gray-100 pb-4 last:border-b-0">
                <div className="flex items-start justify-between mb-2">
                  <p className="text-sm text-gray-900 flex-1 line-clamp-2">{post.text}</p>
                  <span className="text-xs text-gray-500 ml-2">{post.date}</span>
                </div>
                <div className="flex items-center space-x-4 text-xs text-gray-600">
                  <div className="flex items-center space-x-1">
                    <Heart className="w-3 h-3" />
                    <span>{post.likes}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Repeat2 className="w-3 h-3" />
                    <span>{post.reposts}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <MessageSquare className="w-3 h-3" />
                    <span>{post.replies}</span>
                  </div>
                  <div className="text-green-600 font-medium">{post.engagement} interactions</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Performance Summary</h3>
            <p className="text-gray-600">Live stats for @{handle}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-green-600">
              {loading ? "…" : `${followers.toLocaleString()} followers`}
            </div>
            <div className="text-sm text-gray-600">updated now</div>
          </div>
        </div>
      </div>
    </div>
  );
}
