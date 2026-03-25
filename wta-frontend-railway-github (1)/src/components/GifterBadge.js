import React from 'react';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip';
import { Gem, Crown, Star } from 'lucide-react';

// Badge tier configurations with icons
const BADGE_ICONS = {
  stone: { icon: '◇', color: '#9CA3AF', bgColor: 'bg-gray-500/20' },
  bronze: { icon: '◆', color: '#CD7F32', bgColor: 'bg-amber-700/20' },
  silver: { icon: '◆', color: '#C0C0C0', bgColor: 'bg-gray-300/20' },
  gold: { icon: '💎', color: '#FFD700', bgColor: 'bg-yellow-500/20' },
  platinum: { icon: '💎', color: '#E5E4E2', bgColor: 'bg-slate-200/20' },
  diamond: { icon: '💎', color: '#B9F2FF', bgColor: 'bg-cyan-400/20' },
  royal_diamond: { icon: '👑💎', color: '#9333EA', bgColor: 'bg-purple-500/20' },
};

const GifterBadge = ({ badge, showProgress = false, size = 'default' }) => {
  if (!badge) return null;

  const config = BADGE_ICONS[badge.tier] || BADGE_ICONS.stone;
  
  const sizeClasses = {
    small: 'text-xs px-2 py-0.5',
    default: 'text-sm px-3 py-1',
    large: 'text-base px-4 py-2',
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="inline-flex flex-col items-center gap-1">
            <Badge 
              className={`${config.bgColor} border-0 cursor-help ${sizeClasses[size]}`}
              style={{ color: config.color }}
            >
              <span className="mr-1">{config.icon}</span>
              {badge.name}
            </Badge>
            
            {showProgress && badge.next_tier && (
              <div className="w-full max-w-[120px]">
                <Progress 
                  value={badge.progress_to_next} 
                  className="h-1.5"
                  style={{ 
                    '--progress-background': config.color 
                  }}
                />
                <p className="text-[10px] text-muted-foreground text-center mt-0.5">
                  {badge.gifts_to_next_tier} to {badge.next_tier}
                </p>
              </div>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span style={{ color: config.color }}>{config.icon}</span>
              <span className="font-semibold">{badge.name}</span>
            </div>
            <p className="text-sm text-muted-foreground">{badge.description}</p>
            <p className="text-xs">
              <span className="font-semibold">{badge.total_gifts}</span> gifts given
            </p>
            {badge.next_tier && (
              <p className="text-xs text-muted-foreground">
                {badge.gifts_to_next_tier} more gifts to reach {badge.next_tier}
              </p>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

// Badge Showcase - displays all tiers
export const GifterBadgeShowcase = ({ currentTier }) => {
  const tiers = [
    { tier: 'stone', name: 'Stone', min: 0 },
    { tier: 'bronze', name: 'Bronze Gem', min: 10 },
    { tier: 'silver', name: 'Silver Gem', min: 50 },
    { tier: 'gold', name: 'Gold Gem', min: 100 },
    { tier: 'platinum', name: 'Platinum Gem', min: 250 },
    { tier: 'diamond', name: 'Diamond', min: 500 },
    { tier: 'royal_diamond', name: 'Royal Diamond', min: 1000 },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
      {tiers.map((t) => {
        const config = BADGE_ICONS[t.tier];
        const isCurrentOrLower = tiers.findIndex(x => x.tier === currentTier) >= tiers.findIndex(x => x.tier === t.tier);
        const isCurrent = t.tier === currentTier;
        
        return (
          <div 
            key={t.tier}
            className={`
              flex flex-col items-center p-3 rounded-xl border transition-all
              ${isCurrent ? 'border-primary bg-primary/10 shadow-lg' : 'border-border'}
              ${!isCurrentOrLower ? 'opacity-40' : ''}
            `}
          >
            <div 
              className="text-3xl mb-1"
              style={{ color: config.color }}
            >
              {config.icon}
            </div>
            <p className="text-xs font-medium text-center">{t.name}</p>
            <p className="text-[10px] text-muted-foreground">{t.min}+ gifts</p>
            {isCurrent && (
              <Badge className="mt-2 text-[10px]" variant="outline">Current</Badge>
            )}
          </div>
        );
      })}
    </div>
  );
};

// Diamond-shaped badge for special display
export const DiamondBadge = ({ badge, size = 'default' }) => {
  if (!badge) return null;
  
  const config = BADGE_ICONS[badge.tier] || BADGE_ICONS.stone;
  
  const sizes = {
    small: 'w-8 h-8 text-sm',
    default: 'w-12 h-12 text-lg',
    large: 'w-16 h-16 text-2xl',
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div 
            className={`
              ${sizes[size]} 
              rotate-45 rounded-sm flex items-center justify-center cursor-help
              ${config.bgColor} border-2
            `}
            style={{ borderColor: config.color }}
          >
            <span className="-rotate-45" style={{ color: config.color }}>
              {badge.tier === 'royal_diamond' ? '👑' : config.icon}
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p className="font-semibold">{badge.name}</p>
          <p className="text-xs text-muted-foreground">{badge.total_gifts} gifts given</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default GifterBadge;
