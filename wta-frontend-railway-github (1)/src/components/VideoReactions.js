import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { Flame, Heart, ThumbsUp, Sparkles, Laugh, Frown } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const REACTIONS = [
  { type: 'fire', icon: Flame, color: 'text-orange-500', bgColor: 'bg-orange-500/10', label: 'Fire' },
  { type: 'heart', icon: Heart, color: 'text-pink-500', bgColor: 'bg-pink-500/10', label: 'Love' },
  { type: 'clap', icon: ThumbsUp, color: 'text-blue-500', bgColor: 'bg-blue-500/10', label: 'Clap' },
  { type: 'wow', icon: Sparkles, color: 'text-yellow-500', bgColor: 'bg-yellow-500/10', label: 'Wow' },
  { type: 'laugh', icon: Laugh, color: 'text-green-500', bgColor: 'bg-green-500/10', label: 'Haha' },
  { type: 'sad', icon: Frown, color: 'text-purple-500', bgColor: 'bg-purple-500/10', label: 'Sad' },
];

const VideoReactions = ({ competitionId }) => {
  const { user } = useAuth();
  const [reactions, setReactions] = useState({});
  const [userReaction, setUserReaction] = useState(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReactions();
  }, [competitionId]);

  const fetchReactions = async () => {
    try {
      const response = await axios.get(`${API}/competitions/${competitionId}/reactions`);
      setReactions(response.data.reactions);
      setTotal(response.data.total);
      setUserReaction(response.data.user_reaction);
    } catch (error) {
      console.error('Failed to fetch reactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReaction = async (reactionType) => {
    if (!user) {
      toast.error('Please login to react');
      return;
    }

    try {
      const response = await axios.post(`${API}/competitions/${competitionId}/reactions`, {
        reaction_type: reactionType
      });

      // Update local state based on action
      if (response.data.action === 'removed') {
        setReactions(prev => ({
          ...prev,
          [reactionType]: Math.max(0, (prev[reactionType] || 0) - 1)
        }));
        setUserReaction(null);
        setTotal(prev => Math.max(0, prev - 1));
      } else if (response.data.action === 'added') {
        setReactions(prev => ({
          ...prev,
          [reactionType]: (prev[reactionType] || 0) + 1
        }));
        setUserReaction(reactionType);
        setTotal(prev => prev + 1);
      } else if (response.data.action === 'updated') {
        // Decrement old reaction, increment new
        setReactions(prev => ({
          ...prev,
          [userReaction]: Math.max(0, (prev[userReaction] || 0) - 1),
          [response.data.new_type]: (prev[response.data.new_type] || 0) + 1
        }));
        setUserReaction(response.data.new_type);
      }
    } catch (error) {
      toast.error('Failed to add reaction');
    }
  };

  if (loading) {
    return (
      <div className="flex gap-2 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="w-12 h-10 bg-muted rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="video-reactions">
      <div className="flex flex-wrap gap-2">
        {REACTIONS.map(({ type, icon: Icon, color, bgColor, label }) => {
          const count = reactions[type] || 0;
          const isActive = userReaction === type;

          return (
            <Button
              key={type}
              variant="ghost"
              size="sm"
              onClick={() => handleReaction(type)}
              className={`gap-1.5 transition-all ${
                isActive 
                  ? `${bgColor} ${color} border border-current` 
                  : 'hover:bg-muted'
              }`}
              data-testid={`reaction-${type}`}
            >
              <Icon className={`w-4 h-4 ${isActive ? color : ''}`} />
              <span className={`text-xs ${isActive ? 'font-semibold' : ''}`}>
                {count > 0 ? count : label}
              </span>
            </Button>
          );
        })}
      </div>

      {total > 0 && (
        <p className="text-xs text-muted-foreground">
          {total} {total === 1 ? 'reaction' : 'reactions'}
        </p>
      )}
    </div>
  );
};

export default VideoReactions;
