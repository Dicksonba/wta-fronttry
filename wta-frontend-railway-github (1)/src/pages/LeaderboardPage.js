import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { Trophy, Heart, DollarSign, Medal } from 'lucide-react';
import { Link } from 'react-router-dom';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const LeaderboardPage = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('votes');

  useEffect(() => {
    fetchLeaderboard();
  }, [category]);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/leaderboard?category=${category}&limit=20`);
      setLeaderboard(response.data);
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRankBadge = (rank) => {
    switch (rank) {
      case 1:
        return <span className="text-2xl">🥇</span>;
      case 2:
        return <span className="text-2xl">🥈</span>;
      case 3:
        return <span className="text-2xl">🥉</span>;
      default:
        return <span className="font-unbounded font-bold text-lg text-muted-foreground">#{rank}</span>;
    }
  };

  const getRankBackground = (rank) => {
    switch (rank) {
      case 1:
        return 'bg-gradient-to-r from-yellow-500/20 via-transparent to-transparent border-yellow-500/30';
      case 2:
        return 'bg-gradient-to-r from-gray-400/20 via-transparent to-transparent border-gray-400/30';
      case 3:
        return 'bg-gradient-to-r from-amber-700/20 via-transparent to-transparent border-amber-700/30';
      default:
        return '';
    }
  };

  const getStatValue = (user) => {
    switch (category) {
      case 'votes':
        return user.total_votes_received || 0;
      case 'wins':
        return user.total_wins || 0;
      case 'earnings':
        return user.wallet_balance || 0;
      default:
        return 0;
    }
  };

  const getStatLabel = () => {
    switch (category) {
      case 'votes':
        return 'votes';
      case 'wins':
        return 'wins';
      case 'earnings':
        return 'coins';
      default:
        return '';
    }
  };

  const getStatIcon = () => {
    switch (category) {
      case 'votes':
        return <Heart className="w-5 h-5 text-accent" />;
      case 'wins':
        return <Trophy className="w-5 h-5 text-yellow-500" />;
      case 'earnings':
        return <DollarSign className="w-5 h-5 text-neon-cyan" />;
      default:
        return null;
    }
  };

  return (
    <div className="px-4 md:px-8 py-8" data-testid="leaderboard-page">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-yellow-500/30 to-amber-600/30 flex items-center justify-center mx-auto mb-4">
            <Medal className="w-10 h-10 text-yellow-500" />
          </div>
          <h1 className="font-unbounded font-bold text-3xl md:text-4xl mb-2">
            <span className="text-gradient">Leaderboard</span>
          </h1>
          <p className="text-muted-foreground">Top performers in the World Talent Arena</p>
        </div>

        {/* Category Tabs */}
        <Tabs value={category} onValueChange={setCategory} className="mb-6">
          <TabsList className="grid w-full grid-cols-3 max-w-md mx-auto">
            <TabsTrigger value="votes" className="gap-2" data-testid="tab-votes">
              <Heart className="w-4 h-4" />
              Votes
            </TabsTrigger>
            <TabsTrigger value="wins" className="gap-2" data-testid="tab-wins">
              <Trophy className="w-4 h-4" />
              Wins
            </TabsTrigger>
            <TabsTrigger value="earnings" className="gap-2" data-testid="tab-earnings">
              <DollarSign className="w-4 h-4" />
              Coins
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Leaderboard List */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(10)].map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : leaderboard.length === 0 ? (
          <Card className="text-center py-16">
            <CardContent>
              <Trophy className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="font-unbounded text-xl mb-2">No data yet</h3>
              <p className="text-muted-foreground">Be the first to compete and claim the top spot!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {leaderboard.map((user) => (
              <Link key={user.id} to={`/profile/${user.id}`}>
                <Card
                  className={`hover:border-primary/50 transition-all cursor-pointer ${getRankBackground(user.rank)}`}
                  data-testid={`leaderboard-${user.rank}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      {/* Rank */}
                      <div className="w-12 flex justify-center">
                        {getRankBadge(user.rank)}
                      </div>

                      {/* Avatar */}
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={user.avatar_url} />
                        <AvatarFallback className="bg-primary/20 text-primary">
                          {user.display_name?.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>

                      {/* User Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate">{user.display_name}</h3>
                        <p className="text-sm text-muted-foreground">@{user.username}</p>
                      </div>

                      {/* Stats */}
                      <div className="flex items-center gap-2">
                        {getStatIcon()}
                        <div className="text-right">
                          <p className="font-unbounded font-bold text-xl">
                            {getStatValue(user).toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground">{getStatLabel()}</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}

        {/* Bottom Info */}
        <div className="mt-8 text-center text-sm text-muted-foreground">
          <p>Leaderboard updates in real-time based on battle performance</p>
        </div>
      </div>
    </div>
  );
};

export default LeaderboardPage;
