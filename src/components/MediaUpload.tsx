"use client";

import { useState, useRef } from "react";
import {
  Upload,
  Image as ImageIcon,
  Video as VideoIcon,
  X,
  Send,
  Calendar,
  Hash,
  AtSign,
  Link,
} from "lucide-react";

export function MediaUpload({ handle }: { handle?: string }) {
  const [text, setText] = useState("");
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledTime, setScheduledTime] = useState("");
  const [resultUri, setResultUri] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function compressImage(file: File, maxBytes = 950 * 1024, maxDim = 2048): Promise<File> {
    try {
      const img = new window.Image();
      const url = URL.createObjectURL(file);
      img.src = url;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load error'));
      });
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        return file;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      let quality = 0.92;
      for (let i = 0; i < 6; i++) {
        const blob: Blob | null = await new Promise((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', quality)
        );
        if (!blob) break;
        if (blob.size <= maxBytes) {
          return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
        }
        quality = Math.max(0.4, quality - 0.08);
      }
      return file;
    } catch {
      return file;
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const accepted: File[] = [];
    for (const f of files) {
      if (f.type.startsWith('image/')) {
        const compressed = await compressImage(f);
        if (compressed.size > 950 * 1024) {
          alert('Image is too large after compression (limit ~1MB). Please choose a smaller image.');
          continue;
        }
        accepted.push(compressed);
      } else if (f.type.startsWith('video/')) {
        // Support Bluesky's accepted video formats: mp4, mov, webm, mpeg
        const supportedVideoTypes = ['video/mp4', 'video/quicktime', 'video/webm', 'video/mpeg'];
        if (!supportedVideoTypes.includes(f.type)) {
          alert('Only MP4, MOV, WebM, and MPEG videos are supported.');
          continue;
        }
        // Check file size (50MB limit for better reliability)
        if (f.size > 50 * 1024 * 1024) {
          alert('Video file is too large. Maximum size is 50MB.');
          continue;
        }
        accepted.push(f);
      }
    }
    if (accepted.length) {
      setMediaFiles((prev) => [...prev, ...accepted].slice(0, 1)); // 1 file for now
    }
  };

  const removeFile = (index: number) => {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePost = async () => {
    setIsUploading(true);
    try {
      const identifier = (handle || "").trim().replace(/^@/, "");
      if (!identifier) {
        alert("Missing handle. Please log in again.");
        setIsUploading(false);
        return;
      }

      const form = new FormData();
      form.append("handle", identifier);
      form.append("text", text);
      if (mediaFiles[0]) {
        form.append("files", mediaFiles[0]);
      }

      // Determine which endpoint to use based on scheduling
      let endpoint = "/api/post";
      if (isScheduled && scheduledTime) {
        endpoint = "/api/schedule";
        form.append("scheduledTime", scheduledTime);
      }

      const res = await fetch(endpoint, { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || (isScheduled ? "Scheduling failed" : "Post failed"));

      if (isScheduled) {
        setResultUri(null);
        setErrorMsg(null);
        alert(`Post scheduled successfully for ${new Date(scheduledTime).toLocaleString()}!`);
      } else {
        setResultUri(data.uri || null);
        setErrorMsg(null);
      }
      setText("");
      setMediaFiles([]);
      setIsScheduled(false);
      setScheduledTime("");
    } catch (e: any) {
      setErrorMsg(e?.message || "Failed to publish. Check credentials and try again.");
      setResultUri(null);
    } finally {
      setIsUploading(false);
    }
  };

  function atUriToWebUrl(uri: string, h?: string | null): string | null {
    try {
      const parts = uri.split('/');
      const rkey = parts[parts.length - 1];
      const actor = (h || '').replace(/^@/, '');
      if (!rkey || !actor) return null;
      return `https://bsky.app/profile/${actor}/post/${rkey}`;
    } catch {
      return null;
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-6">
        Create New Post
      </h2>

      <div className="space-y-6">
        {resultUri && (
          <div className="p-3 rounded-lg bg-green-50 text-green-800 text-sm border border-green-200">
            Posted successfully. {atUriToWebUrl(resultUri, handle) ? (
              <a
                className="underline"
                href={atUriToWebUrl(resultUri, handle) || undefined}
                target="_blank"
                rel="noreferrer"
              >
                View on Bluesky
              </a>
            ) : (
              <span>URI: {resultUri}</span>
            )}
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-50 text-red-800 text-sm border border-red-200">
            {errorMsg}
          </div>
        )}
        {/* Text Input */}
        <div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What's happening on Bluesky?"
            className="w-full h-32 p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            maxLength={300}
          />
          <div className="flex justify-between items-center mt-2">
            <div className="flex space-x-2">
              <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
                <Hash className="w-4 h-4" />
              </button>
              <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
                <AtSign className="w-4 h-4" />
              </button>
              <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
                <Link className="w-4 h-4" />
              </button>
            </div>
            <span className="text-sm text-gray-500">{text.length}/300</span>
          </div>
        </div>

        {/* Media Upload */}
        <div>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/mp4,video/quicktime,video/webm,video/mpeg"
              onChange={handleFileSelect}
              className="hidden"
            />
            <div className="space-y-4">
              <div className="flex justify-center space-x-4">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Add Images</span>
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center space-x-2 px-4 py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors"
                >
                  <VideoIcon className="w-4 h-4" />
                  <span>Add Video</span>
                </button>
              </div>
              <p className="text-sm text-gray-500">
                Images auto-compressed to ≤ ~1MB. Videos: MP4, MOV, WebM, MPEG (≤ 50MB, ≤ 60s).
              </p>
            </div>
          </div>

          {/* Media Preview */}
          {mediaFiles.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-4">
              {mediaFiles.map((file, index) => (
                <div key={index} className="relative group">
                  <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                    {file.type.startsWith("image/") ? (
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <video
                        src={URL.createObjectURL(file)}
                        className="w-full h-full object-cover"
                        controls
                      />
                    )}
                  </div>
                  <button
                    onClick={() => removeFile(index)}
                    className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                    {file.type.startsWith("image/") ? "Image" : "Video"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Scheduling Options */}
        <div className="border-t pt-6">
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={isScheduled}
                onChange={(e) => setIsScheduled(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">
                Schedule post
              </span>
            </label>

            {isScheduled && (
              <div className="flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-gray-500" />
                <input
                  type="datetime-local"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            )}
          </div>
        </div>

        {/* Post Button */}
        <div className="flex justify-end">
          <button
            onClick={handlePost}
            disabled={isUploading || (!text.trim() && mediaFiles.length === 0)}
            className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isUploading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Publishing...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>{isScheduled ? "Schedule Post" : "Post Now"}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
