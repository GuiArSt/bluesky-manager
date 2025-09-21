"use client";

import { useState } from "react";
import {
  Hash,
  TrendingUp,
  Users,
  MessageSquare,
  Heart,
  Repeat2,
  BarChart3,
  Target,
  Zap,
  Palette,
  Globe,
  Clock,
  Filter,
} from "lucide-react";

interface Tool {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  category: "analytics" | "content" | "automation" | "engagement";
  isEnabled: boolean;
}

export function ToolsSection() {
  const [tools] = useState<Tool[]>([
    {
      id: "hashtag-analyzer",
      name: "Hashtag Analyzer",
      description: "Find trending hashtags and optimize your content reach",
      icon: <Hash className="w-5 h-5" />,
      category: "analytics",
      isEnabled: true,
    },
    {
      id: "engagement-tracker",
      name: "Engagement Tracker",
      description: "Monitor likes, reposts, and replies in real-time",
      icon: <Heart className="w-5 h-5" />,
      category: "analytics",
      isEnabled: true,
    },
    {
      id: "audience-insights",
      name: "Audience Insights",
      description: "Understand your followers and their preferences",
      icon: <Users className="w-5 h-5" />,
      category: "analytics",
      isEnabled: false,
    },
    {
      id: "content-scheduler",
      name: "Smart Scheduler",
      description: "AI-powered optimal posting times based on your audience",
      icon: <Clock className="w-5 h-5" />,
      category: "automation",
      isEnabled: true,
    },
    {
      id: "auto-responder",
      name: "Auto Responder",
      description: "Automatically respond to common questions and mentions",
      icon: <MessageSquare className="w-5 h-5" />,
      category: "automation",
      isEnabled: false,
    },
    {
      id: "content-generator",
      name: "Content Generator",
      description: "AI-powered content suggestions based on trending topics",
      icon: <Zap className="w-5 h-5" />,
      category: "content",
      isEnabled: false,
    },
    {
      id: "brand-analyzer",
      name: "Brand Analyzer",
      description: "Analyze brand mentions and sentiment across Bluesky",
      icon: <Target className="w-5 h-5" />,
      category: "analytics",
      isEnabled: false,
    },
    {
      id: "visual-editor",
      name: "Visual Editor",
      description: "Create stunning graphics and edit images for your posts",
      icon: <Palette className="w-5 h-5" />,
      category: "content",
      isEnabled: false,
    },
    {
      id: "cross-platform",
      name: "Cross-Platform Sync",
      description: "Sync your content across multiple social platforms",
      icon: <Globe className="w-5 h-5" />,
      category: "automation",
      isEnabled: false,
    },
    {
      id: "content-filter",
      name: "Content Filter",
      description: "Filter and moderate content based on your preferences",
      icon: <Filter className="w-5 h-5" />,
      category: "content",
      isEnabled: false,
    },
  ]);

  const categories = {
    analytics: { name: "Analytics", color: "bg-blue-100 text-blue-800" },
    content: { name: "Content", color: "bg-green-100 text-green-800" },
    automation: { name: "Automation", color: "bg-purple-100 text-purple-800" },
    engagement: { name: "Engagement", color: "bg-orange-100 text-orange-800" },
  };

  const enabledTools = tools.filter((tool) => tool.isEnabled);
  const disabledTools = tools.filter((tool) => !tool.isEnabled);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Tools & Features
        </h2>
        <p className="text-gray-600">
          Powerful tools to enhance your Bluesky experience and grow your
          audience.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Tools</p>
              <p className="text-2xl font-bold text-green-600">
                {enabledTools.length}
              </p>
            </div>
            <Zap className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Available</p>
              <p className="text-2xl font-bold text-blue-600">
                {disabledTools.length}
              </p>
            </div>
            <BarChart3 className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Categories</p>
              <p className="text-2xl font-bold text-purple-600">4</p>
            </div>
            <Target className="w-8 h-8 text-purple-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Usage Today</p>
              <p className="text-2xl font-bold text-orange-600">12</p>
            </div>
            <TrendingUp className="w-8 h-8 text-orange-500" />
          </div>
        </div>
      </div>

      {/* Active Tools */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Active Tools
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enabledTools.map((tool) => (
            <div
              key={tool.id}
              className="bg-white rounded-xl p-6 shadow-sm border border-green-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-green-100 text-green-600 rounded-lg">
                    {tool.icon}
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">{tool.name}</h4>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${categories[tool.category].color}`}
                    >
                      {categories[tool.category].name}
                    </span>
                  </div>
                </div>
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              </div>
              <p className="text-sm text-gray-600 mb-4">{tool.description}</p>
              <button className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium">
                Configure
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Available Tools */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Available Tools
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {disabledTools.map((tool) => (
            <div
              key={tool.id}
              className="bg-white rounded-xl p-6 shadow-sm border"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-gray-100 text-gray-600 rounded-lg">
                    {tool.icon}
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">{tool.name}</h4>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${categories[tool.category].color}`}
                    >
                      {categories[tool.category].name}
                    </span>
                  </div>
                </div>
                <div className="w-3 h-3 bg-gray-300 rounded-full"></div>
              </div>
              <p className="text-sm text-gray-600 mb-4">{tool.description}</p>
              <button className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium">
                Enable Tool
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Tool Categories */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Tool Categories
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(categories).map(([key, category]) => {
            const categoryTools = tools.filter((tool) => tool.category === key);
            const enabledCount = categoryTools.filter(
              (tool) => tool.isEnabled,
            ).length;

            return (
              <div
                key={key}
                className="bg-white rounded-xl p-6 shadow-sm border"
              >
                <div className="flex items-center space-x-3 mb-3">
                  <div className={`p-2 rounded-lg ${category.color}`}>
                    {key === "analytics" && <BarChart3 className="w-5 h-5" />}
                    {key === "content" && <Palette className="w-5 h-5" />}
                    {key === "automation" && <Zap className="w-5 h-5" />}
                    {key === "engagement" && <Users className="w-5 h-5" />}
                  </div>
                  <h4 className="font-semibold text-gray-900">
                    {category.name}
                  </h4>
                </div>
                <p className="text-sm text-gray-600 mb-3">
                  {enabledCount} of {categoryTools.length} tools enabled
                </p>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${(enabledCount / categoryTools.length) * 100}%`,
                    }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
