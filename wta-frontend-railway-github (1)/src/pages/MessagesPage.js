import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Skeleton } from '../components/ui/skeleton';
import { toast } from 'sonner';
import { 
  MessageCircle, Send, ArrowLeft, Plus, Users, Search, 
  Check, CheckCheck, MoreVertical, UserPlus, LogOut, X
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const MessagesPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [showAddParticipant, setShowAddParticipant] = useState(false);
  
  const messagesEndRef = useRef(null);
  const messageInputRef = useRef(null);

  // Check for conversation ID or start new conversation from URL params
  const conversationIdParam = searchParams.get('id');
  const startWithUserId = searchParams.get('start');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/auth?redirect=/messages');
      return;
    }
    fetchConversations();
  }, [user, authLoading]);

  // Handle starting a new conversation from profile page
  useEffect(() => {
    if (startWithUserId && user && !authLoading) {
      startConversationWithUser(startWithUserId);
    }
  }, [startWithUserId, user, authLoading]);

  const startConversationWithUser = async (userId) => {
    try {
      // Fetch user info first
      const userResponse = await axios.get(`${API}/users/${userId}`);
      const targetUser = userResponse.data;
      
      // Create or get existing conversation
      const response = await axios.post(`${API}/conversations`, {
        participant_ids: [userId],
        is_group: false
      });
      
      setSelectedConversation(response.data);
      
      // Clear the URL param
      navigate('/messages', { replace: true });
      
      // Refresh conversations list
      fetchConversations();
    } catch (error) {
      console.error('Failed to start conversation:', error);
      toast.error('Failed to start conversation');
    }
  };

  useEffect(() => {
    if (conversationIdParam && conversations.length > 0) {
      const conv = conversations.find(c => c.id === conversationIdParam);
      if (conv) {
        setSelectedConversation(conv);
      }
    }
  }, [conversationIdParam, conversations]);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id);
    }
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Polling for new messages
  useEffect(() => {
    if (!selectedConversation) return;
    
    const interval = setInterval(() => {
      fetchMessages(selectedConversation.id, true);
    }, 5000);
    
    return () => clearInterval(interval);
  }, [selectedConversation]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const response = await axios.get(`${API}/conversations`);
      setConversations(response.data.conversations);
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId, silent = false) => {
    try {
      const response = await axios.get(`${API}/conversations/${conversationId}/messages?limit=100`);
      setMessages(response.data.messages);
      
      // Refresh conversations to update unread count
      if (!silent) {
        fetchConversations();
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation || sendingMessage) return;
    
    setSendingMessage(true);
    try {
      const response = await axios.post(`${API}/conversations/${selectedConversation.id}/messages`, {
        text: newMessage.trim()
      });
      
      setMessages(prev => [...prev, response.data]);
      setNewMessage('');
      
      // Update conversation list
      fetchConversations();
    } catch (error) {
      toast.error('Failed to send message');
    } finally {
      setSendingMessage(false);
      messageInputRef.current?.focus();
    }
  };

  const handleSearchUsers = async (query) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    
    setSearching(true);
    try {
      const response = await axios.get(`${API}/users/search?q=${encodeURIComponent(query)}&limit=10`);
      setSearchResults(response.data.users);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectUser = (selectedUser) => {
    if (selectedUsers.find(u => u.id === selectedUser.id)) {
      setSelectedUsers(selectedUsers.filter(u => u.id !== selectedUser.id));
    } else {
      setSelectedUsers([...selectedUsers, selectedUser]);
    }
  };

  const handleStartConversation = async () => {
    if (selectedUsers.length === 0) return;
    
    const isGroup = isCreatingGroup || selectedUsers.length > 1;
    
    if (isGroup && !groupName.trim()) {
      toast.error('Please enter a group name');
      return;
    }
    
    try {
      const response = await axios.post(`${API}/conversations`, {
        participant_ids: selectedUsers.map(u => u.id),
        name: isGroup ? groupName.trim() : null,
        is_group: isGroup
      });
      
      // Check if conversation already exists in list (for DMs that return existing conv)
      const existingIndex = conversations.findIndex(c => c.id === response.data.id);
      if (existingIndex === -1) {
        setConversations(prev => [response.data, ...prev]);
      }
      
      setSelectedConversation(response.data);
      setShowNewChat(false);
      setSelectedUsers([]);
      setGroupName('');
      setSearchQuery('');
      setSearchResults([]);
      setIsCreatingGroup(false);
    } catch (error) {
      toast.error('Failed to create conversation');
    }
  };

  const handleAddParticipant = async (userId) => {
    if (!selectedConversation || !selectedConversation.is_group) return;
    
    try {
      await axios.post(`${API}/conversations/${selectedConversation.id}/participants?user_id=${userId}`);
      toast.success('Participant added');
      setShowAddParticipant(false);
      
      // Refresh conversation
      const response = await axios.get(`${API}/conversations/${selectedConversation.id}`);
      setSelectedConversation(response.data);
      fetchConversations();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add participant');
    }
  };

  const handleLeaveConversation = async () => {
    if (!selectedConversation) return;
    
    try {
      await axios.delete(`${API}/conversations/${selectedConversation.id}/leave`);
      toast.success('Left the conversation');
      setSelectedConversation(null);
      fetchConversations();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to leave conversation');
    }
  };

  const getConversationName = (conv) => {
    if (conv.name) return conv.name;
    const otherParticipants = conv.participants.filter(p => p.id !== user?.id);
    return otherParticipants.map(p => p.display_name).join(', ') || 'Unknown';
  };

  const getConversationAvatar = (conv) => {
    if (conv.is_group) return null;
    const other = conv.participants.find(p => p.id !== user?.id);
    return other?.avatar_url;
  };

  const formatMessageTime = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diff < 604800000) return date.toLocaleDateString([], { weekday: 'short' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  if (authLoading || loading) {
    return (
      <div className="h-[calc(100vh-4rem)] flex">
        <div className="w-80 border-r border-border p-4">
          <Skeleton className="h-10 w-full mb-4" />
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-16 w-full mb-2" />
          ))}
        </div>
        <div className="flex-1 flex items-center justify-center">
          <Skeleton className="h-40 w-40" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex" data-testid="messages-page">
      {/* Conversations List */}
      <div className={`w-full md:w-80 border-r border-border flex flex-col bg-background ${selectedConversation ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-unbounded font-bold text-xl">Messages</h2>
            <Dialog open={showNewChat} onOpenChange={setShowNewChat}>
              <DialogTrigger asChild>
                <Button size="icon" variant="ghost" data-testid="new-chat-btn">
                  <Plus className="w-5 h-5" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md bg-card">
                <DialogHeader>
                  <DialogTitle className="font-unbounded">New Conversation</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  {/* Toggle Group Chat */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant={isCreatingGroup ? "default" : "outline"}
                      size="sm"
                      onClick={() => setIsCreatingGroup(!isCreatingGroup)}
                      className="gap-2"
                    >
                      <Users className="w-4 h-4" />
                      {isCreatingGroup ? 'Creating Group' : 'Create Group Chat'}
                    </Button>
                  </div>
                  
                  {/* Group Name Input */}
                  {(isCreatingGroup || selectedUsers.length > 1) && (
                    <Input
                      placeholder="Group name..."
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      data-testid="group-name-input"
                    />
                  )}
                  
                  {/* Selected Users */}
                  {selectedUsers.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selectedUsers.map(u => (
                        <Badge key={u.id} variant="secondary" className="gap-1 pr-1">
                          {u.display_name}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-4 w-4 p-0"
                            onClick={() => handleSelectUser(u)}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  )}
                  
                  {/* Search Users */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search users..."
                      className="pl-9"
                      value={searchQuery}
                      onChange={(e) => handleSearchUsers(e.target.value)}
                      data-testid="user-search-input"
                    />
                  </div>
                  
                  {/* Search Results */}
                  <ScrollArea className="h-48">
                    {searching ? (
                      <div className="text-center py-4 text-muted-foreground">Searching...</div>
                    ) : searchResults.length > 0 ? (
                      <div className="space-y-1">
                        {searchResults.map(u => (
                          <div
                            key={u.id}
                            className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                              selectedUsers.find(su => su.id === u.id) 
                                ? 'bg-primary/20' 
                                : 'hover:bg-muted/50'
                            }`}
                            onClick={() => handleSelectUser(u)}
                            data-testid={`user-result-${u.id}`}
                          >
                            <Avatar className="w-8 h-8">
                              <AvatarImage src={u.avatar_url} />
                              <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                                {u.display_name?.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{u.display_name}</p>
                              <p className="text-xs text-muted-foreground">@{u.username}</p>
                            </div>
                            {selectedUsers.find(su => su.id === u.id) && (
                              <Check className="w-4 h-4 text-primary" />
                            )}
                          </div>
                        ))}
                      </div>
                    ) : searchQuery.length >= 2 ? (
                      <div className="text-center py-4 text-muted-foreground">No users found</div>
                    ) : null}
                  </ScrollArea>
                  
                  {/* Start Conversation Button */}
                  <Button
                    className="w-full"
                    disabled={selectedUsers.length === 0}
                    onClick={handleStartConversation}
                    data-testid="start-conversation-btn"
                  >
                    {selectedUsers.length > 1 || isCreatingGroup ? 'Create Group' : 'Start Chat'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
        {/* Conversations List */}
        <ScrollArea className="flex-1">
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No conversations yet</p>
              <p className="text-sm mt-2">Start a new chat!</p>
            </div>
          ) : (
            <div className="p-2">
              {conversations.map(conv => (
                <div
                  key={conv.id}
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedConversation?.id === conv.id 
                      ? 'bg-primary/20' 
                      : 'hover:bg-muted/50'
                  }`}
                  onClick={() => setSelectedConversation(conv)}
                  data-testid={`conversation-${conv.id}`}
                >
                  <div className="relative">
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={getConversationAvatar(conv)} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {conv.is_group ? <Users className="w-5 h-5" /> : getConversationName(conv).charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {conv.unread_count > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent text-accent-foreground text-xs rounded-full flex items-center justify-center font-bold">
                        {conv.unread_count > 9 ? '9+' : conv.unread_count}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-medium truncate">{getConversationName(conv)}</p>
                      {conv.last_message && (
                        <span className="text-xs text-muted-foreground">
                          {formatMessageTime(conv.last_message.created_at)}
                        </span>
                      )}
                    </div>
                    {conv.last_message && (
                      <p className="text-sm text-muted-foreground truncate">
                        {conv.last_message.sender_id === user?.id ? 'You: ' : ''}
                        {conv.last_message.text}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>
      
      {/* Chat Area */}
      <div className={`flex-1 flex flex-col ${selectedConversation ? 'flex' : 'hidden md:flex'}`}>
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-border flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setSelectedConversation(null)}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <Avatar className="w-10 h-10">
                <AvatarImage src={getConversationAvatar(selectedConversation)} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {selectedConversation.is_group 
                    ? <Users className="w-5 h-5" /> 
                    : getConversationName(selectedConversation).charAt(0).toUpperCase()
                  }
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{getConversationName(selectedConversation)}</p>
                {selectedConversation.is_group && (
                  <p className="text-xs text-muted-foreground">
                    {selectedConversation.participants.length} members
                  </p>
                )}
              </div>
              
              {/* Conversation Options */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <MoreVertical className="w-5 h-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {selectedConversation.is_group && (
                    <DropdownMenuItem onClick={() => setShowAddParticipant(true)}>
                      <UserPlus className="w-4 h-4 mr-2" />
                      Add Participant
                    </DropdownMenuItem>
                  )}
                  {selectedConversation.is_group && (
                    <DropdownMenuItem onClick={handleLeaveConversation} className="text-destructive">
                      <LogOut className="w-4 h-4 mr-2" />
                      Leave Group
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            
            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.map((msg, idx) => {
                  const isOwn = msg.sender_id === user?.id;
                  const showAvatar = !isOwn && (idx === 0 || messages[idx - 1]?.sender_id !== msg.sender_id);
                  
                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2 ${isOwn ? 'justify-end' : 'justify-start'}`}
                      data-testid={`message-${msg.id}`}
                    >
                      {!isOwn && (
                        <Avatar className={`w-8 h-8 ${showAvatar ? 'visible' : 'invisible'}`}>
                          <AvatarImage src={msg.sender_avatar} />
                          <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                            {msg.sender_display_name?.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <div className={`max-w-[70%] ${isOwn ? 'order-1' : 'order-2'}`}>
                        {!isOwn && showAvatar && selectedConversation.is_group && (
                          <p className="text-xs text-muted-foreground mb-1 ml-1">
                            {msg.sender_display_name}
                          </p>
                        )}
                        <div
                          className={`px-4 py-2 rounded-2xl ${
                            isOwn 
                              ? 'bg-primary text-primary-foreground rounded-br-md' 
                              : 'bg-muted rounded-bl-md'
                          }`}
                        >
                          <p className="break-words">{msg.text}</p>
                        </div>
                        <p className={`text-xs text-muted-foreground mt-1 ${isOwn ? 'text-right mr-1' : 'ml-1'}`}>
                          {formatMessageTime(msg.created_at)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>
            
            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-border">
              <div className="flex gap-2">
                <Input
                  ref={messageInputRef}
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  disabled={sendingMessage}
                  data-testid="message-input"
                />
                <Button 
                  type="submit" 
                  disabled={!newMessage.trim() || sendingMessage}
                  data-testid="send-message-btn"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="font-medium">Select a conversation</p>
              <p className="text-sm mt-2">Or start a new one!</p>
            </div>
          </div>
        )}
      </div>
      
      {/* Add Participant Dialog */}
      <Dialog open={showAddParticipant} onOpenChange={setShowAddParticipant}>
        <DialogContent className="sm:max-w-md bg-card">
          <DialogHeader>
            <DialogTitle className="font-unbounded">Add Participant</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => handleSearchUsers(e.target.value)}
              />
            </div>
            <ScrollArea className="h-48">
              {searchResults.filter(u => !selectedConversation?.participants.find(p => p.id === u.id)).map(u => (
                <div
                  key={u.id}
                  className="flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-muted/50"
                  onClick={() => handleAddParticipant(u.id)}
                >
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={u.avatar_url} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                      {u.display_name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{u.display_name}</p>
                    <p className="text-xs text-muted-foreground">@{u.username}</p>
                  </div>
                  <Button size="sm" variant="ghost">
                    <UserPlus className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MessagesPage;
