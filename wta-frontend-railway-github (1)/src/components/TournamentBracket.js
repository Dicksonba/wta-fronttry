import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { Crown, Swords, Trophy, Medal } from 'lucide-react';

const BracketMatchup = ({ matchup, isActive, votedFor, onVote, canVote, currentUserIsContestant }) => {
  const { contestant_a, contestant_b, winner_id, status, match_label, match_type } = matchup;
  
  const isCompleted = status === 'completed';
  const aIsWinner = winner_id === contestant_a?.user_id;
  const bIsWinner = winner_id === contestant_b?.user_id;
  const isThirdPlaceMatch = match_type === 'third_place';
  const isFinalsMatch = match_type === 'finals';

  const ContestantSlot = ({ contestant, isWinner, isLoser, position }) => {
    if (!contestant) {
      return (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/30 border border-dashed border-muted-foreground/30 min-w-[180px]">
          <div className="w-8 h-8 rounded-full bg-muted/50" />
          <span className="text-sm text-muted-foreground">TBD</span>
        </div>
      );
    }

    const hasVoted = votedFor === contestant.user_id;
    const isCurrentUser = currentUserIsContestant === contestant.user_id;

    return (
      <div 
        className={`
          flex items-center justify-between gap-2 p-2 rounded-lg min-w-[180px] transition-all
          ${isWinner ? 'bg-gradient-to-r from-green-500/30 to-transparent border border-green-500/50 shadow-lg shadow-green-500/20' : ''}
          ${isLoser ? 'bg-muted/20 opacity-60' : ''}
          ${!isCompleted && isActive ? 'bg-muted/40 hover:bg-muted/60 cursor-pointer' : 'bg-muted/30'}
          ${hasVoted ? 'ring-2 ring-primary' : ''}
        `}
        onClick={() => {
          if (canVote && isActive && !isCompleted && !hasVoted && !isCurrentUser) {
            onVote(matchup.id, contestant.user_id);
          }
        }}
      >
        <div className="flex items-center gap-2">
          <Avatar className="w-8 h-8">
            <AvatarImage src={contestant.avatar_url} />
            <AvatarFallback className="text-xs bg-primary/20">
              {contestant.display_name?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className={`text-sm font-medium truncate max-w-[100px] ${isLoser ? 'line-through' : ''}`}>
              {contestant.display_name}
            </span>
            {isActive && !isCompleted && (
              <span className="text-xs text-muted-foreground">{contestant.votes || 0} votes</span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-1">
          {isWinner && <Crown className="w-4 h-4 text-yellow-400" />}
          {hasVoted && <Badge variant="outline" className="text-xs px-1">Voted</Badge>}
          {isCurrentUser && <Badge variant="outline" className="text-xs px-1">You</Badge>}
        </div>
      </div>
    );
  };

  return (
    <div className={`
      relative flex flex-col gap-1 p-2 rounded-xl border
      ${isActive && !isCompleted ? 'border-primary/50 bg-primary/5 shadow-lg shadow-primary/10' : 'border-muted'}
      ${isFinalsMatch ? 'border-yellow-500/50 bg-yellow-500/5' : ''}
      ${isThirdPlaceMatch ? 'border-amber-600/50 bg-amber-600/5' : ''}
    `}>
      {/* Match Label */}
      {match_label && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
          <Badge className={`text-xs whitespace-nowrap ${
            isFinalsMatch ? 'bg-gradient-to-r from-yellow-500 to-amber-500 text-black' :
            isThirdPlaceMatch ? 'bg-amber-600 text-white' :
            'bg-muted'
          }`}>
            {match_label}
          </Badge>
        </div>
      )}
      
      {isActive && !isCompleted && !match_label && (
        <div className="absolute -top-2 left-1/2 -translate-x-1/2">
          <Badge className="bg-primary text-primary-foreground text-xs animate-pulse">
            <Swords className="w-3 h-3 mr-1" /> LIVE
          </Badge>
        </div>
      )}
      
      {isActive && !isCompleted && match_label && (
        <div className="absolute -top-2 right-2">
          <Badge className="bg-primary text-primary-foreground text-xs animate-pulse">
            LIVE
          </Badge>
        </div>
      )}
      
      <div className={match_label ? 'mt-2' : ''}>
        <ContestantSlot 
          contestant={contestant_a} 
          isWinner={aIsWinner}
          isLoser={isCompleted && !aIsWinner}
          position="a"
        />
        
        <div className="flex items-center justify-center my-1">
          <span className="text-xs text-muted-foreground font-semibold px-2">VS</span>
        </div>
        
        <ContestantSlot 
          contestant={contestant_b} 
          isWinner={bIsWinner}
          isLoser={isCompleted && !bIsWinner}
          position="b"
        />
      </div>
    </div>
  );
};

const TournamentBracket = ({ 
  bracket, 
  currentMatchups, 
  currentRound, 
  votedMatchups = {}, 
  onVote, 
  canVote,
  currentUserId,
  winners = []
}) => {
  if (!bracket || bracket.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Trophy className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>Bracket will be generated when tournament starts</p>
      </div>
    );
  }

  // Group bracket slots by round
  const rounds = [
    { num: 1, name: 'Round 1', slots: bracket.filter(s => s.round === 1) },
    { num: 2, name: 'Round 2', slots: bracket.filter(s => s.round === 2) },
    { num: 3, name: 'Quarter Finals', slots: bracket.filter(s => s.round === 3) },
    { num: 4, name: 'Semi Finals', slots: bracket.filter(s => s.round === 4) },
    { num: 5, name: 'Finals', slots: bracket.filter(s => s.round === 5) },
  ];

  // Check if we have current matchups (tournament is active)
  const hasActiveMatchups = currentMatchups && currentMatchups.length > 0;

  return (
    <div className="w-full overflow-x-auto pb-4">
      <div className="flex gap-4 min-w-max p-4">
        {rounds.map((round) => (
          <div key={round.num} className="flex flex-col gap-4">
            <div className="text-center sticky top-0 bg-background z-10 pb-2">
              <Badge 
                variant={currentRound === round.num ? "default" : "outline"}
                className={currentRound === round.num ? "animate-pulse" : ""}
              >
                {round.name}
              </Badge>
            </div>
            
            <div 
              className="flex flex-col justify-around gap-4"
              style={{ 
                minHeight: round.num === 1 ? '100%' : 'auto',
                gap: `${Math.pow(2, round.num - 1) * 16}px` 
              }}
            >
              {round.slots.map((slot, idx) => {
                // For active rounds, use current matchups data
                let matchupData = slot;
                if (currentRound === round.num && hasActiveMatchups) {
                  const activeMatchup = currentMatchups[idx];
                  if (activeMatchup) {
                    matchupData = {
                      ...slot,
                      id: activeMatchup.id,
                      contestant_a: activeMatchup.contestant_a,
                      contestant_b: activeMatchup.contestant_b,
                      winner_id: activeMatchup.winner_id,
                      status: activeMatchup.status
                    };
                  }
                }

                return (
                  <BracketMatchup
                    key={slot.position}
                    matchup={matchupData}
                    isActive={currentRound === round.num}
                    votedFor={votedMatchups[matchupData.id]}
                    onVote={onVote}
                    canVote={canVote}
                    currentUserIsContestant={currentUserId}
                  />
                );
              })}
            </div>
          </div>
        ))}

        {/* Winners Podium */}
        {winners && winners.length > 0 && (
          <div className="flex flex-col items-center justify-center min-w-[200px] gap-4">
            <Badge variant="outline" className="bg-gradient-to-r from-yellow-500/20 to-amber-500/20">
              Winners
            </Badge>
            
            <div className="flex flex-col items-center gap-4 p-4 rounded-xl bg-gradient-to-b from-yellow-500/10 to-transparent border border-yellow-500/30">
              {winners.map((winner, idx) => (
                <div key={winner.user_id} className="flex items-center gap-3">
                  {idx === 0 && <Crown className="w-6 h-6 text-yellow-400" />}
                  {idx === 1 && <Medal className="w-6 h-6 text-gray-300" />}
                  {idx === 2 && <Medal className="w-6 h-6 text-amber-600" />}
                  
                  <Avatar className="w-10 h-10 ring-2 ring-offset-2 ring-offset-background ring-yellow-500/50">
                    <AvatarImage src={winner.avatar_url} />
                    <AvatarFallback>{winner.display_name?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  
                  <div className="text-left">
                    <p className="font-semibold text-sm">{winner.display_name}</p>
                    <p className="text-xs text-primary">${winner.prize_won?.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TournamentBracket;
