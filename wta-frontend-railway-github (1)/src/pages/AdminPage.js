import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Skeleton } from '../components/ui/skeleton';
import { toast } from 'sonner';
import { 
  Shield, Users, Video, Trophy, Wallet, DollarSign, 
  Search, Trash2, Ban, CheckCircle, XCircle, Eye,
  RefreshCw, Download, Settings
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [users, setUsers] = useState([]);
  const [competitions, setCompetitions] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [revenue, setRevenue] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!user?.is_admin) {
      toast.error('Admin access required');
      navigate('/');
      return;
    }
    fetchDashboard();
  }, [user]);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API}/admin/dashboard`);
      setDashboard(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/admin/users?search=${searchQuery}`);
      setUsers(response.data.users);
    } catch (error) {
      toast.error('Failed to load users');
    }
  };

  const fetchCompetitions = async () => {
    try {
      const response = await axios.get(`${API}/admin/competitions`);
      setCompetitions(response.data.competitions);
    } catch (error) {
      toast.error('Failed to load competitions');
    }
  };

  const fetchWithdrawals = async () => {
    try {
      const response = await axios.get(`${API}/admin/withdrawals?status=pending`);
      setWithdrawals(response.data.withdrawals);
    } catch (error) {
      toast.error('Failed to load withdrawals');
    }
  };

  const fetchRevenue = async () => {
    try {
      const response = await axios.get(`${API}/admin/revenue`);
      setRevenue(response.data);
    } catch (error) {
      toast.error('Failed to load revenue');
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'users') fetchUsers();
    if (tab === 'competitions') fetchCompetitions();
    if (tab === 'withdrawals') fetchWithdrawals();
    if (tab === 'revenue') fetchRevenue();
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    try {
      await axios.delete(`${API}/admin/users/${userId}`);
      toast.success('User deleted');
      fetchUsers();
      fetchDashboard();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete user');
    }
  };

  const handleToggleAdmin = async (userId, isAdmin) => {
    try {
      await axios.put(`${API}/admin/users/${userId}?is_admin=${!isAdmin}`);
      toast.success(`Admin status ${!isAdmin ? 'granted' : 'revoked'}`);
      fetchUsers();
    } catch (error) {
      toast.error('Failed to update user');
    }
  };

  const handleDeleteCompetition = async (compId) => {
    if (!confirm('Are you sure you want to delete this competition?')) return;
    try {
      await axios.delete(`${API}/admin/competitions/${compId}`);
      toast.success('Competition deleted');
      fetchCompetitions();
      fetchDashboard();
    } catch (error) {
      toast.error('Failed to delete competition');
    }
  };

  const handleProcessWithdrawal = async (withdrawalId, status) => {
    try {
      await axios.put(`${API}/admin/withdrawals/${withdrawalId}?status=${status}`);
      toast.success(`Withdrawal ${status}`);
      fetchWithdrawals();
      fetchDashboard();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to process withdrawal');
    }
  };

  if (!user?.is_admin) return null;

  if (loading) {
    return (
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-32 w-full rounded-xl mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-8 py-8" data-testid="admin-page">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="font-unbounded font-bold text-3xl">Admin Dashboard</h1>
              <p className="text-muted-foreground">Manage World Talent Arena</p>
            </div>
          </div>
          <Button variant="outline" onClick={fetchDashboard} className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <Users className="w-8 h-8 text-blue-500 mb-2" />
              <p className="font-unbounded font-bold text-2xl">{dashboard?.stats?.total_users || 0}</p>
              <p className="text-sm text-muted-foreground">Total Users</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <Video className="w-8 h-8 text-purple-500 mb-2" />
              <p className="font-unbounded font-bold text-2xl">{dashboard?.stats?.total_competitions || 0}</p>
              <p className="text-sm text-muted-foreground">Competitions</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <Trophy className="w-8 h-8 text-yellow-500 mb-2" />
              <p className="font-unbounded font-bold text-2xl">{dashboard?.stats?.total_tournaments || 0}</p>
              <p className="text-sm text-muted-foreground">Tournaments</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <Wallet className="w-8 h-8 text-orange-500 mb-2" />
              <p className="font-unbounded font-bold text-2xl">{dashboard?.stats?.pending_withdrawals || 0}</p>
              <p className="text-sm text-muted-foreground">Pending Payouts</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-green-500/20 to-emerald-500/10 border-green-500/30">
            <CardContent className="p-4">
              <DollarSign className="w-8 h-8 text-green-500 mb-2" />
              <p className="font-unbounded font-bold text-2xl">${(dashboard?.stats?.total_revenue || 0).toFixed(2)}</p>
              <p className="text-sm text-muted-foreground">Platform Revenue</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="competitions">Competitions</TabsTrigger>
            <TabsTrigger value="withdrawals">Withdrawals</TabsTrigger>
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Recent Users
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {dashboard?.recent_users?.map((u) => (
                      <div key={u.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                        <div>
                          <p className="font-semibold">{u.display_name}</p>
                          <p className="text-sm text-muted-foreground">{u.email}</p>
                        </div>
                        <Badge variant={u.is_admin ? "destructive" : "secondary"}>
                          {u.is_admin ? "Admin" : "User"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Video className="w-5 h-5" />
                    Recent Competitions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {dashboard?.recent_competitions?.map((c) => (
                      <div key={c.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                        <div>
                          <p className="font-semibold line-clamp-1">{c.title}</p>
                          <p className="text-sm text-muted-foreground">{c.contestant_name}</p>
                        </div>
                        <Badge>{c.category_name}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>User Management</CardTitle>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        placeholder="Search users..."
                        className="pl-10 w-64"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && fetchUsers()}
                      />
                    </div>
                    <Button onClick={fetchUsers}>Search</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {users.map((u) => (
                    <div key={u.id} className="flex items-center justify-between p-4 rounded-lg bg-muted/30">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">{u.display_name}</p>
                          {u.is_admin && <Badge variant="destructive">Admin</Badge>}
                          {u.is_banned && <Badge variant="outline" className="text-red-500">Banned</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">{u.email} • @{u.username}</p>
                        <p className="text-sm text-muted-foreground">Balance: {u.wallet_balance} coins</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleAdmin(u.id, u.is_admin)}
                        >
                          {u.is_admin ? 'Remove Admin' : 'Make Admin'}
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteUser(u.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Competitions Tab */}
          <TabsContent value="competitions">
            <Card>
              <CardHeader>
                <CardTitle>Competition Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {competitions.map((c) => (
                    <div key={c.id} className="flex items-center justify-between p-4 rounded-lg bg-muted/30">
                      <div className="flex-1">
                        <p className="font-semibold">{c.title}</p>
                        <p className="text-sm text-muted-foreground">
                          By {c.contestant_name} • {c.category_name} • {c.vote_count} votes
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge>{c.status}</Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(`/competition/${c.id}`, '_blank')}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteCompetition(c.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Withdrawals Tab */}
          <TabsContent value="withdrawals">
            <Card>
              <CardHeader>
                <CardTitle>Pending Withdrawals</CardTitle>
              </CardHeader>
              <CardContent>
                {withdrawals.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No pending withdrawals</p>
                ) : (
                  <div className="space-y-2">
                    {withdrawals.map((w) => (
                      <div key={w.id} className="flex items-center justify-between p-4 rounded-lg bg-muted/30">
                        <div className="flex-1">
                          <p className="font-semibold">${w.amount.toFixed(2)} via {w.method}</p>
                          <p className="text-sm text-muted-foreground">
                            {w.user?.display_name} ({w.user?.email})
                          </p>
                          {w.method === 'paypal' && (
                            <p className="text-sm text-muted-foreground">PayPal: {w.paypal_email}</p>
                          )}
                          {w.method === 'bank' && (
                            <p className="text-sm text-muted-foreground">
                              Bank: {w.bank_details?.bank_name} - ****{w.bank_details?.account_number?.slice(-4)}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="default"
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                            onClick={() => handleProcessWithdrawal(w.id, 'completed')}
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleProcessWithdrawal(w.id, 'rejected')}
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Revenue Tab */}
          <TabsContent value="revenue">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Revenue Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-gradient-to-r from-green-500/20 to-transparent">
                      <p className="text-sm text-muted-foreground">Total Revenue</p>
                      <p className="font-unbounded font-bold text-3xl">${(revenue?.total || 0).toFixed(2)}</p>
                    </div>
                    {revenue?.by_type?.map((item) => (
                      <div key={item._id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                        <div>
                          <p className="font-semibold capitalize">{item._id?.replace('_', ' ')}</p>
                          <p className="text-sm text-muted-foreground">{item.count} transactions</p>
                        </div>
                        <p className="font-bold">${item.total.toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Transactions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {revenue?.recent_transactions?.map((t) => (
                      <div key={t.id} className="p-3 rounded-lg bg-muted/30">
                        <div className="flex items-center justify-between">
                          <Badge variant="outline" className="capitalize">{t.type?.replace('_', ' ')}</Badge>
                          <span className="font-semibold text-green-500">+${t.amount.toFixed(2)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(t.created_at).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminPage;
