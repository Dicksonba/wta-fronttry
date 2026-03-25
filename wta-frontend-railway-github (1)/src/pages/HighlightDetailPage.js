import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Skeleton } from '../components/ui/skeleton';
import { toast } from 'sonner';
import { 
  Trophy, Heart, Eye, Play, ArrowLeft, Share2, Crown, Medal,
  Swords, Gift, TrendingUp, Target, Flame, Star, ExternalLink
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const HIGHLIGHT_ICONS = {
  'tournament_winner': { icon: Trophy, color: 'text-yellow-500', bg: 'bg-yellow-500/20', gradient: 'from-yellow-500/20' },
  'podium_finishers': { icon: Medal, color: 'text-amber-500', bg: 'bg-amber-500/20', gradient: 'from-amber-500/20' },
  'close_match': { icon: Swords, color: 'text-red-500', bg: 'bg-red-500/20', gradient: 'from-red-500/20' },
  'upset_victory': { icon: TrendingUp, color: 'text-green-500', bg: 'bg-green-500/20', gradient: 'from-green-500/20' },
  'biggest_vote_margin': { icon: Target, color: 'text-blue-500', bg: 'bg-blue-500/20', gradient: 'from-blue-500/20' },
  'most_gifted': { icon: Gift, color: 'text-pink-500', bg: 'bg-pink-500/20', gradient: 'from-pink-500/20' },
  'final_showdown': { icon: Flame, color: 'text-orange-500', bg: 'bg-orange-500/20', gradient: 'from-orange-500/20' },
  'third_place_battle': { icon: Medal, color: 'text-amber-600', bg: 'bg-amber-600/20', gradient: 'from-amber-600/20' },
  'round_recap': { icon: Star, color: 'text-purple-500', bg: 'bg-purple-500/20', gradient: 'from-purple-500/20' }
};

const HighlightDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [highlight, setHighlight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    fetchHighlight();
  }, [id]);

  const fetchHighlight = async () => {
    try {
      const response = await axios.get(`${API}/highlights/${id}`);
      setHighlight(response.data);
    } catch (error) {
      toast.error('Failed to load highlight');
      navigate('/highlights');
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async () => {
    if (!user) {
      toast.error('Please login to like highlights');
      return;
    }

    try {
      const response = await axios.post(`${API}/highlights/${id}/like`);
      setHighlight(prev => ({
        ...prev,
        likes: response.data.action === 'liked' ? prev.likes + 1 : prev.likes - 1
      }));
      setLiked(response.data.action === 'liked');
    } catch (error) {
      toast.error('Failed to like highlight');
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: highlight.title,
      text: highlight.description,
      url: window.location.href
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        if (error.name !== 'AbortError') {
          navigator.clipboard.writeText(window.location.href);
          toast.success('Link copied to clipboard!');
        }
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <Skeleton className="h-8 w-32 mb-6" />
          <Skeleton className="h-64 w-full rounded-xl mb-6" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!highlight) {
    return null;
  }

  const { icon: Icon, color, bg, gradient } = HIGHLIGHT_ICONS[highlight.highlight_type] || HIGHLIGHT_ICONS['round_recap'];

  return (
    <div className="px-4 md:px-8 py-8" data-testid="highlight-detail-page">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => navigate('/highlights')}
          className="mb-6 gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Highlights
        </Button>

        {/* Main Card */}
        <Card className={`overflow-hidden mb-6 bg-gradient-to-br ${gradient} to-transparent`}>
          <CardContent className="p-6 md:p-8">
            {/* Header */}
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-xl ${bg} ${color}`}>
                  <Icon className="w-8 h-8" />
                </div>
                <div>
                  <Link to={`/tournaments/${highlight.tournament_id}`}>
                    <Badge variant="outline" className="mb-2 hover:bg-primary/10">
                      {highlight.tournament_name}
                      <ExternalLink className="w-3 h-3 ml-1" />
                    </Badge>
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {new Date(highlight.created_at).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleShare}
                  className="gap-2"
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </Button>
              </div>
            </div>

            {/* Title & Description */}
            <h1 className="font-unbounded font-bold text-2xl md:text-3xl mb-4">
              {highlight.title}
            </h1>
            <p className="text-lg text-muted-foreground mb-6">
              {highlight.description}
            </p>

            {/* Stats Bar */}
            <div className="flex items-center gap-6 py-4 border-y border-border/50 mb-6">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Eye className="w-5 h-5" />
                <span>{highlight.views} views</span>
              </div>
              <button
                onClick={handleLike}
                className={`flex items-center gap-2 ${liked ? 'text-red-500' : 'text-muted-foreground'} hover:text-red-500 transition-colors`}
              >
                <Heart className={`w-5 h-5 ${liked ? 'fill-current' : ''}`} />
                <span>{highlight.likes} likes</span>
              </button>
            </div>

            {/* Featured Contestants */}
            <div>
              <h2 className="font-semibold text-lg mb-4">Featured Contestants</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {highlight.featured_contestants?.map((contestant, idx) => (
                  <Card key={idx} className="bg-background/50">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <Avatar className="w-16 h-16 border-2 border-primary/30">
                          <AvatarImage src={contestant.avatar_url} />
                          <AvatarFallback className="text-lg bg-primary text-primary-foreground">
                            {contestant.display_name?.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Link 
                              to={`/profile/${contestant.user_id}`}
                              className="font-semibold hover:text-primary transition-colors"
                            >
                              {contestant.display_name}
                            </Link>
                            {contestant.rank === 1 && (
                              <Crown className="w-4 h-4 text-yellow-500" />
                            )}
                            {contestant.is_winner && (
                              <Badge className="bg-green-500/20 text-green-500 text-xs">
                                Winner
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2 text-sm">
                            {contestant.rank && (
                              <Badge variant="outline">
                                {contestant.rank === 1 ? '🥇 1st' : 
                                 contestant.rank === 2 ? '🥈 2nd' : 
                                 contestant.rank === 3 ? '🥉 3rd' : `#${contestant.rank}`}
                              </Badge>
                            )}
                            {contestant.votes !== undefined && (
                              <Badge variant="outline">
                                {contestant.votes} votes
                              </Badge>
                            )}
                            {contestant.prize_won > 0 && (
                              <Badge className="bg-green-500/20 text-green-500 border-green-500/30">
                                ${contestant.prize_won.toFixed(0)}
                              </Badge>
                            )}
                            {contestant.gifts > 0 && (
                              <Badge variant="outline" className="text-pink-500 border-pink-500/30">
                                <Gift className="w-3 h-3 mr-1" />
                                {contestant.gifts}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Video Preview */}
                      {contestant.video_url && (
                        <div className="mt-4">
                          <video
                            src={contestant.video_url.startsWith('/') ? `${process.env.REACT_APP_BACKEND_URL}${contestant.video_url}` : contestant.video_url}
                            controls
                            className="w-full rounded-lg max-h-48 object-cover"
                            poster={contestant.avatar_url}
                          />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Card */}
        {highlight.stats && Object.keys(highlight.stats).length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="font-unbounded text-lg">Match Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {highlight.stats.total_votes && (
                  <div className="text-center p-4 bg-muted/30 rounded-lg">
                    <p className="text-2xl font-bold">{highlight.stats.total_votes}</p>
                    <p className="text-sm text-muted-foreground">Total Votes</p>
                  </div>
                )}
                {highlight.stats.vote_margin && (
                  <div className="text-center p-4 bg-muted/30 rounded-lg">
                    <p className="text-2xl font-bold">{highlight.stats.vote_margin}</p>
                    <p className="text-sm text-muted-foreground">Vote Margin</p>
                  </div>
                )}
                {highlight.stats.margin_percentage && (
                  <div className="text-center p-4 bg-muted/30 rounded-lg">
                    <p className="text-2xl font-bold">{highlight.stats.margin_percentage.toFixed(1)}%</p>
                    <p className="text-sm text-muted-foreground">Margin %</p>
                  </div>
                )}
                {highlight.stats.prize_won && (
                  <div className="text-center p-4 bg-green-500/10 rounded-lg">
                    <p className="text-2xl font-bold text-green-500">${highlight.stats.prize_won.toFixed(0)}</p>
                    <p className="text-sm text-muted-foreground">Prize Won</p>
                  </div>
                )}
                {highlight.stats.total_gifts && (
                  <div className="text-center p-4 bg-pink-500/10 rounded-lg">
                    <p className="text-2xl font-bold text-pink-500">{highlight.stats.total_gifts}</p>
                    <p className="text-sm text-muted-foreground">Total Gifts</p>
                  </div>
                )}
                {highlight.stats.total_participants && (
                  <div className="text-center p-4 bg-muted/30 rounded-lg">
                    <p className="text-2xl font-bold">{highlight.stats.total_participants}</p>
                    <p className="text-sm text-muted-foreground">Participants</p>
                  </div>
                )}
                {highlight.stats.total_prize_pool && (
                  <div className="text-center p-4 bg-primary/10 rounded-lg">
                    <p className="text-2xl font-bold text-primary">${highlight.stats.total_prize_pool.toFixed(0)}</p>
                    <p className="text-sm text-muted-foreground">Prize Pool</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* View Tournament Button */}
        <div className="text-center">
          <Link to={`/tournaments/${highlight.tournament_id}`}>
            <Button className="gap-2">
              <Trophy className="w-4 h-4" />
              View Full Tournament
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default HighlightDetailPage;
