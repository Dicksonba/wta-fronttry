import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { 
  Brain, Clock, CheckCircle2, XCircle, Trophy, Zap, 
  ArrowRight, RotateCcw, Timer, Target, Award
} from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TriviaGame = ({ tournamentId, matchupId, onComplete }) => {
  const { user } = useAuth();
  const [gameState, setGameState] = useState('idle'); // idle, loading, playing, answered, completed
  const [session, setSession] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [timeLeft, setTimeLeft] = useState(5);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answerResult, setAnswerResult] = useState(null);
  const [score, setScore] = useState(0);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [results, setResults] = useState(null);
  
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);

  // Start the game
  const startGame = async () => {
    setGameState('loading');
    try {
      const response = await axios.post(`${API}/trivia/start`, null, {
        params: { tournament_id: tournamentId, matchup_id: matchupId }
      });
      
      setSession(response.data);
      setCurrentQuestion(response.data.first_question);
      setScore(0);
      setQuestionsAnswered(0);
      setGameState('playing');
      startTimer();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to start trivia game');
      setGameState('idle');
    }
  };

  // Timer logic
  const startTimer = useCallback(() => {
    setTimeLeft(5);
    startTimeRef.current = Date.now();
    
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0.1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 0.1;
      });
    }, 100);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Handle timeout (no answer selected)
  const handleTimeout = useCallback(async () => {
    if (gameState !== 'playing' || !currentQuestion || !session) return;
    
    // Submit with answer -1 (timeout/no answer)
    const timeTaken = 5;
    try {
      const response = await axios.post(`${API}/trivia/session/${session.session_id}/answer`, {
        question_id: currentQuestion.id,
        answer: 0,
        time_taken: timeTaken
      });
      
      setAnswerResult(response.data);
      setScore(response.data.current_score);
      setQuestionsAnswered(response.data.questions_answered);
      setSelectedAnswer(-1);
      setGameState('answered');
      
      if (response.data.game_completed) {
        setTimeout(() => {
          fetchResults();
        }, 2000);
      }
    } catch (error) {
      toast.error('Failed to submit answer');
    }
  }, [gameState, currentQuestion, session]);

  // Submit answer
  const submitAnswer = async (answerIndex) => {
    if (gameState !== 'playing' || !currentQuestion || !session) return;
    
    stopTimer();
    setSelectedAnswer(answerIndex);
    setGameState('answered');
    
    const timeTaken = (Date.now() - startTimeRef.current) / 1000;
    
    try {
      const response = await axios.post(`${API}/trivia/session/${session.session_id}/answer`, {
        question_id: currentQuestion.id,
        answer: answerIndex >= 0 ? answerIndex : 0, // Default to 0 if timeout
        time_taken: Math.min(timeTaken, 5)
      });
      
      setAnswerResult(response.data);
      setScore(response.data.current_score);
      setQuestionsAnswered(response.data.questions_answered);
      
      if (response.data.game_completed) {
        // Game finished
        setTimeout(() => {
          fetchResults();
        }, 2000);
      }
    } catch (error) {
      toast.error('Failed to submit answer');
      setGameState('playing');
      startTimer();
    }
  };

  // Move to next question
  const nextQuestion = () => {
    if (answerResult?.game_completed) {
      fetchResults();
    } else if (answerResult?.next_question) {
      setCurrentQuestion(answerResult.next_question);
      setSelectedAnswer(null);
      setAnswerResult(null);
      setGameState('playing');
      startTimer();
    }
  };

  // Fetch final results
  const fetchResults = async () => {
    if (!session) return;
    
    try {
      const response = await axios.get(`${API}/trivia/session/${session.session_id}/results`);
      setResults(response.data);
      setGameState('completed');
      
      if (onComplete) {
        onComplete(response.data);
      }
    } catch (error) {
      toast.error('Failed to fetch results');
    }
  };

  // Handle timeout when timer reaches 0
  useEffect(() => {
    if (timeLeft <= 0 && gameState === 'playing') {
      handleTimeout();
    }
  }, [timeLeft, gameState, handleTimeout]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTimer();
    };
  }, [stopTimer]);

  // Get difficulty color
  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-500/20 text-green-500 border-green-500/30';
      case 'medium': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30';
      case 'hard': return 'bg-red-500/20 text-red-500 border-red-500/30';
      default: return 'bg-primary/20 text-primary border-primary/30';
    }
  };

  // Get topic icon
  const getTopicIcon = (topic) => {
    switch (topic) {
      case 'history': return '📜';
      case 'geography': return '🌍';
      case 'biology': return '🧬';
      case 'science': return '🔬';
      case 'current_events': return '📰';
      default: return '❓';
    }
  };

  // Idle state - Show start button
  if (gameState === 'idle') {
    return (
      <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader className="text-center">
          <CardTitle className="font-unbounded text-2xl flex items-center justify-center gap-3">
            <Brain className="w-8 h-8 text-primary" />
            Trivia Challenge
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-6">
          <div className="space-y-2">
            <p className="text-muted-foreground">Test your knowledge with 20 questions!</p>
            <div className="flex justify-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4 text-primary" />
                <span>5 seconds per question</span>
              </div>
              <div className="flex items-center gap-1">
                <Zap className="w-4 h-4 text-yellow-500" />
                <span>Speed bonus available</span>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-5 gap-2 max-w-md mx-auto">
            {TRIVIA_TOPICS.map(topic => (
              <div key={topic} className="text-center p-2 rounded-lg bg-muted/30">
                <span className="text-2xl">{getTopicIcon(topic)}</span>
                <p className="text-xs text-muted-foreground mt-1 capitalize">{topic.replace('_', ' ')}</p>
              </div>
            ))}
          </div>
          
          <Button 
            onClick={startGame} 
            size="lg" 
            className="gap-2 px-8"
            data-testid="start-trivia-btn"
          >
            <Brain className="w-5 h-5" />
            Start Trivia
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Loading state
  if (gameState === 'loading') {
    return (
      <Card className="border-primary/30">
        <CardContent className="py-16 text-center">
          <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-lg">Generating your questions...</p>
          <p className="text-sm text-muted-foreground">Preparing a unique challenge just for you</p>
        </CardContent>
      </Card>
    );
  }

  // Completed state - Show results
  if (gameState === 'completed' && results) {
    return (
      <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader className="text-center">
          <CardTitle className="font-unbounded text-2xl flex items-center justify-center gap-3">
            <Trophy className="w-8 h-8 text-yellow-500" />
            Game Complete!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Score */}
          <div className="text-center py-6 bg-muted/30 rounded-xl">
            <p className="text-5xl font-unbounded font-bold text-primary">{results.final_score.toFixed(1)}</p>
            <p className="text-muted-foreground">out of {results.max_possible_score.toFixed(1)} points</p>
          </div>
          
          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-muted/20 rounded-lg">
              <Target className="w-6 h-6 mx-auto mb-2 text-green-500" />
              <p className="text-2xl font-bold">{results.correct_answers}/{results.total_questions}</p>
              <p className="text-xs text-muted-foreground">Correct</p>
            </div>
            <div className="text-center p-4 bg-muted/20 rounded-lg">
              <Zap className="w-6 h-6 mx-auto mb-2 text-yellow-500" />
              <p className="text-2xl font-bold">+{results.speed_bonuses_earned.toFixed(1)}</p>
              <p className="text-xs text-muted-foreground">Speed Bonus</p>
            </div>
            <div className="text-center p-4 bg-muted/20 rounded-lg">
              <Timer className="w-6 h-6 mx-auto mb-2 text-blue-500" />
              <p className="text-2xl font-bold">{results.average_answer_time}s</p>
              <p className="text-xs text-muted-foreground">Avg Time</p>
            </div>
          </div>
          
          {/* Difficulty Breakdown */}
          <div className="space-y-2">
            <p className="font-medium">Difficulty Breakdown</p>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(results.difficulty_breakdown).map(([diff, stats]) => (
                <div key={diff} className={`p-3 rounded-lg border ${getDifficultyColor(diff)}`}>
                  <p className="capitalize font-medium">{diff}</p>
                  <p className="text-sm">{stats.correct}/{stats.total}</p>
                </div>
              ))}
            </div>
          </div>
          
          {/* Topic Breakdown */}
          <div className="space-y-2">
            <p className="font-medium">Topics</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(results.topic_breakdown).map(([topic, stats]) => (
                <Badge key={topic} variant="outline" className="gap-1">
                  {getTopicIcon(topic)} {topic.replace('_', ' ')}: {stats.correct}/{stats.total}
                </Badge>
              ))}
            </div>
          </div>
          
          {/* Play Again */}
          <Button onClick={() => setGameState('idle')} className="w-full gap-2">
            <RotateCcw className="w-4 h-4" />
            Play Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Playing/Answered state - Show question
  return (
    <Card className="border-primary/30">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge variant="outline">
              Question {currentQuestion?.question_number || questionsAnswered + 1} of {session?.total_questions || 20}
            </Badge>
            <Badge className={getDifficultyColor(currentQuestion?.difficulty)}>
              {currentQuestion?.difficulty}
            </Badge>
            <Badge variant="outline" className="gap-1">
              {getTopicIcon(currentQuestion?.topic)} {currentQuestion?.topic?.replace('_', ' ')}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-primary" />
            <span className="font-bold">{score.toFixed(1)} pts</span>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Timer */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1">
              <Clock className={`w-4 h-4 ${timeLeft <= 2 ? 'text-red-500 animate-pulse' : 'text-primary'}`} />
              Time Left
            </span>
            <span className={`font-mono font-bold ${timeLeft <= 2 ? 'text-red-500' : ''}`}>
              {timeLeft.toFixed(1)}s
            </span>
          </div>
          <Progress 
            value={(timeLeft / 5) * 100} 
            className={`h-2 ${timeLeft <= 2 ? '[&>div]:bg-red-500' : ''}`}
          />
        </div>
        
        {/* Question */}
        <div className="p-4 bg-muted/30 rounded-xl">
          <p className="text-lg font-medium" data-testid="trivia-question">
            {currentQuestion?.question}
          </p>
        </div>
        
        {/* Answer Options */}
        <div className="grid grid-cols-1 gap-3">
          {currentQuestion?.options.map((option, idx) => {
            const isSelected = selectedAnswer === idx;
            const isCorrect = answerResult?.correct_answer === idx;
            const showResult = gameState === 'answered';
            
            let buttonClass = 'justify-start text-left h-auto py-4 px-4';
            
            if (showResult) {
              if (isCorrect) {
                buttonClass += ' bg-green-500/20 border-green-500 text-green-500';
              } else if (isSelected && !isCorrect) {
                buttonClass += ' bg-red-500/20 border-red-500 text-red-500';
              } else {
                buttonClass += ' opacity-50';
              }
            } else if (isSelected) {
              buttonClass += ' border-primary bg-primary/10';
            }
            
            return (
              <Button
                key={idx}
                variant="outline"
                className={buttonClass}
                onClick={() => gameState === 'playing' && submitAnswer(idx)}
                disabled={gameState !== 'playing'}
                data-testid={`trivia-option-${idx}`}
              >
                <span className="w-8 h-8 rounded-full bg-muted flex items-center justify-center mr-3 font-bold">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="flex-1">{option}</span>
                {showResult && isCorrect && <CheckCircle2 className="w-5 h-5 text-green-500" />}
                {showResult && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-red-500" />}
              </Button>
            );
          })}
        </div>
        
        {/* Answer Result */}
        {gameState === 'answered' && answerResult && (
          <div className={`p-4 rounded-xl ${answerResult.is_correct ? 'bg-green-500/10 border border-green-500/30' : 'bg-red-500/10 border border-red-500/30'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {answerResult.is_correct ? (
                  <CheckCircle2 className="w-6 h-6 text-green-500" />
                ) : (
                  <XCircle className="w-6 h-6 text-red-500" />
                )}
                <span className="font-medium">
                  {answerResult.is_correct ? 'Correct!' : 'Incorrect'}
                </span>
              </div>
              <div className="flex items-center gap-4">
                {answerResult.speed_bonus > 0 && (
                  <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/30 gap-1">
                    <Zap className="w-3 h-3" />
                    +{answerResult.speed_bonus} Speed Bonus!
                  </Badge>
                )}
                <span className="font-bold">+{answerResult.points_earned.toFixed(1)} pts</span>
              </div>
            </div>
            
            <Button 
              onClick={nextQuestion} 
              className="w-full mt-4 gap-2"
              data-testid="next-question-btn"
            >
              {answerResult.game_completed ? (
                <>
                  <Trophy className="w-4 h-4" />
                  View Results
                </>
              ) : (
                <>
                  Next Question
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        )}
        
        {/* Progress */}
        <div className="space-y-1">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Progress</span>
            <span>{questionsAnswered}/{session?.total_questions || 20}</span>
          </div>
          <Progress value={(questionsAnswered / (session?.total_questions || 20)) * 100} className="h-1" />
        </div>
      </CardContent>
    </Card>
  );
};

const TRIVIA_TOPICS = ['history', 'geography', 'biology', 'science', 'current_events'];

export default TriviaGame;
