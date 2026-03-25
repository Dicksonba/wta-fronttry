import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { Trophy, Users, DollarSign, Calendar, ArrowRight, Star, Crown, Sparkles, Mic, Music, Sword, Brain, Lightbulb, Laugh } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TournamentsPage = () => {
  const [tournaments, setTournaments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTier, setSelectedTier] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    fetchTournaments();
    fetchCategories();
  }, []);

  const fetchTournaments = async () => {
    try {
      const response = await axios.get(`${API}/tournaments`);
      setTournaments(response.data);
    } catch (error) {
      console.error('Failed to fetch tournaments:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const getCategoryIcon = (slug) => {
    switch (slug) {
      case 'singing': return Mic;
      case 'dancing': return Music;
      case 'rap': return Sword;
      case 'trivia': return Brain;
      case 'inventions': return Lightbulb;
      case 'comedy': return Laugh;
      default: return Trophy;
    }
  };

  const getTierConfig = (tier) => {
    switch (tier) {
      case 'Elite':
        return { 
          color: 'bg-gradient-to-r from-yellow-500 to-amber-500 text-black', 
          icon: Crown,
          border: 'border-yellow-500/50 shadow-lg shadow-yellow-500/20'
        };
      case 'Advance':
        return { 
          color: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white', 
          icon: Sparkles,
          border: 'border-purple-500/50 shadow-lg shadow-purple-500/20'
        };
      default:
        return { 
          color: 'bg-primary/20 text-primary', 
          icon: Star,
          border: ''
        };
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'registration':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'round_1':
      case 'round_2':
        return 'bg-neon-violet/20 text-neon-violet border-neon-violet/30';
      case 'quarter_finals':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'semi_finals':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'finals':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'completed':
        return 'bg-muted text-muted-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'registration': return 'Open for Registration';
      case 'round_1': return 'Round 1 - Voting';
      case 'round_2': return 'Round 2 - Voting';
      case 'quarter_finals': return 'Quarter Finals';
      case 'semi_finals': return 'Semi Finals';
      case 'finals': return 'Finals';
      case 'completed': return 'Completed';
      default: return status;
    }
  };

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-10 w-64 mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const filteredTournaments = tournaments
    .filter(t => selectedTier === 'all' || (t.tier || 'Standard') === selectedTier)
    .filter(t => selectedCategory === 'all' || t.category_name === selectedCategory);

  return (
    <div className="px-4 md:px-8 py-8" data-testid="tournaments-page">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="font-unbounded font-bold text-3xl md:text-4xl mb-2">
            <Trophy className="inline w-10 h-10 mr-3 text-primary" />
            World <span className="text-gradient">Tournaments</span>
          </h1>
          <p className="text-muted-foreground">
            Compete in official tournaments for prizes and glory. Single elimination until semi-finals - top 3 win rewards!
          </p>
        </div>

        {/* Category Filter */}
        <div className="mb-4">
          <p className="text-sm text-muted-foreground mb-2">Filter by Category</p>
          <div className="flex flex-wrap gap-2">
            <Button 
              variant={selectedCategory === 'all' ? 'default' : 'outline'} 
              size="sm"
              onClick={() => setSelectedCategory('all')}
            >
              All Categories
            </Button>
            {categories.map(cat => {
              const Icon = getCategoryIcon(cat.slug);
              return (
                <Button 
                  key={cat.id}
                  variant={selectedCategory === cat.name ? 'default' : 'outline'} 
                  size="sm"
                  onClick={() => setSelectedCategory(cat.name)}
                  className="gap-2"
                  data-testid={`filter-${cat.slug}`}
                >
                  <Icon className="w-4 h-4" /> {cat.name}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Tier Filter */}
        <div className="flex flex-wrap gap-3 mb-6">
          <Button 
            variant={selectedTier === 'all' ? 'default' : 'outline'} 
            size="sm"
            onClick={() => setSelectedTier('all')}
          >
            All Tiers
          </Button>
          <Button 
            variant={selectedTier === 'Standard' ? 'default' : 'outline'} 
            size="sm"
            onClick={() => setSelectedTier('Standard')}
            className="gap-2"
          >
            <Star className="w-4 h-4" /> Standard ($10)
          </Button>
          <Button 
            variant={selectedTier === 'Advance' ? 'default' : 'outline'} 
            size="sm"
            onClick={() => setSelectedTier('Advance')}
            className="gap-2"
          >
            <Sparkles className="w-4 h-4" /> Advance ($50)
          </Button>
          <Button 
            variant={selectedTier === 'Elite' ? 'default' : 'outline'} 
            size="sm"
            onClick={() => setSelectedTier('Elite')}
            className="gap-2"
          >
            <Crown className="w-4 h-4" /> Elite ($100)
          </Button>
        </div>

        {filteredTournaments.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-xl">
            <Trophy className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="font-unbounded text-xl mb-2">No tournaments available</h2>
            <p className="text-muted-foreground">Check back soon for upcoming tournaments</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTournaments.map((tournament) => {
              const tierConfig = getTierConfig(tournament.tier);
              const TierIcon = tierConfig.icon;
              const CategoryIcon = getCategoryIcon(categories.find(c => c.name === tournament.category_name)?.slug);
              return (
              <Card
                key={tournament.id}
                className={`overflow-hidden border-white/5 hover:border-primary/30 transition-all group ${tierConfig.border}`}
                data-testid={`tournament-${tournament.id}`}
              >
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(tournament.status)}>
                        {getStatusLabel(tournament.status)}
                      </Badge>
                      <Badge className={tierConfig.color}>
                        <TierIcon className="w-3 h-3 mr-1" />
                        {tournament.tier || 'Standard'}
                      </Badge>
                    </div>
                    <Badge variant="outline" className="gap-1">
                      <CategoryIcon className="w-3 h-3" />
                      {tournament.category_name}
                    </Badge>
                  </div>
                  <CardTitle className="font-unbounded text-xl mt-3">{tournament.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <span>
                        {tournament.current_participants}/{tournament.max_participants} players
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <DollarSign className="w-4 h-4 text-muted-foreground" />
                      <span>${tournament.registration_fee} entry</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm col-span-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span>Starts {new Date(tournament.start_date).toLocaleDateString()}</span>
                    </div>
                    {tournament.status === 'registration' && (
                      <div className="col-span-2 mt-1">
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-primary to-neon-cyan transition-all"
                            style={{ width: `${(tournament.current_participants / tournament.max_participants) * 100}%` }}
                          />
                        </div>
                        <p className="text-xs text-primary mt-1 font-semibold">
                          {tournament.max_participants - tournament.current_participants} spots remaining
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-border">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-sm text-muted-foreground">
                        {tournament.status === 'registration' && tournament.prize_pool === 0 ? 'Projected Pool' : 'Prize Pool'}
                      </span>
                      <span className="font-unbounded font-bold text-2xl text-gradient">
                        ${(tournament.prize_pool > 0 
                          ? tournament.prize_pool 
                          : (tournament.max_participants || 32) * (tournament.registration_fee || 10) * 0.8
                        ).toLocaleString()}
                      </span>
                    </div>

                    <Link to={`/tournaments/${tournament.id}`}>
                      <Button className="w-full glow-primary-hover gap-2" data-testid={`join-${tournament.id}`}>
                        {tournament.status === 'registration' ? 'Register Now' : 
                         tournament.status === 'completed' ? 'View Results' : 'View & Vote'}
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
              );
            })}
          </div>
        )}

        {/* Info Section */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-gradient-to-br from-neon-violet/10 to-transparent border-neon-violet/20">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-neon-violet/20 flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-6 h-6 text-neon-violet" />
              </div>
              <h3 className="font-unbounded font-bold text-lg mb-2">1st Place</h3>
              <p className="text-muted-foreground text-sm">50% of prize pool + Trophy badge</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-neon-cyan/10 to-transparent border-neon-cyan/20">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-neon-cyan/20 flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-6 h-6 text-neon-cyan" />
              </div>
              <h3 className="font-unbounded font-bold text-lg mb-2">2nd Place</h3>
              <p className="text-muted-foreground text-sm">30% of prize pool + Silver badge</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-neon-pink/10 to-transparent border-neon-pink/20">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-unbounded font-bold text-lg mb-2">3rd Place</h3>
              <p className="text-muted-foreground text-sm">20% of prize pool + Bronze badge</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TournamentsPage;
