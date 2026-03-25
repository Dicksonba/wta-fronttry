import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { toast } from 'sonner';
import { MessageCircle, Send, Trash2, ChevronDown, ChevronUp, Flame, Heart, ThumbsUp, Sparkles, Laugh, Frown } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const REACTION_ICONS = {
  fire: { icon: Flame, color: 'text-orange-500' },
  heart: { icon: Heart, color: 'text-pink-500' },
  clap: { icon: ThumbsUp, color: 'text-blue-500' },
  wow: { icon: Sparkles, color: 'text-yellow-500' },
  laugh: { icon: Laugh, color: 'text-green-500' },
  sad: { icon: Frown, color: 'text-purple-500' }
};

const CommentReactions = ({ commentId, reactions = {}, onReact }) => {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <div className="relative inline-flex items-center gap-2">
      {/* Show existing reactions */}
      {Object.entries(reactions).map(([type, count]) => {
        const ReactionIcon = REACTION_ICONS[type]?.icon;
        if (!ReactionIcon || count === 0) return null;
        return (
          <button
            key={type}
            onClick={() => onReact(type)}
            className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-muted/50 hover:bg-muted transition-colors ${REACTION_ICONS[type].color}`}
          >
            <ReactionIcon className="w-3 h-3" />
            <span>{count}</span>
          </button>
        );
      })}

      {/* Add reaction button */}
      <div className="relative">
        <button
          onClick={() => setShowPicker(!showPicker)}
          className="text-muted-foreground hover:text-foreground p-1 rounded transition-colors"
        >
          <Sparkles className="w-4 h-4" />
        </button>

        {showPicker && (
          <div className="absolute bottom-full left-0 mb-2 p-2 bg-popover border border-border rounded-lg shadow-lg flex gap-1 z-50">
            {Object.entries(REACTION_ICONS).map(([type, { icon: Icon, color }]) => (
              <button
                key={type}
                onClick={() => { onReact(type); setShowPicker(false); }}
                className={`p-2 rounded hover:bg-muted transition-colors ${color}`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const Comment = ({ comment, onDelete, onReply, onReact, currentUserId, isAdmin }) => {
  const [showReplies, setShowReplies] = useState(false);
  const [replies, setReplies] = useState([]);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [showReplyInput, setShowReplyInput] = useState(false);

  const fetchReplies = async () => {
    if (replies.length > 0) {
      setShowReplies(!showReplies);
      return;
    }

    setLoadingReplies(true);
    try {
      const response = await axios.get(`${API}/comments/${comment.id}/replies`);
      setReplies(response.data.replies);
      setShowReplies(true);
    } catch (error) {
      toast.error('Failed to load replies');
    } finally {
      setLoadingReplies(false);
    }
  };

  const handleReply = async () => {
    if (!replyText.trim()) return;
    try {
      await onReply(comment.id, replyText);
      setReplyText('');
      setShowReplyInput(false);
      // Refresh replies
      const response = await axios.get(`${API}/comments/${comment.id}/replies`);
      setReplies(response.data.replies);
      setShowReplies(true);
    } catch (error) {
      toast.error('Failed to post reply');
    }
  };

  const canDelete = currentUserId === comment.user_id || isAdmin;

  return (
    <div className="flex gap-3" data-testid={`comment-${comment.id}`}>
      <Avatar className="w-8 h-8 flex-shrink-0">
        <AvatarImage src={comment.user?.avatar_url} />
        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
          {comment.user?.display_name?.charAt(0).toUpperCase() || '?'}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="bg-muted/30 rounded-lg p-3">
          <div className="flex items-center justify-between mb-1">
            <span className="font-medium text-sm">{comment.user?.display_name}</span>
            <span className="text-xs text-muted-foreground">
              {new Date(comment.created_at).toLocaleDateString()}
            </span>
          </div>
          <p className="text-sm break-words">{comment.content}</p>
        </div>

        <div className="flex items-center gap-3 mt-2 text-sm">
          <CommentReactions
            commentId={comment.id}
            reactions={comment.reactions}
            onReact={(type) => onReact(comment.id, type)}
          />

          <button
            onClick={() => setShowReplyInput(!showReplyInput)}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Reply
          </button>

          {comment.replies_count > 0 && (
            <button
              onClick={fetchReplies}
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
            >
              {showReplies ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              {comment.replies_count} {comment.replies_count === 1 ? 'reply' : 'replies'}
            </button>
          )}

          {canDelete && (
            <button
              onClick={() => onDelete(comment.id)}
              className="text-destructive/70 hover:text-destructive transition-colors"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Reply Input */}
        {showReplyInput && (
          <div className="mt-3 flex gap-2">
            <Textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write a reply..."
              className="min-h-[60px] text-sm resize-none"
              data-testid="reply-input"
            />
            <Button
              size="sm"
              onClick={handleReply}
              disabled={!replyText.trim()}
              className="self-end"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        )}

        {/* Replies */}
        {showReplies && replies.length > 0 && (
          <div className="mt-3 space-y-3 pl-4 border-l-2 border-muted">
            {replies.map((reply) => (
              <div key={reply.id} className="flex gap-2" data-testid={`reply-${reply.id}`}>
                <Avatar className="w-6 h-6 flex-shrink-0">
                  <AvatarImage src={reply.user?.avatar_url} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                    {reply.user?.display_name?.charAt(0).toUpperCase() || '?'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="bg-muted/20 rounded-lg p-2">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-xs">{reply.user?.display_name}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(reply.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs break-words">{reply.content}</p>
                  </div>
                  <div className="mt-1">
                    <CommentReactions
                      commentId={reply.id}
                      reactions={reply.reactions}
                      onReact={(type) => onReact(reply.id, type)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const CommentsSection = ({ competitionId }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchComments();
  }, [competitionId]);

  const fetchComments = async () => {
    try {
      const response = await axios.get(`${API}/competitions/${competitionId}/comments`);
      setComments(response.data.comments);
      setTotal(response.data.total);
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePost = async () => {
    if (!commentText.trim() || !user) return;

    setPosting(true);
    try {
      const response = await axios.post(`${API}/competitions/${competitionId}/comments`, {
        content: commentText
      });
      setComments([response.data, ...comments]);
      setCommentText('');
      setTotal(total + 1);
      toast.success('Comment posted!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to post comment');
    } finally {
      setPosting(false);
    }
  };

  const handleReply = async (parentId, content) => {
    if (!user) return;
    await axios.post(`${API}/competitions/${competitionId}/comments`, {
      content,
      parent_id: parentId
    });
    fetchComments();
  };

  const handleDelete = async (commentId) => {
    try {
      await axios.delete(`${API}/comments/${commentId}`);
      setComments(comments.filter(c => c.id !== commentId));
      setTotal(total - 1);
      toast.success('Comment deleted');
    } catch (error) {
      toast.error('Failed to delete comment');
    }
  };

  const handleReact = async (commentId, reactionType) => {
    if (!user) {
      toast.error('Please login to react');
      return;
    }
    try {
      await axios.post(`${API}/comments/${commentId}/reactions`, {
        reaction_type: reactionType
      });
      fetchComments();
    } catch (error) {
      toast.error('Failed to add reaction');
    }
  };

  return (
    <div className="space-y-4" data-testid="comments-section">
      <div className="flex items-center gap-2">
        <MessageCircle className="w-5 h-5" />
        <h3 className="font-semibold">Comments ({total})</h3>
      </div>

      {/* Comment Input */}
      {user ? (
        <div className="flex gap-3">
          <Avatar className="w-8 h-8 flex-shrink-0">
            <AvatarImage src={user.avatar_url} />
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
              {user.display_name?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 flex gap-2">
            <Textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
              className="min-h-[80px] resize-none"
              data-testid="comment-input"
            />
            <Button
              onClick={handlePost}
              disabled={!commentText.trim() || posting}
              className="self-end"
              data-testid="post-comment-btn"
            >
              {posting ? '...' : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-4">
          Please login to leave a comment
        </p>
      )}

      {/* Comments List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3 animate-pulse">
              <div className="w-8 h-8 rounded-full bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-16 bg-muted rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>No comments yet. Be the first to comment!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <Comment
              key={comment.id}
              comment={comment}
              onDelete={handleDelete}
              onReply={handleReply}
              onReact={handleReact}
              currentUserId={user?.id}
              isAdmin={user?.is_admin}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CommentsSection;
