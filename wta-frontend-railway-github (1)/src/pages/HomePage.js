import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Play, Trophy, Users, Flame, ChevronRight, Zap, Search, X, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const HomePage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [featuredBattle, setFeaturedBattle] = useState(null);
  const [competitions, setCompetitions] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // User search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  // Debounced user search
  const searchUsers = useCallback(async (query) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }
    
    setIsSearching(true);
    try {
      const response = await axios.get(`${API}/users/search?q=${encodeURIComponent(query)}&limit=8`);
      setSearchResults(response.data);
      setShowSearchResults(true);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      searchUsers(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, searchUsers]);

  const handleUserClick = (userId) => {
    setShowSearchResults(false);
    setSearchQuery('');
    navigate(`/profile/${userId}`);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setShowSearchResults(false);
  };

  const fetchData = async () => {
    try {
      const [catRes, battleRes, compRes] = await Promise.all([
        axios.get(`${API}/categories`),
        axios.get(`${API}/battles/featured/current`),
        axios.get(`${API}/competitions?limit=6`)
      ]);
      setCategories(catRes.data);
      setFeaturedBattle(battleRes.data);
      setCompetitions(compRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen" data-testid="home-page">
      {/* Hero Section */}
      <section className="relative h-[70vh] md:h-[80vh] overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ 
            backgroundImage: 'url(https://images.unsplash.com/photo-1639323252699-23cd48cccea6?crop=entropy&cs=srgb&fm=jpg&q=85)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        </div>
        
        <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-4">
          <Badge className="mb-4 bg-primary/20 text-primary border-primary/30" data-testid="hero-badge">
            <Flame className="w-3 h-3 mr-1" />
            LIVE BATTLES NOW
          </Badge>
          
          <h1 className="font-unbounded font-black text-4xl sm:text-5xl lg:text-7xl mb-4 tracking-tight">
            <span className="text-gradient">COMPETE.</span>
            <br />
            <span className="text-foreground">DOMINATE.</span>
            <br />
            <span className="text-neon-cyan">WIN.</span>
          </h1>
          
          <p className="text-muted-foreground text-base md:text-lg max-w-xl mb-6">
            The ultimate arena for talent battles. Sing, dance, rap, or innovate your way to glory.
          </p>

          {/* User Search Bar */}
          <div className="relative w-full max-w-md mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search users by username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchQuery.length >= 2 && setShowSearchResults(true)}
                className="pl-10 pr-10 h-12 bg-background/80 backdrop-blur-sm border-white/20 focus:border-primary/50 text-base"
                data-testid="user-search-input"
              />
              {searchQuery && (
                <button 
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : <X className="w-5 h-5" />}
                </button>
              )}
            </div>
            
            {/* Search Results Dropdown */}
            {showSearchResults && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-lg shadow-xl z-50 max-h-80 overflow-y-auto" data-testid="search-results">
                {searchResults.map((result) => (
                  <div
                    key={result.id}
                    onClick={() => handleUserClick(result.id)}
                    className="flex items-center gap-3 p-3 hover:bg-muted/50 cursor-pointer transition-colors first:rounded-t-lg last:rounded-b-lg"
                    data-testid={`search-result-${result.id}`}
                  >
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={result.avatar_url} alt={result.username} />
                      <AvatarFallback className="bg-primary/20 text-primary">
                        {result.username?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 text-left">
                      <p className="font-medium">{result.display_name || result.username}</p>
                      <p className="text-sm text-muted-foreground">@{result.username}</p>
                    </div>
                    {result.is_contestant && (
                      <Badge variant="outline" className="text-xs">Contestant</Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
            
            {/* No Results */}
            {showSearchResults && searchQuery.length >= 2 && searchResults.length === 0 && !isSearching && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-lg shadow-xl z-50 p-4 text-center text-muted-foreground">
                No users found for "{searchQuery}"
              </div>
            )}
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4">
            {featuredBattle ? (
              <Link to={`/battle/${featuredBattle.id}`}>
                <Button size="lg" className="glow-primary text-lg px-8 gap-2" data-testid="watch-battle-btn">
                  <Play className="w-5 h-5" />
                  Watch Live Battle
                </Button>
              </Link>
            ) : (
              <Link to="/categories">
                <Button size="lg" className="glow-primary text-lg px-8 gap-2" data-testid="explore-btn">
                  <Zap className="w-5 h-5" />
                  Explore Battles
                </Button>
              </Link>
            )}
            <Link to="/tournaments">
              <Button size="lg" variant="outline" className="text-lg px-8 gap-2" data-testid="tournaments-btn">
                <Trophy className="w-5 h-5" />
                Join Tournament
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="px-4 md:px-8 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="font-unbounded font-bold text-2xl md:text-3xl">Battle Categories</h2>
            <Link to="/categories">
              <Button variant="ghost" className="gap-2" data-testid="see-all-categories">
                See All <ChevronRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {categories.map((category) => (
              <Link key={category.id} to={`/categories/${category.slug}`}>
                <Card 
                  className="group relative aspect-square overflow-hidden border-white/5 hover:border-primary/50 transition-all cursor-pointer"
                  data-testid={`category-${category.slug}`}
                >
                  <div 
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                    style={{ backgroundImage: `url(${category.image_url})` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                  <CardContent className="relative h-full flex flex-col justify-end p-4">
                    <h3 className="font-unbounded font-bold text-lg text-white">{category.name}</h3>
                    <p className="text-sm text-white/70">{category.active_competitions || 0} active</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Battle Section */}
      {featuredBattle && (
        <section className="px-4 md:px-8 py-12 bg-muted/30">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
              <h2 className="font-unbounded font-bold text-2xl md:text-3xl">Live Battle</h2>
            </div>

            <Link to={`/battle/${featuredBattle.id}`}>
              <Card className="overflow-hidden border-primary/30 hover:border-primary/50 transition-all" data-testid="featured-battle">
                <CardContent className="p-0">
                  <div className="grid md:grid-cols-2 gap-0">
                    {/* Contestant A */}
                    <div className="relative p-6 md:p-8 bg-gradient-to-br from-neon-violet/20 to-transparent">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="w-16 h-16 rounded-full bg-neon-violet/30 flex items-center justify-center text-2xl font-bold">
                          {featuredBattle.contestant_a?.name?.charAt(0) || 'A'}
                        </div>
                        <div>
                          <p className="font-unbounded font-bold text-xl">{featuredBattle.contestant_a?.name || 'Contestant A'}</p>
                          <p className="text-muted-foreground">{featuredBattle.votes_a} votes</p>
                        </div>
                      </div>
                    </div>

                    {/* VS Divider */}
                    <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                      <div className="vs-badge w-16 h-16 rounded-full flex items-center justify-center">
                        <span className="font-unbounded font-black text-xl text-white">VS</span>
                      </div>
                    </div>

                    {/* Contestant B */}
                    <div className="relative p-6 md:p-8 bg-gradient-to-bl from-neon-cyan/20 to-transparent">
                      <div className="flex items-center gap-4 mb-4 md:flex-row-reverse md:text-right">
                        <div className="w-16 h-16 rounded-full bg-neon-cyan/30 flex items-center justify-center text-2xl font-bold">
                          {featuredBattle.contestant_b?.name?.charAt(0) || 'B'}
                        </div>
                        <div>
                          <p className="font-unbounded font-bold text-xl">{featuredBattle.contestant_b?.name || 'Contestant B'}</p>
                          <p className="text-muted-foreground">{featuredBattle.votes_b} votes</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Watch Button */}
                  <div className="p-4 bg-card border-t border-border flex justify-center">
                    <Button className="glow-primary gap-2">
                      <Play className="w-4 h-4" />
                      Watch & Vote Now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>
        </section>
      )}

      {/* Recent Competitions */}
      {competitions.length > 0 && (
        <section className="px-4 md:px-8 py-12">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <h2 className="font-unbounded font-bold text-2xl md:text-3xl">Trending Videos</h2>
              <Link to="/categories">
                <Button variant="ghost" className="gap-2">
                  See All <ChevronRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {competitions.map((comp) => (
                <Card key={comp.id} className="overflow-hidden border-white/5 hover:border-primary/30 transition-all" data-testid={`competition-${comp.id}`}>
                  <div className="relative aspect-video bg-muted">
                    {comp.thumbnail_url ? (
                      <img src={comp.thumbnail_url} alt={comp.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
                        <Play className="w-12 h-12 text-muted-foreground" />
                      </div>
                    )}
                    <Badge className="absolute top-2 right-2 bg-background/80">{comp.category_name}</Badge>
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-2 line-clamp-1">{comp.title}</h3>
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <span>{comp.contestant_name}</span>
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {comp.vote_count}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      {!user && (
        <section className="px-4 md:px-8 py-16 bg-gradient-to-r from-neon-violet/10 via-transparent to-neon-cyan/10">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="font-unbounded font-bold text-3xl md:text-4xl mb-4">
              Ready to <span className="text-gradient">Compete?</span>
            </h2>
            <p className="text-muted-foreground text-lg mb-8">
              Join thousands of contestants battling for glory, fame, and rewards.
            </p>
            <Link to="/auth">
              <Button size="lg" className="glow-primary text-lg px-8" data-testid="cta-signup">
                Create Account
              </Button>
            </Link>
          </div>
        </section>
      )}
    </div>
  );
};

export default HomePage;
