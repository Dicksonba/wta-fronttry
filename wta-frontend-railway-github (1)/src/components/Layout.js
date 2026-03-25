import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Home, Zap, Trophy, Users, Wallet, Upload, Sun, Moon, LogOut, User, Menu, Shield, Download, Gift, Sparkles, MessageCircle } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from './ui/sheet';

const Layout = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/categories', icon: Zap, label: 'Compete' },
    { path: '/tournaments', icon: Trophy, label: 'Tournaments' },
    { path: '/highlights', icon: Sparkles, label: 'Highlights' },
  ];

  // Leaders moved to desktop nav only (not in mobile bottom nav)
  const desktopNavItems = [
    ...navItems,
    { path: '/leaderboard', icon: Users, label: 'Leaders' },
  ];

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Header */}
      <header className="hidden md:flex fixed top-0 w-full h-16 glass border-b border-white/10 z-50 justify-between items-center px-8">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-violet to-neon-cyan flex items-center justify-center">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <span className="font-unbounded font-bold text-xl tracking-tight">
            <span className="text-gradient">WORLD</span> TALENT ARENA
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          {desktopNavItems.map(({ path, icon: Icon, label }) => (
            <Link key={path} to={path}>
              <Button
                variant={isActive(path) ? "default" : "ghost"}
                className={`gap-2 ${isActive(path) ? 'glow-primary' : ''}`}
                data-testid={`nav-${label.toLowerCase()}`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Button>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            data-testid="theme-toggle"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </Button>

          {user ? (
            <>
              <Link to="/upload">
                <Button className="gap-2 glow-primary" data-testid="upload-btn">
                  <Upload className="w-4 h-4" />
                  Upload
                </Button>
              </Link>
              <Link to="/wallet">
                <Button variant="outline" className="gap-2" data-testid="wallet-btn">
                  <Wallet className="w-4 h-4" />
                  {user.wallet_balance?.toLocaleString() || 0}
                </Button>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2" data-testid="user-menu-trigger">
                    <Avatar className="w-8 h-8">
                      <AvatarImage src={user.avatar_url} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {user.display_name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden lg:inline">{user.display_name}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-card">
                  <DropdownMenuItem onClick={() => navigate('/profile')} data-testid="profile-menu-item">
                    <User className="w-4 h-4 mr-2" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/messages')} data-testid="messages-menu-item">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Messages
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/leaderboard')} data-testid="leaders-menu-item">
                    <Users className="w-4 h-4 mr-2" />
                    Leaders
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/wallet')} data-testid="wallet-menu-item">
                    <Wallet className="w-4 h-4 mr-2" />
                    Wallet
                  </DropdownMenuItem>
                  {user.is_admin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => navigate('/admin')} data-testid="admin-menu-item">
                        <Shield className="w-4 h-4 mr-2" />
                        Admin Dashboard
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive" data-testid="logout-menu-item">
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Link to="/auth">
              <Button className="glow-primary" data-testid="login-btn">
                Sign In
              </Button>
            </Link>
          )}
        </div>
      </header>

      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 w-full h-14 glass border-b border-white/10 z-50 flex justify-between items-center px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-violet to-neon-cyan flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="font-unbounded font-bold text-lg">TALENT ARENA</span>
        </Link>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </Button>
          
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" data-testid="mobile-menu">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-card">
              <div className="flex flex-col gap-4 mt-8">
                {user ? (
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-muted">
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={user.avatar_url} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {user.display_name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{user.display_name}</p>
                      <p className="text-sm text-muted-foreground">{user.wallet_balance} coins</p>
                    </div>
                  </div>
                ) : (
                  <Link to="/auth">
                    <Button className="w-full glow-primary">Sign In</Button>
                  </Link>
                )}

                <nav className="flex flex-col gap-1">
                  {navItems.map(({ path, icon: Icon, label }) => (
                    <Link key={path} to={path}>
                      <Button
                        variant={isActive(path) ? "default" : "ghost"}
                        className="w-full justify-start gap-3"
                      >
                        <Icon className="w-5 h-5" />
                        {label}
                      </Button>
                    </Link>
                  ))}
                  <Link to="/leaderboard">
                    <Button
                      variant={isActive('/leaderboard') ? "default" : "ghost"}
                      className="w-full justify-start gap-3"
                    >
                      <Users className="w-5 h-5" />
                      Leaders
                    </Button>
                  </Link>
                  {user && (
                    <>
                      <Link to="/upload">
                        <Button variant="ghost" className="w-full justify-start gap-3">
                          <Upload className="w-5 h-5" />
                          Upload Video
                        </Button>
                      </Link>
                      <Link to="/wallet">
                        <Button variant="ghost" className="w-full justify-start gap-3">
                          <Wallet className="w-5 h-5" />
                          Wallet
                        </Button>
                      </Link>
                      <Link to="/messages">
                        <Button variant="ghost" className="w-full justify-start gap-3">
                          <MessageCircle className="w-5 h-5" />
                          Messages
                        </Button>
                      </Link>
                      <Link to="/referrals">
                        <Button variant="ghost" className="w-full justify-start gap-3">
                          <Gift className="w-5 h-5" />
                          Referrals
                        </Button>
                      </Link>
                      <Link to="/profile">
                        <Button variant="ghost" className="w-full justify-start gap-3">
                          <User className="w-5 h-5" />
                          Profile
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        className="w-full justify-start gap-3 text-destructive"
                        onClick={handleLogout}
                      >
                        <LogOut className="w-5 h-5" />
                        Logout
                      </Button>
                    </>
                  )}
                </nav>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-14 md:pt-16 pb-20 md:pb-8">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 glass border-t border-white/10 flex justify-around items-center z-50">
        {navItems.map(({ path, icon: Icon, label }) => (
          <Link
            key={path}
            to={path}
            className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
              isActive(path) ? 'text-primary' : 'text-muted-foreground'
            }`}
            data-testid={`mobile-nav-${label.toLowerCase()}`}
          >
            <Icon className={`w-5 h-5 ${isActive(path) ? 'glow-primary' : ''}`} />
            <span className="text-xs">{label}</span>
          </Link>
        ))}
        {user ? (
          <Link
            to="/profile"
            className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
              isActive('/profile') ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-xs">Profile</span>
          </Link>
        ) : (
          <Link
            to="/auth"
            className="flex flex-col items-center gap-1 p-2 rounded-lg text-muted-foreground"
          >
            <User className="w-5 h-5" />
            <span className="text-xs">Sign In</span>
          </Link>
        )}
      </nav>
    </div>
  );
};

export default Layout;
