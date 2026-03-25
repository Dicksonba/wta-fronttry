import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { UserPlus, UserMinus, Loader2 } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const FollowButton = ({ userId, initialFollowing = false, onFollowChange, size = 'default' }) => {
  const [isFollowing, setIsFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setIsFollowing(initialFollowing);
  }, [initialFollowing]);

  const handleFollow = async () => {
    setLoading(true);
    try {
      if (isFollowing) {
        await axios.delete(`${API}/users/${userId}/follow`);
        setIsFollowing(false);
        toast.success('Unfollowed successfully');
        onFollowChange && onFollowChange(false);
      } else {
        await axios.post(`${API}/users/${userId}/follow`);
        setIsFollowing(true);
        toast.success('Following!');
        onFollowChange && onFollowChange(true);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update follow status');
    } finally {
      setLoading(false);
    }
  };

  const sizeClasses = {
    small: 'h-8 px-3 text-xs',
    default: 'h-10 px-4',
    large: 'h-12 px-6 text-lg',
  };

  return (
    <Button
      onClick={handleFollow}
      disabled={loading}
      variant={isFollowing ? 'outline' : 'default'}
      className={`${sizeClasses[size]} gap-2 transition-all ${
        isFollowing 
          ? 'hover:bg-destructive hover:text-destructive-foreground hover:border-destructive' 
          : 'glow-primary'
      }`}
      data-testid="follow-button"
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : isFollowing ? (
        <>
          <UserMinus className="w-4 h-4" />
          Following
        </>
      ) : (
        <>
          <UserPlus className="w-4 h-4" />
          Follow
        </>
      )}
    </Button>
  );
};

export default FollowButton;
