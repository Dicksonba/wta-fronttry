import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { toast } from 'sonner';
import { Wallet, Coins, CheckCircle, ArrowLeft, Sparkles, ArrowUpRight } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const WalletPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, refreshUser } = useAuth();
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(null);
  const [checkingPayment, setCheckingPayment] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/auth?redirect=/wallet');
      return;
    }
    fetchPackages();
    
    // Check for payment return
    const sessionId = searchParams.get('session_id');
    if (sessionId) {
      pollPaymentStatus(sessionId);
    }
  }, [user]);

  const fetchPackages = async () => {
    try {
      const response = await axios.get(`${API}/wallet/packages`);
      setPackages(response.data);
    } catch (error) {
      console.error('Failed to fetch packages:', error);
    } finally {
      setLoading(false);
    }
  };

  const pollPaymentStatus = async (sessionId, attempts = 0) => {
    const maxAttempts = 10;
    const pollInterval = 2000;

    if (attempts >= maxAttempts) {
      toast.info('Payment verification taking longer than expected. Check back later.');
      return;
    }

    setCheckingPayment(true);
    try {
      const response = await axios.get(`${API}/wallet/status/${sessionId}`);
      
      if (response.data.status === 'paid' || response.data.payment_status === 'paid') {
        toast.success(`Payment successful! ${response.data.coins_added} coins added to your wallet!`);
        await refreshUser();
        // Clear the session_id from URL
        window.history.replaceState({}, document.title, '/wallet');
        setCheckingPayment(false);
        return;
      }

      if (response.data.status === 'expired') {
        toast.error('Payment session expired. Please try again.');
        setCheckingPayment(false);
        return;
      }

      // Continue polling
      setTimeout(() => pollPaymentStatus(sessionId, attempts + 1), pollInterval);
    } catch (error) {
      console.error('Failed to check payment status:', error);
      setTimeout(() => pollPaymentStatus(sessionId, attempts + 1), pollInterval);
    }
  };

  const handlePurchase = async (packageId) => {
    setPurchasing(packageId);
    try {
      const response = await axios.post(`${API}/wallet/topup`, {
        package_id: packageId,
        origin_url: window.location.origin
      });
      
      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to initiate purchase');
      setPurchasing(null);
    }
  };

  if (!user) return null;

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <Skeleton className="h-32 w-full rounded-xl mb-6" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-48 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-8 py-8" data-testid="wallet-page">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <Button
          variant="ghost"
          className="mb-6 gap-2"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>

        {/* Checking Payment */}
        {checkingPayment && (
          <Card className="mb-6 bg-gradient-to-r from-primary/20 to-transparent border-primary/30">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="animate-spin">
                <Coins className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Verifying your payment...</h3>
                <p className="text-sm text-muted-foreground">Please wait while we confirm your purchase</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Wallet Balance */}
        <Card className="mb-8 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-neon-violet via-primary to-neon-cyan" />
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-neon-violet to-neon-cyan flex items-center justify-center">
                  <Wallet className="w-8 h-8 text-white" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Your Balance</p>
                  <p className="font-unbounded font-bold text-4xl">{user.wallet_balance?.toLocaleString() || 0}</p>
                  <p className="text-sm text-muted-foreground">coins (${((user.wallet_balance || 0) * 0.01).toFixed(2)} USD)</p>
                </div>
              </div>
              <Link to="/withdraw">
                <Button variant="outline" className="gap-2" data-testid="withdraw-link">
                  <ArrowUpRight className="w-4 h-4" />
                  Withdraw Funds
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Coin Packages */}
        <div className="mb-6">
          <h2 className="font-unbounded font-bold text-2xl mb-2">Buy Coins</h2>
          <p className="text-muted-foreground">Use coins to send gifts and register for tournaments</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {packages.map((pkg, index) => (
            <Card
              key={pkg.id}
              className={`relative overflow-hidden transition-all hover:border-primary/50 ${
                index === 1 ? 'border-primary/50 ring-2 ring-primary/20' : 'border-white/10'
              }`}
              data-testid={`package-${pkg.id}`}
            >
              {index === 1 && (
                <Badge className="absolute top-3 right-3 bg-primary gap-1">
                  <Sparkles className="w-3 h-3" />
                  Popular
                </Badge>
              )}
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/30 to-secondary/30 flex items-center justify-center">
                    <Coins className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="font-unbounded text-xl">{pkg.coins.toLocaleString()}</CardTitle>
                    <p className="text-sm text-muted-foreground">coins</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-3xl font-bold">${pkg.price}</span>
                  <span className="text-sm text-muted-foreground">
                    ${(pkg.price / pkg.coins * 100).toFixed(1)} per 100
                  </span>
                </div>
                <Button
                  className={`w-full gap-2 ${index === 1 ? 'glow-primary' : ''}`}
                  onClick={() => handlePurchase(pkg.id)}
                  disabled={purchasing === pkg.id}
                >
                  {purchasing === pkg.id ? (
                    'Processing...'
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Purchase
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Usage Info */}
        <Card className="mt-8 bg-muted/30">
          <CardHeader>
            <CardTitle className="font-unbounded text-lg">How to use coins</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center flex-shrink-0">
                <span className="text-lg">🎁</span>
              </div>
              <div>
                <h4 className="font-semibold">Send Gifts</h4>
                <p className="text-sm text-muted-foreground">Support your favorite contestants with virtual gifts</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                <span className="text-lg">🏆</span>
              </div>
              <div>
                <h4 className="font-semibold">Tournament Entry</h4>
                <p className="text-sm text-muted-foreground">Pay registration fees to compete in tournaments</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default WalletPage;
