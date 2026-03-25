import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Skeleton } from '../components/ui/skeleton';
import { toast } from 'sonner';
import { Copy, Share2, Gift, Users, DollarSign, CheckCircle2, Clock, UserPlus } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ReferralPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [referralData, setReferralData] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/auth?redirect=/referrals');
      return;
    }
    fetchReferralData();
    fetchReferrals();
  }, [user]);

  const fetchReferralData = async () => {
    try {
      const response = await axios.get(`${API}/referrals/my-code`);
      setReferralData(response.data);
    } catch (error) {
      console.error('Failed to fetch referral data:', error);
      toast.error('Failed to load referral data');
    } finally {
      setLoading(false);
    }
  };

  const fetchReferrals = async () => {
    try {
      const response = await axios.get(`${API}/referrals/list`);
      setReferrals(response.data.referrals);
    } catch (error) {
      console.error('Failed to fetch referrals:', error);
    }
  };

  const copyReferralLink = () => {
    const link = `${window.location.origin}${referralData?.referral_link}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success('Referral link copied to clipboard!');
    setTimeout(() => setCopied(false), 3000);
  };

  const shareReferral = async () => {
    const link = `${window.location.origin}${referralData?.referral_link}`;
    const shareData = {
      title: 'Join World Talent Arena!',
      text: `Join me on World Talent Arena and compete to win prizes! Use my referral code: ${referralData?.referral_code}`,
      url: link
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        if (error.name !== 'AbortError') {
          copyReferralLink();
        }
      }
    } else {
      copyReferralLink();
    }
  };

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <Skeleton className="h-48 w-full rounded-xl mb-6" />
          <Skeleton className="h-32 w-full rounded-xl mb-6" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-8 py-8" data-testid="referral-page">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="font-unbounded font-bold text-3xl mb-2">Invite Friends & Earn</h1>
          <p className="text-muted-foreground">
            Share your referral link and earn {referralData?.bonus_per_referral} coins when your friends join a tournament!
          </p>
        </div>

        {/* Referral Code Card */}
        <Card className="mb-6 bg-gradient-to-br from-primary/10 via-transparent to-neon-cyan/10 border-primary/30">
          <CardHeader>
            <CardTitle className="font-unbounded flex items-center gap-2">
              <Gift className="w-5 h-5 text-primary" />
              Your Referral Code
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Input
                readOnly
                value={referralData?.referral_code || ''}
                className="font-mono text-lg text-center tracking-wider bg-background/50"
                data-testid="referral-code-input"
              />
              <Button
                onClick={copyReferralLink}
                variant={copied ? 'default' : 'outline'}
                className="gap-2 min-w-[100px]"
                data-testid="copy-referral-btn"
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy
                  </>
                )}
              </Button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={shareReferral}
                className="flex-1 glow-primary gap-2"
                data-testid="share-referral-btn"
              >
                <Share2 className="w-4 h-4" />
                Share Referral Link
              </Button>
            </div>

            <p className="text-sm text-muted-foreground text-center">
              Your friends will use this code when signing up
            </p>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <Users className="w-6 h-6 mx-auto mb-2 text-primary" />
              <p className="font-unbounded font-bold text-2xl">{referralData?.stats?.total_referrals || 0}</p>
              <p className="text-sm text-muted-foreground">Total Referrals</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-center">
              <Clock className="w-6 h-6 mx-auto mb-2 text-yellow-500" />
              <p className="font-unbounded font-bold text-2xl">{referralData?.stats?.pending || 0}</p>
              <p className="text-sm text-muted-foreground">Pending</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-center">
              <CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-green-500" />
              <p className="font-unbounded font-bold text-2xl">{referralData?.stats?.active || 0}</p>
              <p className="text-sm text-muted-foreground">Active</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-center">
              <DollarSign className="w-6 h-6 mx-auto mb-2 text-neon-cyan" />
              <p className="font-unbounded font-bold text-2xl">{referralData?.stats?.earned?.toFixed(0) || 0}</p>
              <p className="text-sm text-muted-foreground">Coins Earned</p>
            </CardContent>
          </Card>
        </div>

        {/* How It Works */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="font-unbounded">How It Works</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mb-3">
                  <span className="font-unbounded font-bold text-primary">1</span>
                </div>
                <h4 className="font-semibold mb-1">Share Your Code</h4>
                <p className="text-sm text-muted-foreground">
                  Share your unique referral code with friends
                </p>
              </div>

              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mb-3">
                  <span className="font-unbounded font-bold text-primary">2</span>
                </div>
                <h4 className="font-semibold mb-1">Friends Sign Up</h4>
                <p className="text-sm text-muted-foreground">
                  They use your code when creating an account
                </p>
              </div>

              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mb-3">
                  <span className="font-unbounded font-bold text-primary">3</span>
                </div>
                <h4 className="font-semibold mb-1">Earn Rewards</h4>
                <p className="text-sm text-muted-foreground">
                  Get {referralData?.bonus_per_referral} coins when they join a tournament!
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Referral List */}
        <Card>
          <CardHeader>
            <CardTitle className="font-unbounded flex items-center gap-2">
              <UserPlus className="w-5 h-5" />
              Your Referrals
            </CardTitle>
            <CardDescription>People who signed up using your code</CardDescription>
          </CardHeader>
          <CardContent>
            {referrals.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-border rounded-xl">
                <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="font-semibold mb-2">No referrals yet</h3>
                <p className="text-muted-foreground mb-4">
                  Share your code to start earning rewards!
                </p>
                <Button onClick={shareReferral} className="gap-2">
                  <Share2 className="w-4 h-4" />
                  Share Now
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {referrals.map((referral, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/30"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={referral.user?.avatar_url} />
                        <AvatarFallback className="bg-primary text-primary-foreground">
                          {referral.user?.display_name?.charAt(0).toUpperCase() || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{referral.user?.display_name || 'Unknown'}</p>
                        <p className="text-sm text-muted-foreground">
                          Joined {new Date(referral.referred_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {referral.bonus_paid ? (
                        <Badge className="bg-green-500/20 text-green-500 border-green-500/30">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Earned
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-yellow-500/30 text-yellow-500">
                          <Clock className="w-3 h-3 mr-1" />
                          Pending
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReferralPage;
