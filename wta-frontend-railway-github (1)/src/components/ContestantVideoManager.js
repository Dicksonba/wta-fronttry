import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { Video, Upload, RotateCcw, Check, Play, Clock } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ContestantVideoManager = ({ tournamentId, currentRound, onVideoUpdated }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [videoData, setVideoData] = useState(null);
  const [showDialog, setShowDialog] = useState(false);
  const [videoChoice, setVideoChoice] = useState('previous'); // 'previous', 'upload', 'url'
  const [videoFile, setVideoFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState('');

  useEffect(() => {
    if (user && tournamentId) {
      fetchVideoData();
    }
  }, [user, tournamentId]);

  const fetchVideoData = async () => {
    try {
      const response = await axios.get(`${API}/tournaments/${tournamentId}/my-video`);
      setVideoData(response.data);
    } catch (error) {
      // User might not be a contestant
      console.log('Not a contestant or error fetching video data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const formData = new FormData();
      
      if (videoChoice === 'previous') {
        formData.append('use_previous', 'true');
      } else if (videoChoice === 'upload' && videoFile) {
        formData.append('video', videoFile);
        formData.append('use_previous', 'false');
      } else if (videoChoice === 'url' && videoUrl) {
        formData.append('video_url', videoUrl);
        formData.append('use_previous', 'false');
      } else {
        toast.error('Please select a video option');
        setSaving(false);
        return;
      }

      const response = await axios.post(
        `${API}/tournaments/${tournamentId}/set-video`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      toast.success('Video updated successfully!');
      setShowDialog(false);
      fetchVideoData();
      if (onVideoUpdated) onVideoUpdated();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update video');
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (100MB max)
      if (file.size > 100 * 1024 * 1024) {
        toast.error('Video file is too large. Maximum size is 100MB');
        return;
      }
      // Validate file type
      const allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'];
      if (!allowedTypes.includes(file.type)) {
        toast.error('Invalid video format. Allowed: MP4, WebM, MOV, AVI');
        return;
      }
      setVideoFile(file);
      setVideoChoice('upload');
    }
  };

  if (loading) {
    return null;
  }

  if (!videoData) {
    return null; // User is not a contestant
  }

  const hasPreviousVideo = videoData.previous_video?.video_url;
  const hasCurrentVideo = videoData.current_video_url;

  return (
    <Card className="mb-4 border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="pb-3">
        <CardTitle className="font-unbounded text-lg flex items-center gap-2">
          <Video className="w-5 h-5 text-primary" />
          Your Competition Video
        </CardTitle>
        <CardDescription>
          {hasCurrentVideo 
            ? "You have a video set for this round" 
            : "Set your video for this round's battles"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Current Video Status */}
        {hasCurrentVideo ? (
          <div className="flex items-center justify-between mb-4 p-3 bg-muted/30 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary/20 rounded-lg flex items-center justify-center">
                <Play className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="font-medium">Video Ready</p>
                <p className="text-sm text-muted-foreground">Round {videoData.current_round}</p>
              </div>
            </div>
            <Badge className="bg-green-500/20 text-green-500 border-green-500/30">
              <Check className="w-3 h-3 mr-1" />
              Set
            </Badge>
          </div>
        ) : (
          <div className="flex items-center justify-between mb-4 p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-500" />
              </div>
              <div>
                <p className="font-medium text-yellow-500">No Video Set</p>
                <p className="text-sm text-muted-foreground">Upload or select a video for this round</p>
              </div>
            </div>
          </div>
        )}

        {/* Video History */}
        {videoData.video_history && videoData.video_history.length > 0 && (
          <div className="mb-4">
            <p className="text-sm text-muted-foreground mb-2">Previous Rounds:</p>
            <div className="flex flex-wrap gap-2">
              {videoData.video_history.map((v, idx) => (
                <Badge key={idx} variant="outline" className="text-xs">
                  Round {v.round}: {v.source === 'new_upload' ? 'New Video' : v.source === 'previous_round' ? 'Reused' : 'URL'}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Action Button */}
        {videoData.can_change_video && (
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogTrigger asChild>
              <Button className="w-full gap-2" data-testid="manage-video-btn">
                {hasCurrentVideo ? (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    Change Video
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Set Video
                  </>
                )}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg bg-card">
              <DialogHeader>
                <DialogTitle className="font-unbounded">Set Your Competition Video</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4 py-4">
                <RadioGroup value={videoChoice} onValueChange={setVideoChoice}>
                  {/* Option 1: Use Previous Video */}
                  {hasPreviousVideo && (
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border transition-colors ${
                      videoChoice === 'previous' ? 'border-primary bg-primary/5' : 'border-border'
                    }`}>
                      <RadioGroupItem value="previous" id="previous" />
                      <Label htmlFor="previous" className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-2">
                          <RotateCcw className="w-4 h-4 text-primary" />
                          <span className="font-medium">Use Previous Video</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Reuse your video from the last round
                        </p>
                      </Label>
                    </div>
                  )}

                  {/* Option 2: Upload New Video */}
                  <div className={`flex items-start space-x-3 p-4 rounded-lg border transition-colors ${
                    videoChoice === 'upload' ? 'border-primary bg-primary/5' : 'border-border'
                  }`}>
                    <RadioGroupItem value="upload" id="upload" className="mt-1" />
                    <Label htmlFor="upload" className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2">
                        <Upload className="w-4 h-4 text-primary" />
                        <span className="font-medium">Upload New Video</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Upload a fresh video for this round
                      </p>
                      {videoChoice === 'upload' && (
                        <div className="mt-3">
                          <Input
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime,video/x-msvideo"
                            onChange={handleFileChange}
                            className="cursor-pointer"
                            data-testid="video-file-input"
                          />
                          {videoFile && (
                            <p className="text-xs text-green-500 mt-1">
                              Selected: {videoFile.name}
                            </p>
                          )}
                        </div>
                      )}
                    </Label>
                  </div>

                  {/* Option 3: External URL */}
                  <div className={`flex items-start space-x-3 p-4 rounded-lg border transition-colors ${
                    videoChoice === 'url' ? 'border-primary bg-primary/5' : 'border-border'
                  }`}>
                    <RadioGroupItem value="url" id="url" className="mt-1" />
                    <Label htmlFor="url" className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2">
                        <Video className="w-4 h-4 text-primary" />
                        <span className="font-medium">Enter Video URL</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Use a video hosted elsewhere (YouTube, etc.)
                      </p>
                      {videoChoice === 'url' && (
                        <div className="mt-3">
                          <Input
                            type="url"
                            placeholder="https://..."
                            value={videoUrl}
                            onChange={(e) => setVideoUrl(e.target.value)}
                            data-testid="video-url-input"
                          />
                        </div>
                      )}
                    </Label>
                  </div>
                </RadioGroup>

                <Button
                  onClick={handleSubmit}
                  disabled={saving || (videoChoice === 'upload' && !videoFile) || (videoChoice === 'url' && !videoUrl)}
                  className="w-full gap-2"
                  data-testid="submit-video-btn"
                >
                  {saving ? 'Saving...' : 'Save Video Choice'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </CardContent>
    </Card>
  );
};

export default ContestantVideoManager;
