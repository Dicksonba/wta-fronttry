import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Skeleton } from '../components/ui/skeleton';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import { Trophy, Users, Heart, Video, Wallet, Settings, Play, Camera, X, Check, Gift, UserPlus, MessageCircle, Image } from 'lucide-react';
import GifterBadge, { GifterBadgeShowcase, DiamondBadge } from '../components/GifterBadge';
import FollowButton from '../components/FollowButton';
import UserGallery from '../components/UserGallery';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ProfilePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshUser, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editForm, setEditForm] = useState({ display_name: '', avatar_url: '' });
  const [saving, setSaving] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [showFollowersDialog, setShowFollowersDialog] = useState(false);
  const [showFollowingDialog, setShowFollowingDialog] = useState(false);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const fileInputRef = useRef(null);

  const profileId = id || user?.id;

  useEffect(() => {
    // Wait for auth to finish loading before redirecting
    if (authLoading) return;
    
    if (profileId) {
      fetchProfile();
    } else if (!id) {
      // Only redirect to auth if viewing own profile and not logged in
      navigate('/auth?redirect=/profile');
    }
  }, [profileId, authLoading]);

  // Check follow status when viewing another user's profile
  useEffect(() => {
    if (user && profileId && user.id !== profileId) {
      checkFollowStatus();
    }
  }, [user, profileId]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API}/users/${profileId}`);
      setProfile(response.data);
      setEditForm({
        display_name: response.data.display_name || '',
        avatar_url: response.data.avatar_url || ''
      });
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkFollowStatus = async () => {
    try {
      const response = await axios.get(`${API}/users/${profileId}/follow-status`);
      setIsFollowing(response.data.is_following);
    } catch (error) {
      // Not logged in or error - ignore
    }
  };

  const fetchFollowers = async () => {
    try {
      const response = await axios.get(`${API}/users/${profileId}/followers?limit=50`);
      setFollowers(response.data.followers);
    } catch (error) {
      console.error('Failed to fetch followers:', error);
    }
  };

  const fetchFollowing = async () => {
    try {
      const response = await axios.get(`${API}/users/${profileId}/following?limit=50`);
      setFollowing(response.data.following);
    } catch (error) {
      console.error('Failed to fetch following:', error);
    }
  };

  const handleFollowChange = (nowFollowing) => {
    setIsFollowing(nowFollowing);
    // Update local profile counts
    setProfile(prev => ({
      ...prev,
      followers_count: prev.followers_count + (nowFollowing ? 1 : -1)
    }));
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      // If avatar is a file (base64), upload it first
      if (editForm.avatar_url?.startsWith('data:')) {
        // Convert base64 to blob
        const response = await fetch(editForm.avatar_url);
        const blob = await response.blob();
        const formData = new FormData();
        formData.append('file', blob, 'avatar.jpg');
        
        const uploadResponse = await axios.post(`${API}/upload/avatar`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        // Update with the server URL
        editForm.avatar_url = uploadResponse.data.avatar_url;
      }

      const params = new URLSearchParams();
      if (editForm.display_name) params.append('display_name', editForm.display_name);
      if (editForm.avatar_url && !editForm.avatar_url.startsWith('data:')) {
        params.append('avatar_url', editForm.avatar_url);
      }
      
      if (params.toString()) {
        await axios.put(`${API}/users/me?${params.toString()}`);
      }
      
      toast.success('Profile updated successfully!');
      setShowEditDialog(false);
      await refreshUser();
      fetchProfile();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    // Convert to base64 data URL for preview and storage
    const reader = new FileReader();
    reader.onloadend = () => {
      setEditForm(prev => ({ ...prev, avatar_url: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const isOwnProfile = user?.id === profileId;

  if (authLoading || loading) {
    return (
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <Skeleton className="h-48 w-full rounded-xl mb-6" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="px-4 md:px-8 py-16 text-center">
        <h1 className="font-unbounded text-2xl mb-4">Profile not found</h1>
        <Button onClick={() => navigate('/')}>Go Home</Button>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-8 py-8" data-testid="profile-page">
      <div className="max-w-4xl mx-auto">
        {/* Profile Header */}
        <Card className="mb-6 overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-neon-violet via-primary to-neon-cyan" />
          <CardContent className="p-6 -mt-12">
            <div className="flex flex-col md:flex-row md:items-end gap-4">
              <div className="relative">
                <Avatar className="w-24 h-24 border-4 border-background">
                  <AvatarImage src={profile.avatar_url} />
                  <AvatarFallback className="text-3xl bg-primary text-primary-foreground">
                    {profile.display_name?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                {isOwnProfile && (
                  <Button
                    size="icon"
                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full"
                    onClick={() => setShowEditDialog(true)}
                    data-testid="edit-avatar-btn"
                  >
                    <Camera className="w-4 h-4" />
                  </Button>
                )}
              </div>
              
              <div className="flex-1">
                <h1 className="font-unbounded font-bold text-2xl mb-1">{profile.display_name}</h1>
                <p className="text-muted-foreground">@{profile.username}</p>
                {/* Follower/Following Stats */}
                <div className="flex gap-4 mt-2">
                  <button 
                    onClick={() => { fetchFollowers(); setShowFollowersDialog(true); }}
                    className="text-sm hover:underline"
                    data-testid="followers-count"
                  >
                    <span className="font-bold">{profile.followers_count || 0}</span>
                    <span className="text-muted-foreground ml-1">Followers</span>
                  </button>
                  <button 
                    onClick={() => { fetchFollowing(); setShowFollowingDialog(true); }}
                    className="text-sm hover:underline"
                    data-testid="following-count"
                  >
                    <span className="font-bold">{profile.following_count || 0}</span>
                    <span className="text-muted-foreground ml-1">Following</span>
                  </button>
                </div>
              </div>

              {/* Follow and Message Buttons for other users' profiles */}
              {!isOwnProfile && user && (
                <div className="flex gap-2">
                  <FollowButton
                    userId={profileId}
                    initialFollowing={isFollowing}
                    onFollowChange={handleFollowChange}
                    size="default"
                  />
                  <Button 
                    variant="outline" 
                    className="gap-2"
                    onClick={() => navigate(`/messages?start=${profileId}`)}
                    data-testid="message-user-btn"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Message
                  </Button>
                </div>
              )}

              {isOwnProfile && (
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => navigate('/wallet')} className="gap-2">
                    <Wallet className="w-4 h-4" />
                    Wallet
                  </Button>
                  <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="gap-2" data-testid="edit-profile-btn">
                        <Settings className="w-4 h-4" />
                        Edit Profile
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md bg-card">
                      <DialogHeader>
                        <DialogTitle className="font-unbounded">Edit Profile</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-6 py-4">
                        {/* Avatar Upload */}
                        <div className="flex flex-col items-center gap-4">
                          <div className="relative">
                            <Avatar className="w-24 h-24 border-4 border-border">
                              <AvatarImage src={editForm.avatar_url} />
                              <AvatarFallback className="text-3xl bg-primary text-primary-foreground">
                                {editForm.display_name?.charAt(0)?.toUpperCase() || profile.display_name?.charAt(0)?.toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <input
                              type="file"
                              ref={fileInputRef}
                              className="hidden"
                              accept="image/*"
                              onChange={handleFileSelect}
                            />
                            <Button
                              size="icon"
                              className="absolute bottom-0 right-0 w-8 h-8 rounded-full"
                              onClick={() => fileInputRef.current?.click()}
                              data-testid="upload-avatar-btn"
                            >
                              <Camera className="w-4 h-4" />
                            </Button>
                          </div>
                          <p className="text-sm text-muted-foreground">Click camera to upload photo</p>
                        </div>

                        {/* Or enter URL */}
                        <div className="space-y-2">
                          <Label htmlFor="avatar_url">Or enter image URL</Label>
                          <Input
                            id="avatar_url"
                            type="url"
                            placeholder="https://example.com/avatar.jpg"
                            value={editForm.avatar_url?.startsWith('data:') ? '' : editForm.avatar_url}
                            onChange={(e) => setEditForm(prev => ({ ...prev, avatar_url: e.target.value }))}
                            data-testid="avatar-url-input"
                          />
                        </div>

                        {/* Display Name */}
                        <div className="space-y-2">
                          <Label htmlFor="display_name">Display Name</Label>
                          <Input
                            id="display_name"
                            placeholder="Your display name"
                            value={editForm.display_name}
                            onChange={(e) => setEditForm(prev => ({ ...prev, display_name: e.target.value }))}
                            data-testid="display-name-input"
                          />
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3 pt-4">
                          <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => setShowEditDialog(false)}
                          >
                            Cancel
                          </Button>
                          <Button
                            className="flex-1 glow-primary gap-2"
                            onClick={handleSaveProfile}
                            disabled={saving}
                            data-testid="save-profile-btn"
                          >
                            {saving ? 'Saving...' : (
                              <>
                                <Check className="w-4 h-4" />
                                Save Changes
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <Heart className="w-6 h-6 mx-auto mb-2 text-accent" />
              <p className="font-unbounded font-bold text-2xl">{profile.total_votes_received || 0}</p>
              <p className="text-sm text-muted-foreground">Votes Received</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <Trophy className="w-6 h-6 mx-auto mb-2 text-yellow-500" />
              <p className="font-unbounded font-bold text-2xl">{profile.total_wins || 0}</p>
              <p className="text-sm text-muted-foreground">Wins</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <Video className="w-6 h-6 mx-auto mb-2 text-primary" />
              <p className="font-unbounded font-bold text-2xl">{profile.competitions?.length || 0}</p>
              <p className="text-sm text-muted-foreground">Videos</p>
            </CardContent>
          </Card>
          
          {isOwnProfile && (
            <Card>
              <CardContent className="p-4 text-center">
                <Wallet className="w-6 h-6 mx-auto mb-2 text-neon-cyan" />
                <p className="font-unbounded font-bold text-2xl">{profile.wallet_balance?.toLocaleString() || 0}</p>
                <p className="text-sm text-muted-foreground">Coins</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Gifter Badge Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="font-unbounded flex items-center gap-2">
              <Gift className="w-5 h-5 text-primary" />
              Gifter Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row items-center gap-6">
              {/* Current Badge */}
              <div className="flex flex-col items-center gap-3">
                <DiamondBadge badge={profile.gifter_badge} size="large" />
                <GifterBadge badge={profile.gifter_badge} showProgress={true} size="large" />
              </div>
              
              {/* Stats */}
              <div className="flex-1 grid grid-cols-2 gap-4">
                <div className="text-center p-4 rounded-lg bg-muted/30">
                  <p className="font-unbounded font-bold text-2xl text-primary">
                    {profile.total_gifts_given || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Gifts Given</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-muted/30">
                  <p className="font-unbounded font-bold text-2xl text-accent">
                    {profile.total_gifts_received || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Gifts Received</p>
                </div>
              </div>
            </div>
            
            {/* Badge Showcase */}
            {isOwnProfile && (
              <div className="mt-6 pt-6 border-t border-border">
                <p className="text-sm text-muted-foreground mb-4 text-center">
                  Send gifts to level up your badge! Here's your path to Royal Diamond:
                </p>
                <GifterBadgeShowcase currentTier={profile.gifter_badge?.tier} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="gallery" className="w-full">
          <TabsList className="w-full justify-start mb-6">
            <TabsTrigger value="gallery" className="gap-2">
              <Image className="w-4 h-4" />
              Gallery
            </TabsTrigger>
            <TabsTrigger value="videos" className="gap-2">
              <Video className="w-4 h-4" />
              Competition Videos
            </TabsTrigger>
            <TabsTrigger value="achievements" className="gap-2">
              <Trophy className="w-4 h-4" />
              Achievements
            </TabsTrigger>
          </TabsList>

          <TabsContent value="gallery">
            <UserGallery userId={profileId} isOwnProfile={isOwnProfile} />
          </TabsContent>

          <TabsContent value="videos">
            {profile.competitions?.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-border rounded-xl">
                <Video className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="font-semibold mb-2">No videos yet</h3>
                {isOwnProfile && (
                  <Button onClick={() => navigate('/upload')} className="mt-4">
                    Upload your first video
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {profile.competitions?.map((comp) => (
                  <Card key={comp.id} className="overflow-hidden group cursor-pointer">
                    <div className="relative aspect-video bg-muted">
                      {comp.thumbnail_url ? (
                        <img src={comp.thumbnail_url} alt={comp.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
                          <Play className="w-12 h-12 text-muted-foreground" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <Play className="w-12 h-12 text-white" />
                      </div>
                      <Badge className="absolute top-2 right-2 bg-background/80">
                        {comp.category_name}
                      </Badge>
                    </div>
                    <CardContent className="p-3">
                      <h4 className="font-semibold line-clamp-1">{comp.title}</h4>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                        <span className="flex items-center gap-1">
                          <Heart className="w-3 h-3" />
                          {comp.vote_count}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="achievements">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {profile.is_contestant && (
                <Card className="bg-gradient-to-br from-primary/10 to-transparent">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                      <Users className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold">Verified Contestant</h4>
                      <p className="text-sm text-muted-foreground">Registered for tournaments</p>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {profile.total_wins > 0 && (
                <Card className="bg-gradient-to-br from-yellow-500/10 to-transparent">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-yellow-500/20 flex items-center justify-center">
                      <Trophy className="w-6 h-6 text-yellow-500" />
                    </div>
                    <div>
                      <h4 className="font-semibold">Battle Champion</h4>
                      <p className="text-sm text-muted-foreground">{profile.total_wins} battle wins</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {profile.total_votes_received >= 100 && (
                <Card className="bg-gradient-to-br from-accent/10 to-transparent">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center">
                      <Heart className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <h4 className="font-semibold">Fan Favorite</h4>
                      <p className="text-sm text-muted-foreground">100+ votes received</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Followers Dialog */}
      <Dialog open={showFollowersDialog} onOpenChange={setShowFollowersDialog}>
        <DialogContent className="sm:max-w-md bg-card">
          <DialogHeader>
            <DialogTitle className="font-unbounded">Followers</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {followers.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No followers yet</p>
            ) : (
              followers.map((follower) => (
                <div 
                  key={follower.id} 
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => { setShowFollowersDialog(false); navigate(`/profile/${follower.id}`); }}
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={follower.avatar_url} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {follower.display_name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{follower.display_name}</p>
                      <p className="text-sm text-muted-foreground">@{follower.username}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Following Dialog */}
      <Dialog open={showFollowingDialog} onOpenChange={setShowFollowingDialog}>
        <DialogContent className="sm:max-w-md bg-card">
          <DialogHeader>
            <DialogTitle className="font-unbounded">Following</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {following.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Not following anyone yet</p>
            ) : (
              following.map((followed) => (
                <div 
                  key={followed.id} 
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => { setShowFollowingDialog(false); navigate(`/profile/${followed.id}`); }}
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={followed.avatar_url} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {followed.display_name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{followed.display_name}</p>
                      <p className="text-sm text-muted-foreground">@{followed.username}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProfilePage;
