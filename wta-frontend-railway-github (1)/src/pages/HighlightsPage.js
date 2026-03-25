import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Skeleton } from '../components/ui/skeleton';
import { toast } from 'sonner';
import { 
  Trophy, Heart, Eye, Play, Crown, Swords, Gift, TrendingUp, 
  ChevronRight, Sparkles, Medal, Target, Flame, Star
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const HIGHLIGHT_ICONS = {
  'tournament_winner': { icon: Trophy, color: 'text-yellow-500', bg: 'bg-yellow-500/20' },
  'podium_finishers': { icon: Medal, color: 'text-amber-500', bg: 'bg-amber-500/20' },
  'close_match': { icon: Swords, color: 'text-red-500', bg: 'bg-red-500/20' },
  'upset_victory': { icon: TrendingUp, color: 'text-green-500', bg: 'bg-green-500/20' },
  'biggest_vote_margin': { icon: Target, color: 'text-blue-500', bg: 'bg-blue-500/20' },
  'most_gifted': { icon: Gift, color: 'text-pink-500', bg: 'bg-pink-500/20' },
  'final_showdown': { icon: Flame, color: 'text-orange-500', bg: 'bg-orange-500/20' },
  'third_place_battle': { icon: Medal, color: 'text-amber-600', bg: 'bg-amber-600/20' },
  'round_recap': { icon: Star, color: 'text-purple-500', bg: 'bg-purple-500/20' }
};

const HighlightCard = ({ highlight, onLike, userLiked }) => {
  const navigate = useNavigate();
  const { icon: Icon, color, bg } = HIGHLIGHT_ICONS[highlight.highlight_type] || HIGHLIGHT_ICONS['round_recap'];

  return (
    <Card 
      className="overflow-hidden hover:border-primary/50 transition-all cursor-pointer group"
      onClick={() => navigate(`/highlights/${highlight.id}`)}
      data-testid={`highlight-${highlight.id}`}
    >
      <CardContent className="p-0">
        {/* Header with Icon */}
        <div className={`p-4 ${bg} border-b border-border/50`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg bg-background/50 ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <Badge variant="outline" className="text-xs">
                  {highlight.tournament_name}
                </Badge>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Eye className="w-4 h-4" />
                {highlight.views}
              </span>
              <button
                onClick={(e) => { e.stopPropagation(); onLike(highlight.id); }}
                className={`flex items-center gap-1 ${userLiked ? 'text-red-500' : ''}`}
              >
                <Heart className={`w-4 h-4 ${userLiked ? 'fill-current' : ''}`} />
                {highlight.likes}
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-semibold text-lg mb-2 group-hover:text-primary transition-colors">
            {highlight.title}
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            {highlight.description}
          </p>

          {/* Featured Contestants */}
          <div className="flex items-center gap-2 mb-4">
            {highlight.featured_contestants?.slice(0, 3).map((contestant, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Avatar className="w-8 h-8 border-2 border-background">
                  <AvatarImage src={contestant.avatar_url} />
                  <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                    {contestant.display_name?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                {contestant.rank && (
                  <Badge variant={contestant.rank === 1 ? 'default' : 'outline'} className="text-xs">
                    #{contestant.rank}
                  </Badge>
                )}
              </div>
            ))}
            {highlight.featured_contestants?.length > 3 && (
              <span className="text-xs text-muted-foreground">
                +{highlight.featured_contestants.length - 3} more
              </span>
            )}
          </div>

          {/* Stats */}
          {highlight.stats && (
            <div className="flex flex-wrap gap-2">
              {highlight.stats.total_votes && (
                <Badge variant="outline" className="text-xs">
                  {highlight.stats.total_votes} votes
                </Badge>
              )}
              {highlight.stats.vote_margin && (
                <Badge variant="outline" className="text-xs">
                  {highlight.stats.vote_margin} vote margin
                </Badge>
              )}
              {highlight.stats.prize_won && (
                <Badge variant="outline" className="text-xs text-green-500 border-green-500/30">
                  ${highlight.stats.prize_won.toFixed(0)} won
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 pb-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{new Date(highlight.created_at).toLocaleDateString()}</span>
            <span className="flex items-center gap-1 group-hover:text-primary">
              View Details <ChevronRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const HighlightsPage = () => {
  const { user } = useAuth();
  const [highlights, setHighlights] = useState([]);
  const [featuredHighlights, setFeaturedHighlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userLikes, setUserLikes] = useState(new Set());
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const limit = 12;

  useEffect(() => {
    fetchHighlights();
    fetchFeaturedHighlights();
  }, []);

  const fetchHighlights = async (loadMore = false) => {
    try {
      const skip = loadMore ? highlights.length : 0;
      const response = await axios.get(`${API}/highlights`, {
        params: { limit, skip }
      });
      
      if (loadMore) {
        setHighlights(prev => [...prev, ...response.data.highlights]);
      } else {
        setHighlights(response.data.highlights);
      }
      setHasMore(response.data.has_more);
    } catch (error) {
      console.error('Failed to fetch highlights:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFeaturedHighlights = async () => {
    try {
      const response = await axios.get(`${API}/highlights/featured`);
      setFeaturedHighlights(response.data.highlights);
    } catch (error) {
      console.error('Failed to fetch featured highlights:', error);
    }
  };

  const handleLike = async (highlightId) => {
    if (!user) {
      toast.error('Please login to like highlights');
      return;
    }

    try {
      const response = await axios.post(`${API}/highlights/${highlightId}/like`);
      
      // Update local state
      setHighlights(prev => prev.map(h => {
        if (h.id === highlightId) {
          return {
            ...h,
            likes: response.data.action === 'liked' ? h.likes + 1 : h.likes - 1
          };
        }
        return h;
      }));

      if (response.data.action === 'liked') {
        setUserLikes(prev => new Set([...prev, highlightId]));
      } else {
        setUserLikes(prev => {
          const newSet = new Set(prev);
          newSet.delete(highlightId);
          return newSet;
        });
      }
    } catch (error) {
      toast.error('Failed to like highlight');
    }
  };

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-12 w-64 mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Skeleton key={i} className="h-64 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-8 py-8" data-testid="highlights-page">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-unbounded font-bold text-3xl md:text-4xl mb-2 flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-primary" />
            Tournament Highlights
          </h1>
          <p className="text-muted-foreground">
            Relive the best moments from our tournaments
          </p>
        </div>

        {/* Featured Highlights */}
        {featuredHighlights.length > 0 && (
          <div className="mb-12">
            <h2 className="font-unbounded font-bold text-xl mb-4 flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-500" />
              Trending Now
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredHighlights.slice(0, 3).map(highlight => (
                <HighlightCard
                  key={highlight.id}
                  highlight={highlight}
                  onLike={handleLike}
                  userLiked={userLikes.has(highlight.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* All Highlights */}
        <div>
          <h2 className="font-unbounded font-bold text-xl mb-4">All Highlights</h2>
          
          {highlights.length === 0 ? (
            <Card className="p-12 text-center">
              <Trophy className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="font-semibold text-xl mb-2">No Highlights Yet</h3>
              <p className="text-muted-foreground mb-4">
                Tournament highlights will appear here once competitions are completed.
              </p>
              <Link to="/tournaments">
                <Button className="gap-2">
                  <Trophy className="w-4 h-4" />
                  View Tournaments
                </Button>
              </Link>
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {highlights.map(highlight => (
                  <HighlightCard
                    key={highlight.id}
                    highlight={highlight}
                    onLike={handleLike}
                    userLiked={userLikes.has(highlight.id)}
                  />
                ))}
              </div>

              {hasMore && (
                <div className="text-center mt-8">
                  <Button
                    variant="outline"
                    onClick={() => fetchHighlights(true)}
                    className="gap-2"
                  >
                    Load More Highlights
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default HighlightsPage;
