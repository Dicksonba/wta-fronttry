import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { Skeleton } from '../components/ui/skeleton';
import { toast } from 'sonner';
import TournamentBracket from '../components/TournamentBracket';
import ContestantVideoManager from '../components/ContestantVideoManager';
import TriviaGame from '../components/TriviaGame';
import { 
  Trophy, Users, DollarSign, Calendar, ArrowLeft, Check, AlertCircle, 
  Clock, Crown, Medal, Timer, ChevronRight, Swords, Star, Sparkles, Brain
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TournamentPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [tournament, setTournament] = useState(null);
  const [bracket, setBracket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [voting, setVoting] = useState(false);
  const [votedMatchups, setVotedMatchups] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(null);

  const fetchTournament = useCallback(async () => {
    try {
      const [tournamentRes, bracketRes] = await Promise.all([
        axios.get(`${API}/tournaments/${id}`),
        axios.get(`${API}/tournaments/${id}/bracket`)
      ]);
      setTournament(tournamentRes.data);
      setBracket(bracketRes.data);
      if (bracketRes.data.time_remaining_seconds) {
        setTimeRemaining(bracketRes.data.time_remaining_seconds);
      }
    } catch (error) {
      console.error('Failed to fetch tournament:', error);
      toast.error('Tournament not found');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchMyVotes = useCallback(async () => {
    if (!user) return;
    try {
      const response = await axios.get(`${API}/tournaments/${id}/my-votes`);
      setVotedMatchups(response.data.voted_matchups || {});
    } catch (error) {
      // Ignore if not logged in
    }
  }, [id, user]);

  useEffect(() => {
    fetchTournament();
  }, [fetchTournament]);

  useEffect(() => {
    if (user && tournament?.status !== 'registration' && tournament?.status !== 'completed') {
      fetchMyVotes();
    }
  }, [user, tournament?.status, fetchMyVotes]);

  // Countdown timer
  useEffect(() => {
    if (timeRemaining && timeRemaining > 0) {
      const interval = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            // Refresh tournament data when timer ends
            fetchTournament();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [timeRemaining, fetchTournament]);

  const handleRegister = async () => {
    if (!user) {
      toast.error('Please sign in to register');
      navigate('/auth?redirect=' + encodeURIComponent(`/tournaments/${id}`));
      return;
    }

    if (user.wallet_balance < tournament.registration_fee) {
      toast.error('Insufficient balance. Please top up your wallet.');
      navigate('/wallet');
      return;
    }

    setRegistering(true);
    try {
      const response = await axios.post(`${API}/tournaments/${id}/register`);
      toast.success('Successfully registered for the tournament!');
      if (response.data.tournament_starting) {
        toast.success('Tournament is now full! Round 1 is starting - bracket is being generated!');
      }
      await refreshUser();
      fetchTournament();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to register');
    } finally {
      setRegistering(false);
    }
  };

  const handleVote = async (matchupId, contestantId) => {
    if (!user) {
      toast.error('Please sign in to vote');
      navigate('/auth?redirect=' + encodeURIComponent(`/tournaments/${id}`));
      return;
    }

    if (!user.phone_verified) {
      toast.error('Phone verification required to vote');
      return;
    }

    setVoting(true);
    try {
      await axios.post(`${API}/tournaments/${id}/vote?matchup_id=${matchupId}&contestant_id=${contestantId}`);
      toast.success('Vote cast successfully!');
      setVotedMatchups(prev => ({ ...prev, [matchupId]: contestantId }));
      fetchTournament();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to vote');
    } finally {
      setVoting(false);
    }
  };

  const formatTime = (seconds) => {
    if (!seconds || seconds <= 0) return '00:00:00';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isRegistered = user && tournament?.registered_users?.includes(user.id);
  const spotsLeft = bracket?.spots_remaining || 0;
  const fillPercentage = bracket ? ((bracket.max_participants - bracket.spots_remaining) / bracket.max_participants) * 100 : 0;

  const getTierConfig = (tier) => {
    switch (tier) {
      case 'Elite':
        return { 
          color: 'bg-gradient-to-r from-yellow-500 to-amber-500 text-black', 
          icon: Crown,
          border: 'border-yellow-500/50'
        };
      case 'Advance':
        return { 
          color: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white', 
          icon: Sparkles,
          border: 'border-purple-500/50'
        };
      default:
        return { 
          color: 'bg-primary/20 text-primary', 
          icon: Star,
          border: ''
        };
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'registration': { label: 'Open for Registration', className: 'bg-green-500/20 text-green-400 border-green-500/30' },
      'round_1': { label: 'Round 1 - Voting', className: 'bg-neon-violet/20 text-neon-violet border-neon-violet/30' },
      'round_2': { label: 'Round 2 - Voting', className: 'bg-neon-cyan/20 text-neon-cyan border-neon-cyan/30' },
      'quarter_finals': { label: 'Quarter Finals', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
      'semi_finals': { label: 'Semi Finals', className: 'bg-orange-500/20 text-orange-400 border-orange-500/30' },
      'finals': { label: 'Finals', className: 'bg-red-500/20 text-red-400 border-red-500/30' },
      'completed': { label: 'Completed', className: 'bg-muted text-muted-foreground' }
    };
    const config = statusConfig[status] || { label: status, className: 'bg-muted text-muted-foreground' };
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-6xl mx-auto">
          <Skeleton className="h-64 w-full rounded-xl mb-6" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="px-4 md:px-8 py-16 text-center">
        <h1 className="font-unbounded text-2xl mb-4">Tournament not found</h1>
        <Button onClick={() => navigate('/tournaments')}>Back to Tournaments</Button>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-8 py-8" data-testid="tournament-page">
      <div className="max-w-6xl mx-auto">
        {/* Back Button */}
        <Button
          variant="ghost"
          className="mb-6 gap-2"
          onClick={() => navigate('/tournaments')}
        >
          <ArrowLeft className="w-4 h-4" />
          All Tournaments
        </Button>

        {/* Tournament Header */}
        <Card className={`mb-6 overflow-hidden ${getTierConfig(tournament.tier).border}`}>
          <div className={`h-32 ${
            tournament.tier === 'Elite' ? 'bg-gradient-to-r from-yellow-500 via-amber-500 to-yellow-600' :
            tournament.tier === 'Advance' ? 'bg-gradient-to-r from-purple-500 via-pink-500 to-purple-600' :
            'bg-gradient-to-r from-neon-violet via-primary to-neon-cyan'
          }`} />
          <CardContent className="p-6 -mt-12">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  {getStatusBadge(tournament.status)}
                  {(() => {
                    const tierConfig = getTierConfig(tournament.tier);
                    const TierIcon = tierConfig.icon;
                    return (
                      <Badge className={tierConfig.color}>
                        <TierIcon className="w-3 h-3 mr-1" />
                        {tournament.tier || 'Standard'} - ${tournament.registration_fee} Entry
                      </Badge>
                    );
                  })()}
                </div>
                <h1 className="font-unbounded font-bold text-3xl mb-2 mt-3">{tournament.name}</h1>
                <Badge variant="outline">{tournament.category_name}</Badge>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground mb-1">
                  {tournament.status === 'registration' ? 'Current Prize Pool' : 'Prize Pool'}
                </p>
                <p className="font-unbounded font-bold text-4xl text-gradient">
                  ${(tournament.prize_pool || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                </p>
                {tournament.status === 'registration' && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Projected: ${((tournament.max_participants || 32) * (tournament.registration_fee || 10) * 0.8).toLocaleString()} when full
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Countdown Timer (when tournament is active) */}
        {timeRemaining && timeRemaining > 0 && tournament.status !== 'registration' && tournament.status !== 'completed' && (
          <Card className="mb-6 bg-gradient-to-br from-primary/20 to-transparent border-primary/30">
            <CardContent className="p-6">
              <div className="flex items-center justify-center gap-4">
                <Timer className="w-8 h-8 text-primary animate-pulse" />
                <div className="text-center">
                  <p className="text-sm text-muted-foreground mb-1">{bracket?.round_name || 'Current Round'} Ends In</p>
                  <p className="font-unbounded font-bold text-4xl text-gradient">{formatTime(timeRemaining)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Contestant Video Manager - Show only for contestants in active tournaments (non-trivia) */}
        {user && isRegistered && tournament.status !== 'registration' && tournament.status !== 'completed' && tournament.category_slug !== 'trivia' && (
          <ContestantVideoManager
            tournamentId={id}
            currentRound={bracket?.current_round}
            onVideoUpdated={fetchTournament}
          />
        )}

        {/* Trivia Game - Show for trivia tournaments when user is a registered contestant */}
        {user && isRegistered && tournament.category_slug === 'trivia' && tournament.status !== 'registration' && tournament.status !== 'completed' && (
          <div className="mb-6">
            <TriviaGame
              tournamentId={id}
              onComplete={(results) => {
                toast.success(`Trivia completed! Score: ${results.final_score.toFixed(1)} points`);
                fetchTournament();
              }}
            />
          </div>
        )}

        {/* Trivia Info Card - Show for non-registered users viewing trivia tournaments */}
        {tournament.category_slug === 'trivia' && !isRegistered && tournament.status !== 'completed' && (
          <Card className="mb-6 border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
            <CardHeader>
              <CardTitle className="font-unbounded flex items-center gap-2">
                <Brain className="w-5 h-5 text-primary" />
                Trivia Challenge
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  This is a trivia tournament! Contestants answer 20 general knowledge questions with a 5-second time limit each.
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="p-3 bg-muted/30 rounded-lg text-center">
                    <p className="font-bold text-lg">20</p>
                    <p className="text-muted-foreground">Questions</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg text-center">
                    <p className="font-bold text-lg">5s</p>
                    <p className="text-muted-foreground">Per Question</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg text-center">
                    <p className="font-bold text-lg">1pt</p>
                    <p className="text-muted-foreground">Per Correct</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg text-center">
                    <p className="font-bold text-lg">+0.5</p>
                    <p className="text-muted-foreground">Speed Bonus</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Topics: History, Geography, Biology, Science, Current Events
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {/* Registration Fee */}
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Entry Fee</p>
                <p className="font-unbounded font-bold">${tournament.registration_fee}</p>
              </div>
            </CardContent>
          </Card>

          {/* Participants */}
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-neon-cyan/20 flex items-center justify-center">
                <Users className="w-5 h-5 text-neon-cyan" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Contestants</p>
                <p className="font-unbounded font-bold">
                  {bracket?.current_participants || 0}/{bracket?.max_participants || 32}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Current Round */}
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
                <Swords className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Current Stage</p>
                <p className="font-unbounded font-bold text-sm">
                  {tournament.status === 'registration' ? 'Registration' : 
                   tournament.status === 'completed' ? 'Completed' :
                   bracket?.round_name || 'Not Started'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Matchups */}
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                <Trophy className="w-5 h-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Active Matchups</p>
                <p className="font-unbounded font-bold">
                  {bracket?.current_matchups?.length || 0}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Registration Progress (only during registration phase) */}
        {tournament.status === 'registration' && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="font-unbounded flex items-center gap-2">
                <Users className="w-5 h-5" />
                Registration Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Progress value={fillPercentage} className="h-4 mb-3" />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{bracket?.current_participants || 0} registered</span>
                <span className="font-bold text-primary">{spotsLeft} spots remaining</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Tournament bracket will be generated and matches randomized when all {bracket?.max_participants || 32} spots are filled
              </p>
            </CardContent>
          </Card>
        )}

        {/* Tournament Bracket */}
        {tournament.status !== 'registration' && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="font-unbounded flex items-center gap-2">
                <Trophy className="w-5 h-5" />
                Tournament Bracket
              </CardTitle>
            </CardHeader>
            <CardContent className="p-2 md:p-4">
              <TournamentBracket
                bracket={bracket?.bracket || []}
                currentMatchups={bracket?.current_matchups || []}
                currentRound={bracket?.current_round}
                votedMatchups={votedMatchups}
                onVote={handleVote}
                canVote={user?.phone_verified && !voting}
                currentUserId={user?.id}
                winners={bracket?.winners || []}
              />
              
              {/* Phone verification notice */}
              {user && !user.phone_verified && tournament.status !== 'completed' && (
                <div className="mt-4 p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                  <p className="text-sm text-yellow-400 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Verify your phone number to vote in matchups. Go to your profile to verify.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Registration CTA */}
        {tournament.status === 'registration' && (
          <Card className="mb-6 bg-gradient-to-br from-primary/10 to-transparent border-primary/30">
            <CardContent className="p-6">
              {isRegistered ? (
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                    <Check className="w-8 h-8 text-green-500" />
                  </div>
                  <h3 className="font-unbounded font-bold text-xl mb-2">You're Registered!</h3>
                  <p className="text-muted-foreground">
                    Bracket will be generated when all {bracket?.max_participants || 32} spots are filled. Currently {spotsLeft} spots remaining.
                  </p>
                </div>
              ) : spotsLeft === 0 ? (
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="w-8 h-8 text-destructive" />
                  </div>
                  <h3 className="font-unbounded font-bold text-xl mb-2">Tournament Full</h3>
                  <p className="text-muted-foreground">Check back for upcoming tournaments</p>
                </div>
              ) : (
                <div className="text-center">
                  <h3 className="font-unbounded font-bold text-2xl mb-2">Ready to Compete?</h3>
                  <p className="text-muted-foreground mb-2">
                    Pay ${tournament.registration_fee} entry fee to secure your spot
                  </p>
                  <p className="text-sm text-primary mb-6 font-semibold">
                    Only {spotsLeft} spots remaining!
                  </p>
                  {user && user.wallet_balance < tournament.registration_fee && (
                    <p className="text-sm text-destructive mb-4">
                      Insufficient balance. You need ${(tournament.registration_fee - user.wallet_balance).toFixed(2)} more.
                    </p>
                  )}
                  <Button
                    size="lg"
                    className="glow-primary gap-2"
                    onClick={handleRegister}
                    disabled={registering}
                    data-testid="register-tournament-btn"
                  >
                    <Trophy className="w-5 h-5" />
                    {registering ? 'Registering...' : 'Register Now'}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Prize Distribution */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="font-unbounded flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              Prize Distribution
              {tournament.status === 'registration' && tournament.prize_pool === 0 && (
                <Badge variant="outline" className="ml-2 text-xs">Projected</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(() => {
              // Use actual prize pool, or projected if still in registration with no participants
              const displayPool = tournament.prize_pool > 0 
                ? tournament.prize_pool 
                : (tournament.max_participants || 32) * (tournament.registration_fee || 10) * 0.8;
              return (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-yellow-500/20 to-transparent">
                    <div className="flex items-center gap-3">
                      <Crown className="w-8 h-8 text-yellow-400" />
                      <span className="font-semibold">1st Place</span>
                    </div>
                    <span className="font-unbounded font-bold">${(displayPool * 0.5).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-gray-400/20 to-transparent">
                    <div className="flex items-center gap-3">
                      <Medal className="w-8 h-8 text-gray-300" />
                      <span className="font-semibold">2nd Place</span>
                    </div>
                    <span className="font-unbounded font-bold">${(displayPool * 0.3).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-amber-700/20 to-transparent">
                    <div className="flex items-center gap-3">
                      <Medal className="w-8 h-8 text-amber-600" />
                      <span className="font-semibold">3rd Place</span>
                    </div>
                    <span className="font-unbounded font-bold">${(displayPool * 0.2).toLocaleString()}</span>
                  </div>
                </div>
              );
            })()}
            {tournament.status === 'registration' && (
              <p className="text-xs text-muted-foreground mt-4 text-center">
                Prize pool grows as contestants register. 80% of each ${tournament.registration_fee || 10} entry fee goes to the pool.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Tournament Rules */}
        <Card>
          <CardHeader>
            <CardTitle className="font-unbounded flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Tournament Rules
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 mt-0.5 text-primary" />
                <span>32 contestants are randomly paired into head-to-head matchups</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 mt-0.5 text-primary" />
                <span>Each round lasts 24 hours - vote for your favorite in each matchup</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 mt-0.5 text-primary" />
                <span>Round 1: 16 matchups | Round 2: 8 | Quarter Finals: 4 | Semi Finals: 2</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 mt-0.5 text-primary" />
                <span>Finals: Championship match (1st/2nd) + 3rd Place match between semi-final losers</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 mt-0.5 text-primary" />
                <span>Contestant with more votes wins the matchup. Ties broken by gift count.</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 mt-0.5 text-primary" />
                <span>Phone verification required to cast votes</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TournamentPage;
