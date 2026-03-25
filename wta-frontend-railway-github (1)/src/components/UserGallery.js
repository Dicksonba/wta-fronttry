import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { toast } from 'sonner';
import { 
  Image, Video, Heart, MessageCircle, Upload, X, Play, 
  Trash2, Send, MoreVertical, Loader2
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const UserGallery = ({ userId, isOwnProfile }) => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (userId) {
      fetchPosts();
    }
  }, [userId]);

  const fetchPosts = async () => {
    try {
      const response = await axios.get(`${API}/users/${userId}/posts`);
      setPosts(response.data.posts);
    } catch (error) {
      console.error('Failed to fetch posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    
    if (!isImage && !isVideo) {
      toast.error('Please select an image or video file');
      return;
    }

    // Validate file size
    const maxSize = isVideo ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(`File too large. Max size: ${isVideo ? '100MB' : '10MB'}`);
      return;
    }

    setSelectedFile(file);
    
    // Create preview
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      if (caption.trim()) {
        formData.append('caption', caption.trim());
      }

      const response = await axios.post(`${API}/users/posts`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setPosts(prev => [response.data, ...prev]);
      toast.success('Post uploaded!');
      handleCloseUpload();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to upload');
    } finally {
      setUploading(false);
    }
  };

  const handleCloseUpload = () => {
    setShowUploadDialog(false);
    setSelectedFile(null);
    setPreviewUrl(null);
    setCaption('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDeletePost = async (postId) => {
    if (!confirm('Delete this post?')) return;
    
    try {
      await axios.delete(`${API}/posts/${postId}`);
      setPosts(prev => prev.filter(p => p.id !== postId));
      setSelectedPost(null);
      toast.success('Post deleted');
    } catch (error) {
      toast.error('Failed to delete post');
    }
  };

  const handleLikePost = async (postId) => {
    try {
      const response = await axios.post(`${API}/posts/${postId}/like`);
      
      // Update post in list
      setPosts(prev => prev.map(p => 
        p.id === postId 
          ? { ...p, likes_count: response.data.likes_count, liked: response.data.liked }
          : p
      ));
      
      // Update selected post if open
      if (selectedPost?.id === postId) {
        setSelectedPost(prev => ({
          ...prev,
          likes_count: response.data.likes_count,
          liked: response.data.liked
        }));
      }
    } catch (error) {
      toast.error('Failed to like post');
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-3 gap-1 md:gap-2">
        {[1, 2, 3, 4, 5, 6].map(i => (
          <div key={i} className="aspect-square bg-muted animate-pulse rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div data-testid="user-gallery">
      {/* Upload Button (for own profile) */}
      {isOwnProfile && (
        <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
          <DialogTrigger asChild>
            <Button className="w-full mb-4 gap-2" data-testid="upload-post-btn">
              <Upload className="w-4 h-4" />
              Upload Photo or Video
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md bg-card">
            <DialogHeader>
              <DialogTitle className="font-unbounded">New Post</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {/* File Selection */}
              {!previewUrl ? (
                <div
                  className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="flex justify-center gap-4 mb-4">
                    <Image className="w-8 h-8 text-muted-foreground" />
                    <Video className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground">Click to select a photo or video</p>
                  <p className="text-xs text-muted-foreground mt-2">Images: 10MB max | Videos: 100MB max</p>
                </div>
              ) : (
                <div className="relative">
                  {selectedFile?.type.startsWith('video/') ? (
                    <video
                      src={previewUrl}
                      className="w-full rounded-lg max-h-64 object-contain bg-black"
                      controls
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-full rounded-lg max-h-64 object-contain"
                    />
                  )}
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl(null);
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              )}
              
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*,video/*"
                onChange={handleFileSelect}
              />
              
              {/* Caption */}
              <Textarea
                placeholder="Write a caption..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="resize-none"
                rows={3}
                data-testid="post-caption-input"
              />
              
              {/* Actions */}
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={handleCloseUpload}>
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  disabled={!selectedFile || uploading}
                  onClick={handleUpload}
                  data-testid="submit-post-btn"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    'Post'
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Posts Grid */}
      {posts.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-border rounded-xl">
          <Image className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="font-semibold mb-2">No posts yet</h3>
          {isOwnProfile && (
            <p className="text-sm text-muted-foreground">Share your first photo or video!</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1 md:gap-2">
          {posts.map(post => (
            <div
              key={post.id}
              className="aspect-square relative group cursor-pointer overflow-hidden rounded-lg bg-muted"
              onClick={() => setSelectedPost(post)}
              data-testid={`post-${post.id}`}
            >
              {post.media_type === 'video' ? (
                <>
                  <video
                    src={`${process.env.REACT_APP_BACKEND_URL}${post.media_url}`}
                    className="w-full h-full object-cover"
                    muted
                  />
                  <div className="absolute top-2 right-2">
                    <Play className="w-5 h-5 text-white drop-shadow-lg" />
                  </div>
                </>
              ) : (
                <img
                  src={`${process.env.REACT_APP_BACKEND_URL}${post.media_url}`}
                  alt={post.caption || 'Post'}
                  className="w-full h-full object-cover"
                />
              )}
              
              {/* Hover Overlay */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                <div className="flex items-center gap-1 text-white">
                  <Heart className="w-5 h-5" />
                  <span className="font-semibold">{post.likes_count}</span>
                </div>
                <div className="flex items-center gap-1 text-white">
                  <MessageCircle className="w-5 h-5" />
                  <span className="font-semibold">{post.comments_count}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Post Detail Dialog */}
      <Dialog open={!!selectedPost} onOpenChange={(open) => !open && setSelectedPost(null)}>
        <DialogContent className="sm:max-w-3xl bg-card p-0 overflow-hidden">
          {selectedPost && (
            <PostDetail
              post={selectedPost}
              isOwnProfile={isOwnProfile}
              currentUser={user}
              onLike={() => handleLikePost(selectedPost.id)}
              onDelete={() => handleDeletePost(selectedPost.id)}
              onClose={() => setSelectedPost(null)}
              onUpdate={(updatedPost) => {
                setPosts(prev => prev.map(p => p.id === updatedPost.id ? updatedPost : p));
                setSelectedPost(updatedPost);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Post Detail Component
const PostDetail = ({ post, isOwnProfile, currentUser, onLike, onDelete, onClose, onUpdate }) => {
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    fetchComments();
    checkLikeStatus();
  }, [post.id]);

  const fetchComments = async () => {
    try {
      const response = await axios.get(`${API}/posts/${post.id}/comments`);
      setComments(response.data.comments);
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    } finally {
      setLoadingComments(false);
    }
  };

  const checkLikeStatus = async () => {
    if (!currentUser) return;
    try {
      const response = await axios.get(`${API}/posts/${post.id}/like-status`);
      setLiked(response.data.liked);
    } catch (error) {
      // Not logged in
    }
  };

  const handleLike = async () => {
    if (!currentUser) {
      toast.error('Please log in to like posts');
      return;
    }
    setLiked(!liked);
    await onLike();
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !currentUser) return;
    
    setSendingComment(true);
    try {
      const response = await axios.post(`${API}/posts/${post.id}/comments`, {
        text: newComment.trim()
      });
      
      setComments(prev => [response.data, ...prev]);
      setNewComment('');
      onUpdate({ ...post, comments_count: post.comments_count + 1 });
    } catch (error) {
      toast.error('Failed to add comment');
    } finally {
      setSendingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await axios.delete(`${API}/posts/comments/${commentId}`);
      setComments(prev => prev.filter(c => c.id !== commentId));
      onUpdate({ ...post, comments_count: post.comments_count - 1 });
    } catch (error) {
      toast.error('Failed to delete comment');
    }
  };

  return (
    <div className="flex flex-col md:flex-row max-h-[80vh]">
      {/* Media */}
      <div className="md:w-1/2 bg-black flex items-center justify-center">
        {post.media_type === 'video' ? (
          <video
            src={`${process.env.REACT_APP_BACKEND_URL}${post.media_url}`}
            className="max-w-full max-h-[50vh] md:max-h-[80vh]"
            controls
            autoPlay
          />
        ) : (
          <img
            src={`${process.env.REACT_APP_BACKEND_URL}${post.media_url}`}
            alt={post.caption || 'Post'}
            className="max-w-full max-h-[50vh] md:max-h-[80vh] object-contain"
          />
        )}
      </div>
      
      {/* Details */}
      <div className="md:w-1/2 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center gap-3">
          <Avatar className="w-10 h-10">
            <AvatarImage src={post.user_avatar} />
            <AvatarFallback className="bg-primary text-primary-foreground">
              {post.user_display_name?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="font-medium">{post.user_display_name}</p>
          </div>
          {isOwnProfile && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onDelete} className="text-destructive">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Post
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        
        {/* Caption & Comments */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Caption */}
          {post.caption && (
            <div className="flex gap-3">
              <Avatar className="w-8 h-8">
                <AvatarImage src={post.user_avatar} />
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                  {post.user_display_name?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p>
                  <span className="font-medium mr-2">{post.user_display_name}</span>
                  {post.caption}
                </p>
              </div>
            </div>
          )}
          
          {/* Comments */}
          {loadingComments ? (
            <div className="text-center py-4 text-muted-foreground">Loading comments...</div>
          ) : comments.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">No comments yet</div>
          ) : (
            comments.map(comment => (
              <div key={comment.id} className="flex gap-3 group">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={comment.user_avatar} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                    {comment.user_display_name?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p>
                    <span className="font-medium mr-2">{comment.user_display_name}</span>
                    {comment.text}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(comment.created_at).toLocaleDateString()}
                  </p>
                </div>
                {currentUser?.id === comment.user_id && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="opacity-0 group-hover:opacity-100 h-6 w-6"
                    onClick={() => handleDeleteComment(comment.id)}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
        
        {/* Actions & Comment Input */}
        <div className="border-t border-border">
          {/* Like & Stats */}
          <div className="p-4 space-y-2">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLike}
                className={liked ? 'text-accent' : ''}
                data-testid="like-post-btn"
              >
                <Heart className={`w-6 h-6 ${liked ? 'fill-current' : ''}`} />
              </Button>
              <Button variant="ghost" size="icon">
                <MessageCircle className="w-6 h-6" />
              </Button>
            </div>
            <p className="font-semibold">{post.likes_count} likes</p>
            <p className="text-xs text-muted-foreground">
              {new Date(post.created_at).toLocaleDateString(undefined, { 
                year: 'numeric', month: 'long', day: 'numeric' 
              })}
            </p>
          </div>
          
          {/* Add Comment */}
          {currentUser && (
            <form onSubmit={handleAddComment} className="p-4 pt-0 flex gap-2">
              <Input
                placeholder="Add a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                disabled={sendingComment}
                data-testid="post-comment-input"
              />
              <Button 
                type="submit" 
                disabled={!newComment.trim() || sendingComment}
                size="icon"
                data-testid="submit-comment-btn"
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserGallery;
