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
  const [attachment, setAttachment] = useState<{ name: string; url: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      const hasManager = Boolean(
        currentUser.assignedManagerId || currentUser.referredByManagerId
      );
      if (hasManager) {
        // Manager-referred publishers are handled solely by their assigned Manager (no Admin visible)
        return allUsers.filter(
          (u) =>
            u.id === currentUser.assignedManagerId ||
            u.id === currentUser.referredByManagerId
        );
      }
      // Direct / Admin-referred publishers chat directly with Super Admin
      return allUsers.filter((u) => u.role === 'super_admin');
    }
    if (currentUser.role === 'manager') {
      // Manager can chat with assigned/referred publishers and super admins
      return allUsers.filter(
        (u) =>
          u.assignedManagerId === currentUser.id ||
          u.referredByManagerId === currentUser.id ||
          u.role === 'super_admin'
      );
    }
    return [];
  }, [
    allUsers,
    currentUser.id,
    currentUser.role,
    currentUser.assignedManagerId,
    currentUser.referredByManagerId,
    isSuperAdmin,
  ]);

  // Initialize active conversation safely and auto-open first channel if user has no chats yet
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
        return;
      }
    }

    if (myConversations.length > 0) {
      setActiveConvId((prev) =>
        prev && myConversations.some((c) => c.id === prev) ? prev : myConversations[0].id
      );
    } else if (availableChatTargets.length > 0) {
      // Auto-create initial conversation (prefer assigned manager or super_admin)
      const preferredTarget =
        availableChatTargets.find(
          (u) => u.id === currentUser.assignedManagerId || u.id === currentUser.referredByManagerId
        ) ||
        availableChatTargets.find((u) => u.role === 'super_admin') ||
        availableChatTargets[0];
      if (preferredTarget) {
        const conv = getOrCreateConversation(currentUser.id, preferredTarget.id);
        setConversations(getConversations());
        setActiveConvId(conv.id);
      }
    }
  }, [
    initialTargetUserId,
    currentUser.id,
    currentUser.assignedManagerId,
    currentUser.referredByManagerId,
    availableChatTargets,
    myConversations,
  ]);

  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    setMessages(getMessages(activeConvId));
    const timer = window.setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [activeConvId, conversations]);

  const activeConv = myConversations.find((c) => c.id === activeConvId);

  // Find recipient in active conversation (fallback to first available target so Send works reliably)
  const recipientId =
    activeConv?.participants.find((p) => p !== currentUser.id) ||
    availableChatTargets[0]?.id ||
    '';
  const recipientUser = allUsers.find((u) => u.id === recipientId);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = messageText.trim();
    if (!cleanText && !attachment) return;

    let targetConvId = activeConvId;
    let targetRecipientId = activeConv?.participants.find((p) => p !== currentUser.id) || recipientId;

    if (!targetConvId) {
      const fallbackTarget = availableChatTargets[0];
      if (!fallbackTarget) return;
      const created = getOrCreateConversation(currentUser.id, fallbackTarget.id);
      targetConvId = created.id;
      targetRecipientId = fallbackTarget.id;
      setActiveConvId(created.id);
    }

    if (!targetRecipientId) return;

    sendChatMessage({
      conversationId: targetConvId,
      senderId: currentUser.id,
      recipientId: targetRecipientId,
      text: cleanText || (attachment ? `Sent attachment: ${attachment.name}` : ''),
      attachmentName: attachment?.name,
      attachmentUrl: attachment?.url,
    });

    setMessageText('');
    setAttachment(null);
    setConversations(getConversations());
    setMessages(getMessages(targetConvId));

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

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('Please select a file under 2MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setAttachment({ name: file.name, url: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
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
            const liveOtherUser = allUsers.find((u) => u.id === otherParticipantId);
            const meta = conv.participantMeta[otherParticipantId] || {
              name: 'Support Agent',
              role: 'super_admin',
              avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
              email: 'clickdealeradmin@gmail.com',
            };
            const displayAvatar = liveOtherUser?.avatar || meta.avatar;
            const displayName = liveOtherUser?.name || meta.name;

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
                    src={displayAvatar}
                    alt={displayName}
                    className="w-9 h-9 rounded-full object-cover border border-slate-700"
                  />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 bg-emerald-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-200 truncate">{displayName}</p>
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
          {!recipientId ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 px-4">
              <MessageSquare className="w-8 h-8 text-indigo-400/60 mb-2" />
              <p className="text-xs font-semibold text-slate-300">কোনো চ্যাট রিসিপিয়েন্ট পাওয়া যায়নি</p>
              <p className="text-[11px] text-slate-500 mt-1">
                নতুন ইউজার বা ম্যানেজার একাউন্ট যুক্ত হলে এখান থেকে সরাসরি মেসেজ পাঠাতে পারবেন।
              </p>
            </div>
          ) : (
            messages.map((msg) => {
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
                      msg.attachmentUrl.startsWith('data:image/') ? (
                        <div className="mt-2 rounded-xl overflow-hidden border border-white/10">
                          <img
                            src={msg.attachmentUrl}
                            alt={msg.attachmentName || 'Attachment'}
                            className="max-h-48 w-auto object-contain bg-black/30"
                          />
                        </div>
                      ) : (
                        <div className="mt-2 p-2 rounded-xl bg-black/30 border border-white/10 flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-indigo-300" />
                          <a
                            href={msg.attachmentUrl}
                            download={msg.attachmentName || 'attachment'}
                            className="text-[11px] underline truncate"
                          >
                            {msg.attachmentName || 'Attachment'}
                          </a>
                        </div>
                      )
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
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Attachment preview if selected */}
        {attachment && (
          <div className="px-4 py-1.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs text-indigo-300">
            <span className="flex items-center space-x-1.5 truncate">
              <Paperclip className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Attached: {attachment.name}</span>
            </span>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              className="text-slate-400 hover:text-white ml-2"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Message Input Box */}
        <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center space-x-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,.txt"
            onChange={handleFileAttach}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={!recipientId}
            className="p-2 text-slate-400 hover:text-indigo-400 disabled:opacity-40 rounded-lg hover:bg-slate-800 transition-colors"
            title="Attach Screenshot / Proof"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <input
            type="text"
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            disabled={!recipientId}
            placeholder={
              recipientUser
                ? `Message ${recipientUser.name}...`
                : recipientId
                ? 'Type your message...'
                : 'No recipient selected...'
            }
            className="flex-1 px-3.5 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={!recipientId || (!messageText.trim() && !attachment)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-md shadow-indigo-600/30 cursor-pointer disabled:cursor-not-allowed"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
