"use client";

import { useState } from "react";
import { MediaUpload } from "./MediaUpload";
import { ToolsSection } from "./ToolsSection";
import { SchedulingPanel } from "./SchedulingPanel";
import { MetricsDashboard } from "./MetricsDashboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Upload,
  Calendar,
  BarChart3,
  Wrench,
  Plus,
  Image,
  Video,
  Clock,
  TrendingUp,
} from "lucide-react";

interface DashboardProps {
  user: { handle: string; did: string } | null;
}

export function Dashboard({ user }: DashboardProps) {
  const [activeTab, setActiveTab] = useState("upload");

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome back, @{user?.handle}!
        </h1>
        <p className="text-gray-600">
          Manage your Bluesky content, schedule posts, and track your
          performance.
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 bg-white shadow-sm">
          <TabsTrigger
            value="upload"
            className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm"
          >
            <Upload className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Upload & Post</span>
            <span className="sm:hidden">Post</span>
          </TabsTrigger>
          <TabsTrigger
            value="schedule"
            className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm"
          >
            <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Schedule</span>
            <span className="sm:hidden">Schedule</span>
          </TabsTrigger>
          <TabsTrigger
            value="tools"
            className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm"
          >
            <Wrench className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Tools</span>
            <span className="sm:hidden">Tools</span>
          </TabsTrigger>
          <TabsTrigger
            value="metrics"
            className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm"
          >
            <BarChart3 className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Analytics</span>
            <span className="sm:hidden">Stats</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <MediaUpload handle={user?.handle} />
            </div>
            <div className="space-y-4">
              <div className="bg-white rounded-xl p-6 shadow-sm border">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                  <Plus className="w-5 h-5 mr-2 text-blue-600" />
                  Quick Actions
                </h3>
                <div className="space-y-3">
                  <button className="w-full flex items-center space-x-3 p-3 text-left hover:bg-gray-50 rounded-lg transition-colors">
                    <Image className="w-5 h-5 text-green-600" />
                    <span className="text-sm font-medium">Upload Image</span>
                  </button>
                  <button className="w-full flex items-center space-x-3 p-3 text-left hover:bg-gray-50 rounded-lg transition-colors">
                    <Video className="w-5 h-5 text-purple-600" />
                    <span className="text-sm font-medium">Upload Video</span>
                  </button>
                  <button className="w-full flex items-center space-x-3 p-3 text-left hover:bg-gray-50 rounded-lg transition-colors">
                    <Clock className="w-5 h-5 text-orange-600" />
                    <span className="text-sm font-medium">Schedule Post</span>
                  </button>
                </div>
              </div>

              {/* Removed seeded Recent Activity; live analytics available in Metrics tab */}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="schedule">
          <SchedulingPanel handle={user?.handle} />
        </TabsContent>

        <TabsContent value="tools">
          <ToolsSection />
        </TabsContent>

        <TabsContent value="metrics">
          <MetricsDashboard handle={user?.handle} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
