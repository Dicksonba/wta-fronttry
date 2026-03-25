import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Progress } from '../components/ui/progress';
import { Skeleton } from '../components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import { Heart, Gift, Share2, ArrowLeft, Check, Play, Pause, Shield } from 'lucide-react';
import PhoneVerification from '../components/PhoneVerification';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const BattlePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [battle, setBattle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userVote, setUserVote] = useState(null);
  const [voting, setVoting] = useState(false);
  const [gifts, setGifts] = useState([]);
  const [showGifts, setShowGifts] = useState(false);
  const [sendingGift, setSendingGift] = useState(false);
  const [playingA, setPlayingA] = useState(false);
  const [playingB, setPlayingB] = useState(false);
  const [showPhoneVerify, setShowPhoneVerify] = useState(false);
  const [pendingVoteContestant, setPendingVoteContestant] = useState(null);

  useEffect(() => {
    fetchBattle();
    fetchGifts();
  }, [id]);

  useEffect(() => {
    if (user && battle) {
      checkUserVote();
    }
  }, [user, battle]);

  const fetchBattle = async () => {
    try {
      const response = await axios.get(`${API}/battles/${id}`);
      setBattle(response.data);
    } catch (error) {
      console.error('Failed to fetch battle:', error);
      toast.error('Battle not found');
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

  const checkUserVote = async () => {
    try {
      const response = await axios.get(`${API}/votes/check/${id}`);
      if (response.data.has_voted) {
        setUserVote(response.data.voted_for);
      }
    } catch (error) {
      console.error('Failed to check vote:', error);
    }
  };

  const handleVote = async (contestantId) => {
    if (!user) {
      toast.error('Please sign in to vote');
      navigate('/auth?redirect=' + encodeURIComponent(`/battle/${id}`));
      return;
    }

    // Check if phone is verified
    if (!user.phone_verified) {
      setPendingVoteContestant(contestantId);
      setShowPhoneVerify(true);
      return;
    }

    if (userVote) {
      toast.info('You have already voted in this battle');
      return;
    }

    setVoting(true);
    try {
      await axios.post(`${API}/votes`, {
        battle_id: id,
        contestant_id: contestantId
      });
      setUserVote(contestantId);
      toast.success('Vote cast successfully!');
      fetchBattle(); // Refresh vote counts
    } catch (error) {
      if (error.response?.status === 403) {
        // Phone verification required
        setPendingVoteContestant(contestantId);
        setShowPhoneVerify(true);
      } else {
        toast.error(error.response?.data?.detail || 'Failed to vote');
      }
    } finally {
      setVoting(false);
    }
  };

  const handlePhoneVerified = async () => {
    await refreshUser();
    // If there was a pending vote, cast it now
    if (pendingVoteContestant) {
      handleVote(pendingVoteContestant);
      setPendingVoteContestant(null);
    }
  };

  const handleSendGift = async (giftId, recipientId) => {
    if (!user) {
      toast.error('Please sign in to send gifts');
      navigate('/auth');
      return;
    }

    setSendingGift(true);
    try {
      await axios.post(`${API}/gifts/send`, {
        gift_id: giftId,
        recipient_id: recipientId,
        battle_id: id
      });
      toast.success('Gift sent!');
      setShowGifts(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send gift');
    } finally {
      setSendingGift(false);
    }
  };

  const totalVotes = battle ? battle.votes_a + battle.votes_b : 0;
  const percentA = totalVotes > 0 ? (battle.votes_a / totalVotes) * 100 : 50;
  const percentB = totalVotes > 0 ? (battle.votes_b / totalVotes) * 100 : 50;

  if (loading) {
    return (
      <div className="min-h-screen p-4">
        <Skeleton className="h-[80vh] w-full rounded-xl" />
      </div>
    );
  }

  if (!battle) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="font-unbounded text-2xl mb-4">Battle not found</h1>
          <Button onClick={() => navigate('/')}>Go Home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="battle-page">
      {/* Back Button */}
      <div className="absolute top-20 left-4 z-20">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="glass">
          <ArrowLeft className="w-5 h-5" />
        </Button>
      </div>

      {/* Split Screen Battle View */}
      <div className="h-[calc(100vh-8rem)] grid grid-cols-1 md:grid-cols-2 relative">
        {/* Contestant A */}
        <div 
          className={`relative bg-gradient-to-br from-neon-violet/10 to-transparent p-4 md:p-8 flex flex-col ${
            userVote === battle.contestant_a.id ? 'gradient-border rounded-xl m-2' : ''
          }`}
          data-testid="contestant-a"
        >
          <div className="flex-1 flex flex-col items-center justify-center">
            {/* Video/Avatar Placeholder */}
            <div className="relative w-full max-w-md aspect-[9/16] rounded-2xl overflow-hidden bg-black/40 mb-4">
              {battle.contestant_a.video_url ? (
                <div className="relative w-full h-full">
                  <video
                    src={battle.contestant_a.video_url}
                    className="w-full h-full object-cover"
                    loop
                    muted={!playingA}
                    autoPlay={playingA}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute bottom-4 right-4 glass"
                    onClick={() => setPlayingA(!playingA)}
                  >
                    {playingA ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  </Button>
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Avatar className="w-32 h-32">
                    <AvatarImage src={battle.contestant_a.avatar} />
                    <AvatarFallback className="text-4xl bg-neon-violet/30">
                      {battle.contestant_a.name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                </div>
              )}
            </div>

            {/* Contestant Info */}
            <h2 className="font-unbounded font-bold text-2xl mb-2">{battle.contestant_a.name}</h2>
            <p className="text-3xl font-bold text-neon-violet mb-4">{battle.votes_a} votes</p>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                onClick={() => handleVote(battle.contestant_a.id)}
                disabled={voting || !!userVote}
                className={`gap-2 ${userVote === battle.contestant_a.id ? 'bg-neon-violet glow-primary' : ''}`}
                data-testid="vote-a-btn"
              >
                {userVote === battle.contestant_a.id ? (
                  <>
                    <Check className="w-4 h-4" />
                    Voted
                  </>
                ) : (
                  <>
                    <Heart className="w-4 h-4" />
                    Vote
                  </>
                )}
              </Button>

              <Dialog open={showGifts} onOpenChange={setShowGifts}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="gap-2" data-testid="gift-a-btn">
                    <Gift className="w-4 h-4" />
                    Gift
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md bg-card">
                  <DialogHeader>
                    <DialogTitle className="font-unbounded">Send Gift to {battle.contestant_a.name}</DialogTitle>
                  </DialogHeader>
                  <div className="grid grid-cols-3 gap-3 py-4">
                    {gifts.map((gift) => (
                      <Button
                        key={gift.id}
                        variant="outline"
                        className="flex flex-col h-auto py-4 gap-2"
                        onClick={() => handleSendGift(gift.id, battle.contestant_a.id)}
                        disabled={sendingGift}
                        data-testid={`gift-${gift.id}`}
                      >
                        <span className="text-3xl">{gift.icon}</span>
                        <span className="text-xs">{gift.name}</span>
                        <span className="text-xs text-muted-foreground">{gift.price} coins</span>
                      </Button>
                    ))}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>

        {/* VS Badge (centered) */}
        <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
          <div className="vs-badge w-20 h-20 rounded-full flex items-center justify-center animate-pulse-glow">
            <span className="font-unbounded font-black text-2xl text-white">VS</span>
          </div>
        </div>

        {/* Mobile VS Badge */}
        <div className="md:hidden absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
          <div className="vs-badge w-14 h-14 rounded-full flex items-center justify-center">
            <span className="font-unbounded font-black text-lg text-white">VS</span>
          </div>
        </div>

        {/* Contestant B */}
        <div 
          className={`relative bg-gradient-to-bl from-neon-cyan/10 to-transparent p-4 md:p-8 flex flex-col ${
            userVote === battle.contestant_b.id ? 'gradient-border rounded-xl m-2' : ''
          }`}
          data-testid="contestant-b"
        >
          <div className="flex-1 flex flex-col items-center justify-center">
            {/* Video/Avatar Placeholder */}
            <div className="relative w-full max-w-md aspect-[9/16] rounded-2xl overflow-hidden bg-black/40 mb-4">
              {battle.contestant_b.video_url ? (
                <div className="relative w-full h-full">
                  <video
                    src={battle.contestant_b.video_url}
                    className="w-full h-full object-cover"
                    loop
                    muted={!playingB}
                    autoPlay={playingB}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute bottom-4 right-4 glass"
                    onClick={() => setPlayingB(!playingB)}
                  >
                    {playingB ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  </Button>
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Avatar className="w-32 h-32">
                    <AvatarImage src={battle.contestant_b.avatar} />
                    <AvatarFallback className="text-4xl bg-neon-cyan/30">
                      {battle.contestant_b.name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                </div>
              )}
            </div>

            {/* Contestant Info */}
            <h2 className="font-unbounded font-bold text-2xl mb-2">{battle.contestant_b.name}</h2>
            <p className="text-3xl font-bold text-neon-cyan mb-4">{battle.votes_b} votes</p>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                onClick={() => handleVote(battle.contestant_b.id)}
                disabled={voting || !!userVote}
                className={`gap-2 ${userVote === battle.contestant_b.id ? 'bg-neon-cyan text-black glow-secondary' : ''}`}
                data-testid="vote-b-btn"
              >
                {userVote === battle.contestant_b.id ? (
                  <>
                    <Check className="w-4 h-4" />
                    Voted
                  </>
                ) : (
                  <>
                    <Heart className="w-4 h-4" />
                    Vote
                  </>
                )}
              </Button>

              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="gap-2" data-testid="gift-b-btn">
                    <Gift className="w-4 h-4" />
                    Gift
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md bg-card">
                  <DialogHeader>
                    <DialogTitle className="font-unbounded">Send Gift to {battle.contestant_b.name}</DialogTitle>
                  </DialogHeader>
                  <div className="grid grid-cols-3 gap-3 py-4">
                    {gifts.map((gift) => (
                      <Button
                        key={gift.id}
                        variant="outline"
                        className="flex flex-col h-auto py-4 gap-2"
                        onClick={() => handleSendGift(gift.id, battle.contestant_b.id)}
                        disabled={sendingGift}
                      >
                        <span className="text-3xl">{gift.icon}</span>
                        <span className="text-xs">{gift.name}</span>
                        <span className="text-xs text-muted-foreground">{gift.price} coins</span>
                      </Button>
                    ))}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </div>

      {/* Vote Progress Bar */}
      <div className="fixed bottom-20 md:bottom-4 left-4 right-4 max-w-4xl mx-auto">
        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2 text-sm">
              <span className="text-neon-violet font-semibold">{percentA.toFixed(1)}%</span>
              <div className="flex items-center gap-2 text-muted-foreground">
                {!user?.phone_verified && user && (
                  <Shield className="w-4 h-4 text-yellow-500" />
                )}
                <span>{totalVotes} total votes</span>
              </div>
              <span className="text-neon-cyan font-semibold">{percentB.toFixed(1)}%</span>
            </div>
            <div className="relative h-3 rounded-full overflow-hidden bg-muted">
              <div
                className="absolute left-0 top-0 h-full bg-gradient-to-r from-neon-violet to-neon-violet/50 transition-all duration-500"
                style={{ width: `${percentA}%` }}
              />
              <div
                className="absolute right-0 top-0 h-full bg-gradient-to-l from-neon-cyan to-neon-cyan/50 transition-all duration-500"
                style={{ width: `${percentB}%` }}
              />
            </div>
            {!user?.phone_verified && user && (
              <p className="text-xs text-yellow-500 mt-2 text-center">
                Verify your phone to vote
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Phone Verification Dialog */}
      <PhoneVerification
        isOpen={showPhoneVerify}
        onClose={() => {
          setShowPhoneVerify(false);
          setPendingVoteContestant(null);
        }}
        onVerified={handlePhoneVerified}
      />
    </div>
  );
};

export default BattlePage;
