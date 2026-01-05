import { useState, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ImagePlus, X, Upload, Video, Link2, Plus, Play, Youtube, Loader2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SimpleMediaUploadProps {
  images: string[];
  videos: string[];
  onImagesChange: (images: string[]) => void;
  onVideosChange: (videos: string[]) => void;
  maxImages?: number;
  maxVideos?: number;
}

function parseVideoUrl(url: string): { platform: 'youtube' | 'vimeo' | 'other'; videoId: string | null; embedUrl: string | null; thumbnail: string | null } {
  const youtubeRegex = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const vimeoRegex = /(?:vimeo\.com\/)(\d+)/;
  
  const youtubeMatch = url.match(youtubeRegex);
  if (youtubeMatch) {
    return {
      platform: 'youtube',
      videoId: youtubeMatch[1],
      embedUrl: `https://www.youtube.com/embed/${youtubeMatch[1]}`,
      thumbnail: `https://img.youtube.com/vi/${youtubeMatch[1]}/mqdefault.jpg`
    };
  }
  
  const vimeoMatch = url.match(vimeoRegex);
  if (vimeoMatch) {
    return {
      platform: 'vimeo',
      videoId: vimeoMatch[1],
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      thumbnail: null
    };
  }
  
  return { platform: 'other', videoId: null, embedUrl: null, thumbnail: null };
}

export function SimpleMediaUpload({ 
  images, 
  videos, 
  onImagesChange, 
  onVideosChange,
  maxImages = 10,
  maxVideos = 5
}: SimpleMediaUploadProps) {
  const { toast } = useToast();
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('photos');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    const remainingSlots = maxImages - images.length;
    if (remainingSlots <= 0) {
      toast({
        title: 'Maximum images reached',
        description: `You can only upload ${maxImages} images.`,
        variant: 'destructive',
      });
      return;
    }

    setIsUploading(true);
    const newImages: string[] = [];

    for (let i = 0; i < Math.min(files.length, remainingSlots); i++) {
      const file = files[i];
      
      if (!file.type.startsWith('image/')) {
        toast({
          title: 'Invalid file type',
          description: `${file.name} is not an image file.`,
          variant: 'destructive',
        });
        continue;
      }

      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: 'File too large',
          description: `${file.name} exceeds 10MB limit.`,
          variant: 'destructive',
        });
        continue;
      }

      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('type', 'image');

        const response = await fetch('/api/upload/equipment-image', {
          method: 'POST',
          credentials: 'include',
          body: formData,
        });

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const result = await response.json();
        newImages.push(result.url);
      } catch (error) {
        toast({
          title: 'Upload failed',
          description: `Failed to upload ${file.name}. Please try again.`,
          variant: 'destructive',
        });
      }
    }

    if (newImages.length > 0) {
      onImagesChange([...images, ...newImages]);
      toast({
        title: 'Images uploaded',
        description: `${newImages.length} image(s) uploaded successfully.`,
      });
    }

    setIsUploading(false);
  }, [images, maxImages, onImagesChange, toast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleFileUpload(e.dataTransfer.files);
  }, [handleFileUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const addImageUrl = () => {
    if (!imageUrl.trim()) return;
    
    if (images.length >= maxImages) {
      toast({
        title: 'Maximum images reached',
        description: `You can only add ${maxImages} images.`,
        variant: 'destructive',
      });
      return;
    }

    if (images.includes(imageUrl.trim())) {
      toast({
        title: 'Duplicate image',
        description: 'This image URL has already been added.',
        variant: 'destructive',
      });
      return;
    }

    onImagesChange([...images, imageUrl.trim()]);
    setImageUrl('');
    toast({ title: 'Image added' });
  };

  const removeImage = (url: string) => {
    onImagesChange(images.filter(img => img !== url));
  };

  const addVideoUrl = () => {
    if (!videoUrl.trim()) return;
    
    const parsed = parseVideoUrl(videoUrl.trim());
    
    if (parsed.platform === 'other') {
      toast({
        title: 'Invalid video URL',
        description: 'Please enter a valid YouTube or Vimeo URL.',
        variant: 'destructive',
      });
      return;
    }

    if (videos.length >= maxVideos) {
      toast({
        title: 'Maximum videos reached',
        description: `You can only add ${maxVideos} videos.`,
        variant: 'destructive',
      });
      return;
    }

    if (videos.includes(parsed.embedUrl!)) {
      toast({
        title: 'Duplicate video',
        description: 'This video has already been added.',
        variant: 'destructive',
      });
      return;
    }

    onVideosChange([...videos, parsed.embedUrl!]);
    setVideoUrl('');
    toast({ 
      title: 'Video added',
      description: `${parsed.platform === 'youtube' ? 'YouTube' : 'Vimeo'} video added successfully.`
    });
  };

  const removeVideo = (url: string) => {
    onVideosChange(videos.filter(vid => vid !== url));
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="photos" className="gap-2" data-testid="tab-photos">
              <ImagePlus className="w-4 h-4" />
              Photos ({images.length}/{maxImages})
            </TabsTrigger>
            <TabsTrigger value="videos" className="gap-2" data-testid="tab-videos">
              <Video className="w-4 h-4" />
              Videos ({videos.length}/{maxVideos})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="photos" className="space-y-4">
            <div
              className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/50 transition-colors"
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => fileInputRef.current?.click()}
              data-testid="dropzone-images"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files)}
                data-testid="input-file-upload"
              />
              {isUploading ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="w-10 h-10 text-primary animate-spin" />
                  <p className="text-sm text-muted-foreground">Uploading...</p>
                </div>
              ) : (
                <>
                  <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-medium">Drag & drop images here</p>
                  <p className="text-xs text-muted-foreground mt-1">or click to browse (max 10MB per image)</p>
                </>
              )}
            </div>

            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Link2 className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Or paste image URL..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addImageUrl())}
                  className="pl-10"
                  data-testid="input-image-url"
                />
              </div>
              <Button 
                type="button" 
                onClick={addImageUrl} 
                disabled={!imageUrl.trim()}
                data-testid="button-add-image-url"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {images.map((url, index) => (
                  <div key={url} className="relative group aspect-square rounded-lg overflow-hidden bg-muted">
                    <img
                      src={url}
                      alt={`Image ${index + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/placeholder-image.svg';
                      }}
                    />
                    {index === 0 && (
                      <Badge className="absolute top-2 left-2 bg-primary text-xs">
                        Main Photo
                      </Badge>
                    )}
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeImage(url)}
                      data-testid={`button-remove-image-${index}`}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="videos" className="space-y-4">
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <Youtube className="w-10 h-10 text-red-500 mx-auto mb-2" />
              <p className="text-sm font-medium">Add YouTube or Vimeo Videos</p>
              <p className="text-xs text-muted-foreground mt-1">
                Paste a video URL to embed it in your listing
              </p>
            </div>

            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Video className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Paste YouTube or Vimeo URL..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addVideoUrl())}
                  className="pl-10"
                  data-testid="input-video-url"
                />
              </div>
              <Button 
                type="button" 
                onClick={addVideoUrl} 
                disabled={!videoUrl.trim()}
                data-testid="button-add-video-url"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            </div>

            {videos.length > 0 && (
              <div className="space-y-3">
                {videos.map((url, index) => {
                  const isYouTube = url.includes('youtube.com');
                  const videoId = isYouTube 
                    ? url.split('/embed/')[1] 
                    : url.split('/video/')[1];
                  
                  return (
                    <div key={url} className="relative group rounded-lg overflow-hidden bg-muted">
                      <div className="aspect-video">
                        <iframe
                          src={url}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          title={`Video ${index + 1}`}
                        />
                      </div>
                      <div className="absolute top-2 left-2 flex gap-2">
                        <Badge className={isYouTube ? 'bg-red-600' : 'bg-blue-500'}>
                          {isYouTube ? (
                            <><Youtube className="w-3 h-3 mr-1" /> YouTube</>
                          ) : (
                            <><Play className="w-3 h-3 mr-1" /> Vimeo</>
                          )}
                        </Badge>
                      </div>
                      <Button
                        type="button"
                        size="icon"
                        variant="destructive"
                        className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => removeVideo(url)}
                        data-testid={`button-remove-video-${index}`}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
