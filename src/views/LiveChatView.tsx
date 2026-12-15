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
  FileText,
  Trash2,
  Power,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
} from 'lucide-react';
import { User, Conversation, LiveChatMessage } from '../types';
import {
  getConversations,
  getMessages,
  sendChatMessage,
  getAllUsers,
  getOrCreateConversation,
  subscribeToStore,
  deleteConversation,
  deleteChatMessage,
  clearConversationMessages,
  toggleUserOnlineStatus,
  toggleAdminOnlineStatus,
  getPlatformSettings,
} from '../lib/storage';

interface LiveChatViewProps {
  currentUser: User;
  initialTargetUserId?: string;
}

interface DeleteModalState {
  isOpen: boolean;
  type: 'conversation' | 'clear' | 'message';
  conversationId?: string;
  messageId?: string;
  targetName?: string;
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
  const [adminOnlineStatus, setAdminOnlineStatus] = useState<boolean>(() => {
    const s = getPlatformSettings();
    return s.adminProfile?.isOnline ?? true;
  });

  const [deleteModal, setDeleteModal] = useState<DeleteModalState | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [mobilePanel, setMobilePanel] = useState<'list' | 'chat'>(() =>
    initialTargetUserId ? 'chat' : 'list'
  );

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isSuperAdmin = currentUser.role === 'super_admin';

  // Keep store in sync
  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setAllUsers(getAllUsers());
      setConversations(getConversations());
      const s = getPlatformSettings();
      setAdminOnlineStatus(s.adminProfile?.isOnline ?? true);
    });
    return () => unsub();
  }, []);

  // Auto-dismiss notice
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(t);
  }, [notice]);

  // Filter conversations: super admin can view all or user-participating chats
  const myConversations = useMemo(
    () =>
      conversations.filter(
        (c) => isSuperAdmin || c.participants.includes(currentUser.id)
      ),
    [conversations, isSuperAdmin, currentUser.id]
  );

  // Available chat targets
  const availableChatTargets = useMemo(() => {
    if (isSuperAdmin) {
      return allUsers.filter((u) => u.id !== currentUser.id);
    }
    if (currentUser.role === 'publisher') {
      const hasManager = Boolean(
        currentUser.assignedManagerId || currentUser.referredByManagerId
      );
      if (hasManager) {
        return allUsers.filter(
          (u) =>
            u.id === currentUser.assignedManagerId ||
            u.id === currentUser.referredByManagerId
        );
      }
      return allUsers.filter((u) => u.role === 'super_admin');
    }
    if (currentUser.role === 'manager') {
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

  // Initialize active conversation safely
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

  // Load active messages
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

  // Find recipient in active conversation
  const recipientId =
    activeConv?.participants.find((p) => p !== currentUser.id) ||
    availableChatTargets[0]?.id ||
    '';
  const recipientUser = allUsers.find((u) => u.id === recipientId);
  const isRecipientOnline = recipientUser ? (recipientUser.isOnline !== false) : true;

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
    setMobilePanel('chat');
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

  // Super Admin: Toggle Admin's own online / offline status
  const handleToggleAdminOnline = () => {
    if (!isSuperAdmin) return;
    const nextStatus = toggleAdminOnlineStatus(undefined, currentUser);
    setAdminOnlineStatus(nextStatus);
    setNotice({
      type: 'success',
      message: `অ্যাডমিন স্ট্যাটাস এখন ${nextStatus ? 'অনলাইন (Online)' : 'অফলাইন (Offline)'} করা হয়েছে।`,
    });
  };

  // Super Admin: Toggle any User/Manager's online / offline status
  const handleToggleUserOnline = (targetUserId: string) => {
    if (!isSuperAdmin) return;
    const target = allUsers.find((u) => u.id === targetUserId);
    if (!target) return;
    const nextStatus = toggleUserOnlineStatus(targetUserId, undefined, currentUser);
    setAllUsers(getAllUsers());
    setNotice({
      type: 'success',
      message: `${target.name} (${target.role}) স্ট্যাটাস এখন ${nextStatus ? 'অনলাইন (Online)' : 'অফলাইন (Offline)'} করা হয়েছে।`,
    });
  };

  // Super Admin: Handle confirm delete for conversation / clear / message
  const handleConfirmAction = () => {
    if (!deleteModal) return;

    if (deleteModal.type === 'conversation' && deleteModal.conversationId) {
      const res = deleteConversation(deleteModal.conversationId, currentUser);
      const updatedList = getConversations().filter((c) =>
        isSuperAdmin || c.participants.includes(currentUser.id)
      );
      setConversations(getConversations());
      if (activeConvId === deleteModal.conversationId) {
        setActiveConvId(updatedList[0]?.id || '');
      }
      setNotice({ type: 'success', message: res.message });
    } else if (deleteModal.type === 'clear' && deleteModal.conversationId) {
      clearConversationMessages(deleteModal.conversationId, currentUser);
      setMessages([]);
      setConversations(getConversations());
      setNotice({ type: 'success', message: 'চ্যাট হিস্ট্রি সফলভাবে ক্লিয়ার করা হয়েছে।' });
    } else if (deleteModal.type === 'message' && deleteModal.messageId) {
      deleteChatMessage(deleteModal.messageId, currentUser);
      if (activeConvId) {
        setMessages(getMessages(activeConvId));
      }
      setConversations(getConversations());
      setNotice({ type: 'success', message: 'মেসেজটি মুছে ফেলা হয়েছে।' });
    }

    setDeleteModal(null);
  };

  return (
    <div className="relative h-[calc(100dvh-100px)] sm:h-[calc(100dvh-130px)] min-h-[440px] flex flex-col md:flex-row rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden shadow-2xl animate-in fade-in duration-300">
      {/* Toast Notice */}
      {notice && (
        <div className="absolute top-3 right-4 z-50 flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-emerald-500/50 text-xs text-emerald-300 shadow-2xl shadow-emerald-950/60 animate-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notice.message}</span>
        </div>
      )}

      {/* Left Column: Conversations List */}
      <div
        className={`${
          mobilePanel === 'list' ? 'flex' : 'hidden md:flex'
        } w-full md:w-80 flex-1 md:flex-initial min-h-0 border-r border-slate-800 flex-col bg-[#0c111e]`}
      >
        <div className="p-3.5 border-b border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              <span>Network Live Chat</span>
            </h3>

            {/* Admin Online/Offline Switcher */}
            {isSuperAdmin ? (
              <button
                type="button"
                onClick={handleToggleAdminOnline}
                className={`px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center space-x-1.5 transition-all cursor-pointer ${
                  adminOnlineStatus
                    ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40 hover:bg-emerald-900/80 shadow-sm shadow-emerald-950/40'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                }`}
                title={adminOnlineStatus ? 'Admin is Online (Click to go Offline)' : 'Admin is Offline (Click to go Online)'}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    adminOnlineStatus ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <span>{adminOnlineStatus ? 'Admin: Online' : 'Admin: Offline'}</span>
              </button>
            ) : (
              <span className="text-[10px] text-emerald-400 font-semibold flex items-center">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1 animate-pulse" />
                Online
              </span>
            )}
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
          <div className="flex items-center space-x-1.5 px-1 overflow-x-auto pb-1">
            {availableChatTargets
              .filter((u: User) => u.name.toLowerCase().includes(search.toLowerCase()))
              .slice(0, 10)
              .map((u: User) => {
                const targetOnline = u.isOnline !== false;
                return (
                  <button
                    key={u.id}
                    onClick={() => handleStartChatWith(u.id)}
                    className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 flex items-center space-x-1 shrink-0"
                    title={`${u.name} (${u.role}) — ${targetOnline ? 'Online' : 'Offline'}`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        targetOnline ? 'bg-emerald-400' : 'bg-slate-500'
                      }`}
                    />
                    <span>{u.name.split(' ')[0]}</span>
                  </button>
                );
              })}
          </div>
        </div>

        {/* Conversations Scroll */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/50">
          {myConversations.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              কোনো চ্যাট হিস্ট্রি নেই
            </div>
          ) : (
            myConversations.map((conv) => {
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
              const otherUserOnline = liveOtherUser ? (liveOtherUser.isOnline !== false) : true;

              return (
                <div
                  key={conv.id}
                  onClick={() => {
                    setActiveConvId(conv.id);
                    setMobilePanel('chat');
                  }}
                  className={`p-3 cursor-pointer transition-colors flex items-center justify-between group ${
                    isSelected ? 'bg-indigo-600/15 border-l-2 border-indigo-500' : 'hover:bg-slate-850/60'
                  }`}
                >
                  <div className="flex items-start space-x-3 min-w-0 flex-1">
                    <div className="relative shrink-0">
                      <img
                        src={displayAvatar}
                        alt={displayName}
                        className="w-9 h-9 rounded-full object-cover border border-slate-700"
                      />
                      <span
                        className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${
                          otherUserOnline ? 'bg-emerald-500' : 'bg-slate-500'
                        }`}
                        title={otherUserOnline ? 'Online' : 'Offline'}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-slate-200 truncate">{displayName}</p>
                        <span className="text-[10px] text-slate-500 font-mono ml-1 shrink-0">
                          {new Date(conv.lastMessageTimestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1.5 mt-0.5">
                        <span className="text-[9px] uppercase px-1 rounded bg-slate-800 text-slate-400 font-medium">
                          {liveOtherUser?.role.replace('_', ' ') || 'Chat'}
                        </span>
                        <p className="text-[11px] text-slate-400 truncate">{conv.lastMessage}</p>
                      </div>
                    </div>
                  </div>

                  {/* Super Admin Delete Conversation Action */}
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteModal({
                          isOpen: true,
                          type: 'conversation',
                          conversationId: conv.id,
                          targetName: displayName,
                        });
                      }}
                      title="Delete conversation (চ্যাট মুছে ফেলুন)"
                      className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all shrink-0 ml-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Chat Box & Messages */}
      <div
        className={`${
          mobilePanel === 'chat' ? 'flex' : 'hidden md:flex'
        } flex-1 min-h-0 min-w-0 flex-col bg-[#0b0f1a]`}
      >
        {/* Chat Header */}
        <div className="p-3 sm:p-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5 bg-slate-950/60">
          <div className="flex items-center space-x-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobilePanel('list')}
              className="md:hidden w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
              aria-label="Back to chat list"
              title="Back to Conversations"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="relative shrink-0">
              <img
                src={recipientUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
                alt={recipientUser?.name || 'User'}
                className="w-9 h-9 rounded-full object-cover border border-slate-700"
              />
              <span
                className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${
                  isRecipientOnline ? 'bg-emerald-500 ring-2 ring-emerald-500/30' : 'bg-slate-500'
                }`}
              />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="text-xs font-bold text-white tracking-wide">
                  {recipientUser?.name || 'Direct Channel'}
                </h4>
                <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300">
                  {recipientUser?.role.replace('_', ' ') || 'Contact'}
                </span>
                <span
                  className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    isRecipientOnline
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                      isRecipientOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  {isRecipientOnline ? 'Online' : 'Offline'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                {recipientUser?.email} • {recipientUser?.country || 'Bangladesh'}
              </p>
            </div>
          </div>

          {/* Super Admin Chat Management Actions */}
          {isSuperAdmin && recipientUser && (
            <div className="flex items-center space-x-2">
              {/* Toggle User Online/Offline */}
              <button
                type="button"
                onClick={() => handleToggleUserOnline(recipientUser.id)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border transition-all cursor-pointer shadow-sm ${
                  isRecipientOnline
                    ? 'bg-rose-950/40 text-rose-300 hover:bg-rose-900/60 border-rose-800/40'
                    : 'bg-emerald-950/50 text-emerald-300 hover:bg-emerald-900/70 border-emerald-500/40'
                }`}
                title={
                  isRecipientOnline
                    ? `${recipientUser.name}-কে অফলাইন করুন`
                    : `${recipientUser.name}-কে অনলাইন করুন`
                }
              >
                <Power className="w-3.5 h-3.5" />
                <span>{isRecipientOnline ? 'Set Offline' : 'Set Online'}</span>
              </button>

              {/* Clear Messages */}
              <button
                type="button"
                onClick={() => {
                  if (activeConvId) {
                    setDeleteModal({
                      isOpen: true,
                      type: 'clear',
                      conversationId: activeConvId,
                      targetName: recipientUser.name,
                    });
                  }
                }}
                className="p-1.5 text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-xl border border-slate-800 hover:border-amber-500/30 transition-colors cursor-pointer"
                title="Clear Chat Messages (মেসেজ পরিষ্কার করুন)"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {/* Delete Entire Chat */}
              <button
                type="button"
                onClick={() => {
                  if (activeConvId) {
                    setDeleteModal({
                      isOpen: true,
                      type: 'conversation',
                      conversationId: activeConvId,
                      targetName: recipientUser.name,
                    });
                  }
                }}
                className="px-2.5 py-1.5 bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 hover:text-white border border-rose-800/60 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-sm cursor-pointer"
                title="Delete this entire conversation (সম্পূর্ণ চ্যাট মুছুন)"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Delete Chat</span>
              </button>
            </div>
          )}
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
                  className={`flex flex-col group ${isMe ? 'items-end' : 'items-start'} max-w-full`}
                >
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-xs shadow-md relative ${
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

                  <div className="flex items-center space-x-1.5 text-[10px] text-slate-500 mt-1 px-1">
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {isMe && <CheckCheck className="w-3 h-3 text-indigo-400" />}

                    {/* Super Admin: Delete single message */}
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteModal({
                            isOpen: true,
                            type: 'message',
                            messageId: msg.id,
                          })
                        }
                        title="Delete this message (মেসেজ মুছুন)"
                        className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-500 hover:text-rose-400 transition-opacity ml-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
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

      {/* Delete / Clear Confirmation Modal */}
      {deleteModal?.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-sm w-full p-5 shadow-2xl animate-in zoom-in-95 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  {deleteModal.type === 'conversation'
                    ? 'চ্যাট ডিলিট নিশ্চিতকরণ'
                    : deleteModal.type === 'clear'
                    ? 'চ্যাট হিস্ট্রি পরিষ্কার'
                    : 'মেসেজ ডিলিট নিশ্চিতকরণ'}
                </h3>
                <p className="text-xs text-slate-400">
                  {deleteModal.type === 'conversation'
                    ? 'Delete Conversation'
                    : deleteModal.type === 'clear'
                    ? 'Clear All Messages'
                    : 'Delete Message'}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {deleteModal.type === 'conversation'
                ? `আপনি কি নিশ্চিত ${
                    deleteModal.targetName ? `"${deleteModal.targetName}"-এর সাথে` : ''
                  } সম্পূর্ণ চ্যাট হিস্ট্রি ডিলিট করতে চান? এই একাউন্টের সকল মেসেজ মুছে যাবে।`
                : deleteModal.type === 'clear'
                ? `আপনি কি নিশ্চিত এই চ্যাটের সকল মেসেজ ক্লিয়ার করতে চান?`
                : 'আপনি কি নিশ্চিত এই মেসেজটি মুছে ফেলতে চান?'}
            </p>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteModal(null)}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                বাতিল করুন
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition shadow-lg shadow-rose-600/30"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>হ্যাঁ, ডিলিট করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
