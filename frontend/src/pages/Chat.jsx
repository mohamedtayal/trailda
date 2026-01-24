import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Send, MoreVertical, Flag, Ban, UserX, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

export default function Chat() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, joinMatch, leaveMatch, sendTyping, sendStopTyping } = useSocket();
  
  const [match, setMatch] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    loadChat();
    joinMatch(matchId);
    
    return () => {
      leaveMatch(matchId);
    };
  }, [matchId]);

  useEffect(() => {
    if (socket) {
      socket.on('new_message', handleNewMessage);
      socket.on('user_typing', handleTyping);
      socket.on('user_stop_typing', handleStopTyping);

      return () => {
        socket.off('new_message', handleNewMessage);
        socket.off('user_typing', handleTyping);
        socket.off('user_stop_typing', handleStopTyping);
      };
    }
  }, [socket]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadChat = async () => {
    try {
      const [matchRes, messagesRes] = await Promise.all([
        api.getMatch(matchId),
        api.getMessages(matchId)
      ]);
      setMatch(matchRes.data);
      setMessages(messagesRes.data.messages);
    } catch (err) {
      setError(err.message || 'Failed to load chat');
    } finally {
      setLoading(false);
    }
  };

  const handleNewMessage = (message) => {
    if (message.match_id === matchId) {
      setMessages(prev => [...prev, message]);
      setOtherTyping(false);
    }
  };

  const handleTyping = ({ matchId: typingMatchId, userId }) => {
    if (typingMatchId === matchId && userId !== user.id) {
      setOtherTyping(true);
    }
  };

  const handleStopTyping = ({ matchId: typingMatchId, userId }) => {
    if (typingMatchId === matchId && userId !== user.id) {
      setOtherTyping(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleInputChange = (e) => {
    setNewMessage(e.target.value);
    sendTyping(matchId);
    
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendStopTyping(matchId);
    }, 1000);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    setSending(true);
    sendStopTyping(matchId);

    try {
      const { data } = await api.sendMessage(matchId, newMessage.trim());
      setMessages(prev => [...prev, data]);
      setNewMessage('');
    } catch (err) {
      setError(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleUnmatch = async () => {
    if (!confirm('Are you sure you want to unmatch?')) return;
    try {
      await api.unmatch(matchId);
      navigate('/matches');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBlock = async () => {
    if (!confirm('Block this user? They won\'t be able to contact you.')) return;
    try {
      await api.blockUser(match.profile.user_id);
      navigate('/matches');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReport = async () => {
    const reason = prompt('Why are you reporting this user?\n(spam, inappropriate, harassment, fake, other)');
    if (!reason) return;
    try {
      await api.reportUser(match.profile.user_id, reason);
      alert('Report submitted. User has been blocked.');
      navigate('/matches');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Match not found</p>
          <Link to="/matches" className="btn btn-primary">Back to Matches</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate('/matches')} className="p-1">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <img
          src={match.profile.photos?.[0]?.url || '/placeholder.svg'}
          alt={match.profile.name}
          className="w-10 h-10 rounded-full object-cover"
        />
        <div className="flex-1">
          <h2 className="font-semibold">{match.profile.name}</h2>
          {otherTyping && <p className="text-xs text-primary-500">typing...</p>}
        </div>
        <div className="relative">
          <button onClick={() => setShowMenu(!showMenu)} className="p-2">
            <MoreVertical className="w-5 h-5" />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-lg py-1 w-48 z-10">
              <button onClick={handleUnmatch} className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-2">
                <UserX className="w-4 h-4" /> Unmatch
              </button>
              <button onClick={handleBlock} className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-2">
                <Ban className="w-4 h-4" /> Block
              </button>
              <button onClick={handleReport} className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-2 text-red-600">
                <Flag className="w-4 h-4" /> Report
              </button>
            </div>
          )}
        </div>
      </header>

      {error && (
        <div className="p-3 bg-red-50 border-b border-red-200 flex items-center gap-2 text-red-700">
          <AlertCircle className="w-5 h-5" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            <p>No messages yet. Say hi! 👋</p>
          </div>
        )}
        {messages.map(msg => (
          <div
            key={msg.id}
            className={`flex ${msg.sender_id === user.id ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[75%] px-4 py-2 rounded-2xl ${
                msg.sender_id === user.id
                  ? 'bg-primary-500 text-white rounded-br-md'
                  : 'bg-white text-gray-900 rounded-bl-md shadow'
              }`}
            >
              <p>{msg.content}</p>
              <p className={`text-xs mt-1 ${msg.sender_id === user.id ? 'text-primary-100' : 'text-gray-400'}`}>
                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="bg-white border-t p-4 flex gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={handleInputChange}
          placeholder="Type a message..."
          className="input flex-1"
          maxLength={1000}
        />
        <button
          type="submit"
          disabled={!newMessage.trim() || sending}
          className="btn btn-primary px-4"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
