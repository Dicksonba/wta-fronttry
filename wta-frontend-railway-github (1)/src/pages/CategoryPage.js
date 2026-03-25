import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { Play, Users, Gift, ArrowLeft } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CategoryPage = () => {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [competitions, setCompetitions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [slug]);

  const fetchData = async () => {
    try {
      const catRes = await axios.get(`${API}/categories/${slug}`);
      setCategory(catRes.data);
      
      const compRes = await axios.get(`${API}/competitions?category_id=${catRes.data.id}`);
      setCompetitions(compRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-64 w-full rounded-xl mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="aspect-video rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="px-4 md:px-8 py-16 text-center">
        <h1 className="font-unbounded text-2xl mb-4">Category not found</h1>
        <Link to="/categories">
          <Button>Back to Categories</Button>
        </Link>
      </div>
    );
  }

  return (
    <div data-testid="category-page">
      {/* Hero */}
      <div className="relative h-64 md:h-80 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${category.image_url})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent" />
        </div>
        <div className="relative z-10 h-full flex flex-col justify-end p-4 md:p-8 max-w-7xl mx-auto">
          <Link to="/categories" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4 w-fit">
            <ArrowLeft className="w-4 h-4" />
            All Categories
          </Link>
          <h1 className="font-unbounded font-bold text-4xl md:text-5xl mb-2">{category.name}</h1>
          <p className="text-muted-foreground text-lg">{category.description}</p>
        </div>
      </div>

      {/* Competitions Grid */}
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-unbounded font-bold text-xl">
              {competitions.length} Competition{competitions.length !== 1 ? 's' : ''}
            </h2>
            <Link to="/upload">
              <Button className="glow-primary gap-2" data-testid="submit-entry-btn">
                <Play className="w-4 h-4" />
                Submit Entry
              </Button>
            </Link>
          </div>

          {competitions.length === 0 ? (
            <div className="text-center py-16 border border-dashed border-border rounded-xl">
              <p className="text-muted-foreground mb-4">No competitions yet in this category</p>
              <Link to="/upload">
                <Button>Be the first to compete</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {competitions.map((comp) => (
                <Link key={comp.id} to={`/competition/${comp.id}`}>
                  <Card
                    className="overflow-hidden border-white/5 hover:border-primary/30 transition-all group cursor-pointer"
                    data-testid={`comp-${comp.id}`}
                  >
                    <div className="relative aspect-video bg-muted">
                      {comp.thumbnail_url ? (
                        <img src={comp.thumbnail_url} alt={comp.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
                          <Play className="w-12 h-12 text-muted-foreground" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <Button size="sm" className="glow-primary">
                          <Play className="w-4 h-4 mr-2" />
                          Watch
                        </Button>
                      </div>
                      <Badge className="absolute top-2 left-2 bg-background/80">
                        {comp.status}
                      </Badge>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold mb-2 line-clamp-1">{comp.title}</h3>
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{comp.description}</p>
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>{comp.contestant_name}</span>
                        <div className="flex items-center gap-4">
                          <span className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {comp.vote_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <Gift className="w-4 h-4" />
                            {comp.gift_count}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CategoryPage;
