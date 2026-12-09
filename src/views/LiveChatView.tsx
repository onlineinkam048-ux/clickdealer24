import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  MessageSquare,
  Send,
  Paperclip,
  Image,
  Search,
  CheckCheck,
  Check,
  Clock,
  Shield,
  Briefcase,
  UserCheck,
  Headphones,
  X,
  FileText
} from 'lucide-react';
import { User, Conversation, LiveChatMessage } from '../types';
import {
  getConversations,
  getMessages,
  sendChatMessage,
  getAllUsers,
  getOrCreateConversation,
  subscribeToStore,
} from '../lib/storage';

interface LiveChatViewProps {
  currentUser: User;
  initialTargetUserId?: string;
}

export const LiveChatView: React.FC<LiveChatViewProps> = ({
  currentUser,
  initialTargetUserId,
}) => {
  const [conversations, setConversations] = useState<Conversation[]>(getConversations());
  const [activeConvId, setActiveConvId] = useState<string>('');
  const [messages, setMessages] = useState<LiveChatMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [search, setSearch] = useState('');
  const [attachmentName, setAttachmentName] = useState<string | null>(null);

  const [allUsers, setAllUsers] = useState<User[]>(() => getAllUsers());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setAllUsers(getAllUsers());
      setConversations(getConversations());
    });
    return () => unsub();
  }, []);

  // Filter conversations where current user is a participant or if Super Admin, can view all
  const isSuperAdmin = currentUser.role === 'super_admin';
  const myConversations = useMemo(
    () =>
      conversations.filter(
        (c) => isSuperAdmin || c.participants.includes(currentUser.id)
      ),
    [conversations, isSuperAdmin, currentUser.id]
  );

  // Restrict who a user can start a new chat with
  const availableChatTargets = useMemo(() => {
    if (isSuperAdmin) {
      return allUsers.filter((u) => u.id !== currentUser.id);
    }
    if (currentUser.role === 'publisher') {
      // Publisher can only chat with assigned manager and admins
      return allUsers.filter(
        (u) =>
          u.id === currentUser.assignedManagerId ||
          u.role === 'super_admin'
      );
    }
    if (currentUser.role === 'manager') {
      // Manager can only chat with assigned publishers and admins
      return allUsers.filter(
        (u) =>
          u.assignedManagerId === currentUser.id ||
          u.role === 'super_admin'
      );
    }
    return [];
  }, [allUsers, currentUser.id, currentUser.role, currentUser.assignedManagerId, isSuperAdmin]);

  // Initialize active conversation safely without triggering update loops
  useEffect(() => {
    if (initialTargetUserId && initialTargetUserId !== currentUser.id) {
      const isAuthorized = availableChatTargets.some((t: User) => t.id === initialTargetUserId);
      if (isAuthorized) {
        const currentList = getConversations();
        const existingConv = currentList.find(
          (c) => c.participants.includes(currentUser.id) && c.participants.includes(initialTargetUserId)
        );
        if (existingConv) {
          setActiveConvId((prev) => (prev === existingConv.id ? prev : existingConv.id));
        } else {
          const conv = getOrCreateConversation(currentUser.id, initialTargetUserId);
          setConversations(getConversations());
          setActiveConvId(conv.id);
        }
      }
    } else if (myConversations.length > 0) {
      setActiveConvId((prev) => (prev ? prev : myConversations[0].id));
    }
  }, [initialTargetUserId, currentUser.id, availableChatTargets, myConversations]);

  useEffect(() => {
    if (!activeConvId) return;
    setMessages(getMessages(activeConvId));
    const timer = window.setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [activeConvId, conversations]);

  const activeConv = myConversations.find((c) => c.id === activeConvId);

  // Find recipient in active conversation
  const recipientId = activeConv?.participants.find((p) => p !== currentUser.id) || '';
  const recipientUser = allUsers.find((u) => u.id === recipientId);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!messageText.trim() && !attachmentName) || !activeConvId || !recipientId) return;

    sendChatMessage({
      conversationId: activeConvId,
      senderId: currentUser.id,
      recipientId: recipientId,
      text: messageText.trim() || 'Attached file document',
      attachmentName: attachmentName || undefined,
      attachmentUrl: attachmentName ? 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800' : undefined,
    });

    setMessageText('');
    setAttachmentName(null);
    setConversations(getConversations());
    setMessages(getMessages(activeConvId));

    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleStartChatWith = (targetUserId: string) => {
    const isAuthorized = availableChatTargets.some((t: User) => t.id === targetUserId);
    if (!isAuthorized) return;

    const conv = getOrCreateConversation(currentUser.id, targetUserId);
    setConversations(getConversations());
    setActiveConvId(conv.id);
  };

  const handleAttachMockFile = () => {
    setAttachmentName('traffic_stats_screenshot.png');
  };

  return (
    <div className="h-[calc(100vh-140px)] min-h-[500px] flex flex-col md:flex-row rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden shadow-2xl animate-in fade-in duration-300">
      {/* Left Column: Conversations List */}
      <div className="w-full md:w-80 border-r border-slate-800 flex flex-col bg-[#0c111e]">
        <div className="p-3.5 border-b border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              <span>Network Live Chat</span>
            </h3>
            <span className="text-[10px] text-emerald-400 font-semibold flex items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1 animate-pulse" />
              Online
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200"
            />
          </div>
        </div>

        {/* Available Fast Channels */}
        <div className="p-2 border-b border-slate-800/80 bg-slate-950/40">
          <p className="text-[10px] uppercase font-bold text-slate-500 px-2 mb-1.5">Direct Channels</p>
          <div className="flex items-center space-x-1.5 px-1 overflow-x-auto">
            {availableChatTargets
              .filter((u: User) => u.name.toLowerCase().includes(search.toLowerCase()))
              .slice(0, 10)
              .map((u: User) => (
                <button
                  key={u.id}
                  onClick={() => handleStartChatWith(u.id)}
                  className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 flex items-center space-x-1 shrink-0"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>{u.name.split(' ')[0]}</span>
                </button>
              ))}
          </div>
        </div>

        {/* Conversations Scroll */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/50">
          {myConversations.map((conv) => {
            const isSelected = conv.id === activeConvId;
            const otherParticipantId =
              conv.participants.find((p) => p !== currentUser.id) || conv.participants[0];
            const meta = conv.participantMeta[otherParticipantId] || {
              name: 'Support Agent',
              role: 'super_admin',
              avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
              email: 'clickdealeradmin@gmail.com',
            };

            return (
              <div
                key={conv.id}
                onClick={() => setActiveConvId(conv.id)}
                className={`p-3 cursor-pointer transition-colors flex items-start space-x-3 ${
                  isSelected ? 'bg-indigo-600/15 border-l-2 border-indigo-500' : 'hover:bg-slate-850/60'
                }`}
              >
                <div className="relative shrink-0">
                  <img
                    src={meta.avatar}
                    alt={meta.name}
                    className="w-9 h-9 rounded-full object-cover border border-slate-700"
                  />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 bg-emerald-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-200 truncate">{meta.name}</p>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(conv.lastMessageTimestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{conv.lastMessage}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Column: Chat Box & Messages */}
      <div className="flex-1 flex flex-col bg-[#0b0f1a]">
        {/* Chat Header */}
        <div className="p-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <img
                src={recipientUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
                alt={recipientUser?.name || 'User'}
                className="w-9 h-9 rounded-full object-cover border border-slate-700"
              />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 bg-emerald-500" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="text-xs font-bold text-white tracking-wide">
                  {recipientUser?.name || 'Direct Channel'}
                </h4>
                <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300">
                  {recipientUser?.role.replace('_', ' ') || 'Contact'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                {recipientUser?.email} • {recipientUser?.country || 'Bangladesh'}
              </p>
            </div>
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg) => {
            const isMe = msg.senderId === currentUser.id;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-full`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-xs shadow-md ${
                    isMe
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-br-none'
                      : 'bg-slate-800/90 text-slate-200 border border-slate-700/80 rounded-bl-none'
                  }`}
                >
                  {!isMe && (
                    <p className="text-[10px] font-bold text-indigo-300 mb-1">
                      {msg.senderName} ({msg.senderRole})
                    </p>
                  )}
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                  {msg.attachmentUrl && (
                    <div className="mt-2 p-2 rounded-xl bg-black/30 border border-white/10 flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-indigo-300" />
                      <span className="text-[11px] underline truncate">{msg.attachmentName}</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center space-x-1 text-[10px] text-slate-500 mt-1 px-1">
                  <span>
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {isMe && <CheckCheck className="w-3 h-3 text-indigo-400" />}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Attachment preview if selected */}
        {attachmentName && (
          <div className="px-4 py-1.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs text-indigo-300">
            <span className="flex items-center space-x-1.5">
              <Paperclip className="w-3.5 h-3.5" />
              <span>Attached: {attachmentName}</span>
            </span>
            <button onClick={() => setAttachmentName(null)} className="text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Message Input Box */}
        <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center space-x-2">
          <button
            type="button"
            onClick={handleAttachMockFile}
            className="p-2 text-slate-400 hover:text-indigo-400 rounded-lg hover:bg-slate-800 transition-colors"
            title="Attach Screenshot / Proof"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <input
            type="text"
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder={`Message ${recipientUser?.name || 'chat'}...`}
            className="flex-1 px-3.5 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
          />

          <button
            type="submit"
            disabled={!messageText.trim() && !attachmentName}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-md shadow-indigo-600/30"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
