import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Skeleton } from '../components/ui/skeleton';
import { toast } from 'sonner';
import { ArrowLeft, Wallet, DollarSign, CreditCard, Building2, Mail, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const WithdrawPage = () => {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [withdrawals, setWithdrawals] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [withdrawMethod, setWithdrawMethod] = useState('paypal');
  
  const [withdrawForm, setWithdrawForm] = useState({
    amount: '',
    paypal_email: '',
    bank_account_name: '',
    bank_account_number: '',
    bank_routing_number: '',
    bank_name: ''
  });

  useEffect(() => {
    if (!user) {
      navigate('/auth?redirect=/withdraw');
      return;
    }
    fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      const [withdrawalsRes, methodsRes] = await Promise.all([
        axios.get(`${API}/withdrawals`),
        axios.get(`${API}/users/me/payment-methods`)
      ]);
      setWithdrawals(withdrawalsRes.data);
      setPaymentMethods(methodsRes.data);
      
      // Pre-fill saved payment methods
      if (methodsRes.data.paypal?.email) {
        setWithdrawForm(prev => ({ ...prev, paypal_email: methodsRes.data.paypal.email }));
      }
      if (methodsRes.data.bank) {
        setWithdrawForm(prev => ({
          ...prev,
          bank_account_name: methodsRes.data.bank.account_name || '',
          bank_account_number: methodsRes.data.bank.account_number || '',
          bank_routing_number: methodsRes.data.bank.routing_number || '',
          bank_name: methodsRes.data.bank.bank_name || ''
        }));
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawForm.amount);
    if (isNaN(amount) || amount < 10) {
      toast.error('Minimum withdrawal amount is $10');
      return;
    }
    
    if (amount > (user?.wallet_balance || 0)) {
      toast.error('Insufficient balance');
      return;
    }

    if (withdrawMethod === 'paypal' && !withdrawForm.paypal_email) {
      toast.error('Please enter your PayPal email');
      return;
    }

    if (withdrawMethod === 'bank' && (!withdrawForm.bank_account_number || !withdrawForm.bank_routing_number)) {
      toast.error('Please enter your bank account details');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API}/withdrawals`, {
        amount,
        method: withdrawMethod,
        paypal_email: withdrawMethod === 'paypal' ? withdrawForm.paypal_email : null,
        bank_account_name: withdrawMethod === 'bank' ? withdrawForm.bank_account_name : null,
        bank_account_number: withdrawMethod === 'bank' ? withdrawForm.bank_account_number : null,
        bank_routing_number: withdrawMethod === 'bank' ? withdrawForm.bank_routing_number : null,
        bank_name: withdrawMethod === 'bank' ? withdrawForm.bank_name : null
      });
      
      toast.success('Withdrawal request submitted! Processing typically takes 1-3 business days.');
      setShowWithdrawDialog(false);
      setWithdrawForm(prev => ({ ...prev, amount: '' }));
      await refreshUser();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit withdrawal');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelWithdrawal = async (withdrawalId) => {
    try {
      await axios.delete(`${API}/withdrawals/${withdrawalId}`);
      toast.success('Withdrawal cancelled. Funds returned to wallet.');
      await refreshUser();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to cancel withdrawal');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'completed':
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/30"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      case 'cancelled':
        return <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30"><XCircle className="w-3 h-3 mr-1" />Cancelled</Badge>;
      case 'failed':
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/30"><AlertCircle className="w-3 h-3 mr-1" />Failed</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (!user) return null;

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <Skeleton className="h-32 w-full rounded-xl mb-6" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-8 py-8" data-testid="withdraw-page">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <Button variant="ghost" className="mb-6 gap-2" onClick={() => navigate('/wallet')}>
          <ArrowLeft className="w-4 h-4" />
          Back to Wallet
        </Button>

        {/* Balance Card */}
        <Card className="mb-6 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-neon-violet via-primary to-neon-cyan" />
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                  <DollarSign className="w-8 h-8 text-white" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Available for Withdrawal</p>
                  <p className="font-unbounded font-bold text-4xl">${(user.wallet_balance || 0).toFixed(2)}</p>
                </div>
              </div>

              <Dialog open={showWithdrawDialog} onOpenChange={setShowWithdrawDialog}>
                <DialogTrigger asChild>
                  <Button 
                    size="lg" 
                    className="glow-primary gap-2"
                    disabled={(user.wallet_balance || 0) < 10}
                    data-testid="withdraw-btn"
                  >
                    <Wallet className="w-5 h-5" />
                    Withdraw Funds
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg bg-card">
                  <DialogHeader>
                    <DialogTitle className="font-unbounded">Withdraw Funds</DialogTitle>
                  </DialogHeader>
                  
                  <div className="space-y-6 py-4">
                    {/* Amount */}
                    <div className="space-y-2">
                      <Label htmlFor="amount">Amount (USD)</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="amount"
                          type="number"
                          min="10"
                          step="0.01"
                          placeholder="Minimum $10"
                          className="pl-10"
                          value={withdrawForm.amount}
                          onChange={(e) => setWithdrawForm(prev => ({ ...prev, amount: e.target.value }))}
                          data-testid="withdraw-amount"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Available: ${(user.wallet_balance || 0).toFixed(2)}
                      </p>
                    </div>

                    {/* Payment Method Tabs */}
                    <Tabs value={withdrawMethod} onValueChange={setWithdrawMethod}>
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="paypal" className="gap-2" data-testid="paypal-tab">
                          <Mail className="w-4 h-4" />
                          PayPal
                        </TabsTrigger>
                        <TabsTrigger value="bank" className="gap-2" data-testid="bank-tab">
                          <Building2 className="w-4 h-4" />
                          Bank Transfer
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="paypal" className="space-y-4 mt-4">
                        <div className="space-y-2">
                          <Label htmlFor="paypal_email">PayPal Email</Label>
                          <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                              id="paypal_email"
                              type="email"
                              placeholder="your@paypal.email"
                              className="pl-10"
                              value={withdrawForm.paypal_email}
                              onChange={(e) => setWithdrawForm(prev => ({ ...prev, paypal_email: e.target.value }))}
                              data-testid="paypal-email"
                            />
                          </div>
                        </div>
                      </TabsContent>

                      <TabsContent value="bank" className="space-y-4 mt-4">
                        <div className="space-y-2">
                          <Label htmlFor="bank_name">Bank Name</Label>
                          <Input
                            id="bank_name"
                            placeholder="e.g., Chase, Bank of America"
                            value={withdrawForm.bank_name}
                            onChange={(e) => setWithdrawForm(prev => ({ ...prev, bank_name: e.target.value }))}
                            data-testid="bank-name"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="account_name">Account Holder Name</Label>
                          <Input
                            id="account_name"
                            placeholder="Full name on account"
                            value={withdrawForm.bank_account_name}
                            onChange={(e) => setWithdrawForm(prev => ({ ...prev, bank_account_name: e.target.value }))}
                            data-testid="account-name"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="routing_number">Routing Number</Label>
                            <Input
                              id="routing_number"
                              placeholder="9 digits"
                              value={withdrawForm.bank_routing_number}
                              onChange={(e) => setWithdrawForm(prev => ({ ...prev, bank_routing_number: e.target.value }))}
                              data-testid="routing-number"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="account_number">Account Number</Label>
                            <Input
                              id="account_number"
                              placeholder="Account number"
                              value={withdrawForm.bank_account_number}
                              onChange={(e) => setWithdrawForm(prev => ({ ...prev, bank_account_number: e.target.value }))}
                              data-testid="account-number"
                            />
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>

                    {/* Submit */}
                    <Button
                      className="w-full glow-primary"
                      onClick={handleWithdraw}
                      disabled={submitting}
                      data-testid="submit-withdraw"
                    >
                      {submitting ? 'Processing...' : 'Submit Withdrawal Request'}
                    </Button>

                    <p className="text-xs text-muted-foreground text-center">
                      Withdrawals are processed within 1-3 business days
                    </p>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {(user.wallet_balance || 0) < 10 && (
              <p className="text-sm text-muted-foreground mt-4">
                Minimum withdrawal amount is $10. Keep competing to earn more!
              </p>
            )}
          </CardContent>
        </Card>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Card className="bg-muted/30">
            <CardContent className="p-4 flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                <Mail className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h4 className="font-semibold">PayPal</h4>
                <p className="text-sm text-muted-foreground">Fastest option. Funds typically arrive within 24 hours.</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-muted/30">
            <CardContent className="p-4 flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center flex-shrink-0">
                <Building2 className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <h4 className="font-semibold">Bank Transfer</h4>
                <p className="text-sm text-muted-foreground">Direct deposit to your bank. Takes 2-3 business days.</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Withdrawal History */}
        <Card>
          <CardHeader>
            <CardTitle className="font-unbounded flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Withdrawal History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {withdrawals.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Wallet className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No withdrawal history yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {withdrawals.map((w) => (
                  <div 
                    key={w.id} 
                    className="flex items-center justify-between p-4 rounded-lg bg-muted/30"
                    data-testid={`withdrawal-${w.id}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        w.method === 'paypal' ? 'bg-blue-500/20' : 'bg-green-500/20'
                      }`}>
                        {w.method === 'paypal' ? (
                          <Mail className="w-5 h-5 text-blue-400" />
                        ) : (
                          <Building2 className="w-5 h-5 text-green-400" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold">${w.amount.toFixed(2)}</p>
                        <p className="text-sm text-muted-foreground">
                          {w.method === 'paypal' ? 'PayPal' : 'Bank Transfer'} • {new Date(w.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {getStatusBadge(w.status)}
                      {w.status === 'pending' && (
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleCancelWithdrawal(w.id)}
                          data-testid={`cancel-${w.id}`}
                        >
                          Cancel
                        </Button>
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

export default WithdrawPage;
