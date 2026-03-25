import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Skeleton } from '../components/ui/skeleton';
import { toast } from 'sonner';
import { ArrowLeft, Gift, Heart, Share2, Play, Pause, User } from 'lucide-react';
import CommentsSection from '../components/CommentsSection';
import VideoReactions from '../components/VideoReactions';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CompetitionPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [competition, setCompetition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [gifts, setGifts] = useState([]);
  const [showGifts, setShowGifts] = useState(false);
  const [sendingGift, setSendingGift] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    fetchCompetition();
    fetchGifts();
  }, [id]);

  const fetchCompetition = async () => {
    try {
      const response = await axios.get(`${API}/competitions/${id}`);
      setCompetition(response.data);
    } catch (error) {
      console.error('Failed to fetch competition:', error);
      toast.error('Competition not found');
    } finally {
      setLoading(false);
    }
  };

  const fetchGifts = async () => {
    try {
      const response = await axios.get(`${API}/gifts`);
      setGifts(response.data);
    } catch (error) {
      console.error('Failed to fetch gifts:', error);
    }
  };

  const handleSendGift = async (giftId) => {
    if (!user) {
      toast.error('Please sign in to send gifts');
      navigate('/auth?redirect=' + encodeURIComponent(`/competition/${id}`));
      return;
    }

    const gift = gifts.find(g => g.id === giftId);
    if (user.wallet_balance < gift.price) {
      toast.error('Insufficient balance. Please top up your wallet.');
      navigate('/wallet');
      return;
    }

    setSendingGift(true);
    try {
      await axios.post(`${API}/gifts/send`, {
        gift_id: giftId,
        recipient_id: competition.contestant_id,
        competition_id: id
      });
      toast.success(`${gift.name} sent to ${competition.contestant_name}!`);
      setShowGifts(false);
      await refreshUser();
      fetchCompetition(); // Refresh gift count
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send gift');
    } finally {
      setSendingGift(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: competition.title,
          text: `Check out ${competition.contestant_name}'s entry on World Talent Arena!`,
          url: url
        });
      } catch (error) {
        // User cancelled share
      }
    } else {
      navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-4">
        <div className="max-w-4xl mx-auto">
          <Skeleton className="h-[60vh] w-full rounded-xl mb-4" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!competition) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="font-unbounded text-2xl mb-4">Competition not found</h1>
          <Button onClick={() => navigate('/categories')}>Browse Categories</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" data-testid="competition-page">
      <div className="max-w-4xl mx-auto px-4 py-4">
        {/* Back Button */}
        <Button
          variant="ghost"
          className="mb-4 gap-2"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>

        {/* Video Player */}
        <div className="relative aspect-[9/16] md:aspect-video bg-black rounded-2xl overflow-hidden mb-4">
          {competition.video_url ? (
            <>
              <video
                src={competition.video_url}
                className="w-full h-full object-contain"
                controls
                autoPlay={isPlaying}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              />
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
              <Play className="w-16 h-16 text-muted-foreground" />
            </div>
          )}
          <Badge className="absolute top-4 left-4 bg-background/80">
            {competition.category_name}
          </Badge>
        </div>

        {/* Competition Info */}
        <Card className="mb-4">
          <CardContent className="p-6">
            <h1 className="font-unbounded font-bold text-2xl mb-4">{competition.title}</h1>
            
            {/* Contestant Info */}
            <Link to={`/profile/${competition.contestant_id}`} className="flex items-center gap-3 mb-4 hover:opacity-80 transition-opacity">
              <Avatar className="w-12 h-12">
                <AvatarImage src={competition.contestant_avatar} />
                <AvatarFallback className="bg-primary/20 text-primary">
                  {competition.contestant_name?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">{competition.contestant_name}</p>
                <p className="text-sm text-muted-foreground">Contestant</p>
              </div>
            </Link>

            {competition.description && (
              <p className="text-muted-foreground mb-4">{competition.description}</p>
            )}

            {/* Stats */}
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <Heart className="w-4 h-4" />
                {competition.vote_count} votes
              </span>
              <span className="flex items-center gap-2">
                <Gift className="w-4 h-4" />
                {competition.gift_count} gifts
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Reactions */}
        <Card className="mb-4">
          <CardContent className="p-6">
            <h3 className="font-semibold mb-4">Reactions</h3>
            <VideoReactions competitionId={id} />
          </CardContent>
        </Card>

        {/* Comments Section */}
        <Card className="mb-32">
          <CardContent className="p-6">
            <CommentsSection competitionId={id} />
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="fixed bottom-20 md:bottom-4 left-0 right-0 px-4">
          <div className="max-w-4xl mx-auto">
            <Card className="glass">
              <CardContent className="p-4">
                <div className="flex items-center justify-center gap-4">
                  {/* Send Gift Button */}
                  <Dialog open={showGifts} onOpenChange={setShowGifts}>
                    <DialogTrigger asChild>
                      <Button className="flex-1 glow-primary gap-2" data-testid="send-gift-btn">
                        <Gift className="w-5 h-5" />
                        Send Gift
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md bg-card">
                      <DialogHeader>
                        <DialogTitle className="font-unbounded">
                          Send Gift to {competition.contestant_name}
                        </DialogTitle>
                        {user && (
                          <p className="text-sm text-muted-foreground">
                            Your balance: {user.wallet_balance?.toLocaleString() || 0} coins
                          </p>
                        )}
                      </DialogHeader>
                      <div className="grid grid-cols-3 gap-3 py-4">
                        {gifts.map((gift) => (
                          <Button
                            key={gift.id}
                            variant="outline"
                            className={`flex flex-col h-auto py-4 gap-2 ${
                              user && user.wallet_balance >= gift.price 
                                ? 'hover:border-primary' 
                                : 'opacity-50'
                            }`}
                            onClick={() => handleSendGift(gift.id)}
                            disabled={sendingGift || (user && user.wallet_balance < gift.price)}
                            data-testid={`gift-option-${gift.id}`}
                          >
                            <span className="text-3xl">{gift.icon}</span>
                            <span className="text-xs font-semibold">{gift.name}</span>
                            <span className="text-xs text-muted-foreground">{gift.price} coins</span>
                          </Button>
                        ))}
                      </div>
                      {!user && (
                        <div className="text-center pb-4">
                          <p className="text-sm text-muted-foreground mb-2">Sign in to send gifts</p>
                          <Button onClick={() => navigate('/auth?redirect=' + encodeURIComponent(`/competition/${id}`))}>
                            Sign In
                          </Button>
                        </div>
                      )}
                      {user && user.wallet_balance < Math.min(...gifts.map(g => g.price)) && (
                        <div className="text-center pb-4">
                          <p className="text-sm text-destructive mb-2">Insufficient balance</p>
                          <Button onClick={() => navigate('/wallet')}>
                            Top Up Wallet
                          </Button>
                        </div>
                      )}
                    </DialogContent>
                  </Dialog>

                  {/* Share Button */}
                  <Button variant="outline" className="gap-2" onClick={handleShare} data-testid="share-btn">
                    <Share2 className="w-5 h-5" />
                    Share
                  </Button>

                  {/* View Profile Button */}
                  <Link to={`/profile/${competition.contestant_id}`}>
                    <Button variant="outline" className="gap-2" data-testid="view-profile-btn">
                      <User className="w-5 h-5" />
                      Profile
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompetitionPage;
