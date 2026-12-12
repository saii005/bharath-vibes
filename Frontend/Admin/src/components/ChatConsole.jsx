import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Send, MessageSquare, Search, CheckCheck, Lightbulb, Wifi, WifiOff } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { connectSocket } from '../api/socketClient';
import { useAuth } from '../context/AuthContext';
import AvatarBadge from './AvatarBadge';

/**
 * ChatConsole - Unified real-time Socket.IO + MongoDB chat panel in Tiranga UI.
 * Shared across Kid, Parent, and Teacher portals.
 */
export default function ChatConsole({
  title = 'Messages',
  subtitle = 'Real-time conversations',
  quickPrompts = [],
  emptyHint = 'No contacts available yet.'
}) {
  const { user } = useAuth();
  const myId = user?._id || user?.id;

  const [contacts, setContacts] = useState([]);
  const [activeContactId, setActiveContactId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [socketConnected, setSocketConnected] = useState(() => Boolean(connectSocket()?.connected));
  const [typingFrom, setTypingFrom] = useState({}); // userId -> boolean

  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const activeContactRef = useRef(null);

  useEffect(() => {
    activeContactRef.current = activeContactId;
  }, [activeContactId]);

  const loadContacts = useCallback(async () => {
    try {
      const { data } = await axiosClient.get('/messages/contacts');
      if (Array.isArray(data)) {
        setContacts(data);
        setActiveContactId((prev) => prev || (data[0]?._id ?? null));
      }
    } catch {
      // Keep existing state on error
    } finally {
      setLoadingContacts(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    axiosClient
      .get('/messages/contacts')
      .then(({ data }) => {
        if (active && Array.isArray(data)) {
          setContacts(data);
          setActiveContactId((prev) => prev || (data[0]?._id ?? null));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingContacts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeContactId) return;
    let active = true;
    axiosClient
      .get(`/messages/${activeContactId}`)
      .then(({ data }) => {
        if (active) {
          setMessages(Array.isArray(data?.messages) ? data.messages : []);
          setContacts((prev) =>
            prev.map((c) => (c._id === activeContactId ? { ...c, unread: 0 } : c))
          );
        }
      })
      .catch(() => {
        if (active) setMessages([]);
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });
    return () => {
      active = false;
    };
  }, [activeContactId]);

  // Real-time Socket.IO subscription
  useEffect(() => {
    const socket = connectSocket();
    if (!socket) return;

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    const handleNewMessage = (msg) => {
      const senderId = msg.sender?._id || msg.sender;
      const recipientId = msg.recipient?._id || msg.recipient;
      const partnerId = String(senderId) === String(myId) ? String(recipientId) : String(senderId);

      // Update active conversation stream if open
      if (String(activeContactRef.current) === partnerId) {
        setMessages((prev) => {
          if (prev.some((m) => String(m._id) === String(msg._id))) return prev;
          return [...prev, msg];
        });
      }

      // Refresh contact preview and unread count
      setContacts((prev) => {
        const idx = prev.findIndex((c) => String(c._id) === partnerId);
        if (idx === -1) {
          loadContacts();
          return prev;
        }
        const updated = [...prev];
        const target = updated[idx];
        const isIncomingUnread =
          String(senderId) !== String(myId) && String(activeContactRef.current) !== partnerId;
        updated[idx] = {
          ...target,
          lastMessage: msg.text,
          lastMessageAt: msg.createdAt,
          unread: isIncomingUnread ? (target.unread || 0) + 1 : 0
        };
        // Move active conversation to top
        const [item] = updated.splice(idx, 1);
        return [item, ...updated];
      });
    };

    const handlePresence = ({ userId, online }) => {
      setContacts((prev) =>
        prev.map((c) => (String(c._id) === String(userId) ? { ...c, online } : c))
      );
    };

    const handleTypingStart = ({ senderId }) => {
      setTypingFrom((prev) => ({ ...prev, [senderId]: true }));
    };

    const handleTypingStop = ({ senderId }) => {
      setTypingFrom((prev) => ({ ...prev, [senderId]: false }));
    };

    const handleMessagesRead = ({ readerId, readAt }) => {
      if (String(activeContactRef.current) === String(readerId)) {
        setMessages((prev) =>
          prev.map((m) =>
            String(m.sender?._id || m.sender) === String(myId) && !m.readAt
              ? { ...m, readAt }
              : m
          )
        );
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('message:new', handleNewMessage);
    socket.on('presence:update', handlePresence);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);
    socket.on('messages:read', handleMessagesRead);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('message:new', handleNewMessage);
      socket.off('presence:update', handlePresence);
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
      socket.off('messages:read', handleMessagesRead);
    };
  }, [myId, loadContacts]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingFrom]);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputText(val);

    const socket = connectSocket();
    if (!socket || !activeContactId) return;

    socket.emit('typing:start', { recipientId: activeContactId });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('typing:stop', { recipientId: activeContactId });
    }, 1400);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !activeContactId || sending) return;

    const textToSend = inputText.trim();
    setInputText('');
    setSending(true);

    const socket = connectSocket();
    if (socket) {
      socket.emit('typing:stop', { recipientId: activeContactId });
    }

    try {
      const { data } = await axiosClient.post('/messages', {
        recipientId: activeContactId,
        text: textToSend
      });
      setMessages((prev) => {
        if (prev.some((m) => String(m._id) === String(data._id))) return prev;
        return [...prev, data];
      });
    } catch {
      setInputText(textToSend);
    } finally {
      setSending(false);
    }
  };

  const filteredContacts = contacts.filter(
    (c) =>
      !searchQuery ||
      c.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.role?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedContact = contacts.find((c) => String(c._id) === String(activeContactId)) || null;
  const isContactTyping = selectedContact && typingFrom[selectedContact._id];

  const roleLabel = (r) => {
    if (r === 'teacher') return 'Educator';
    if (r === 'parent') return 'Parent';
    if (r === 'kid') return 'Student';
    return r || 'Member';
  };

  return (
    <div className="space-y-4">
      {/* Header strip */}
      <div className="tiranga-card rounded-3xl p-5 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#1B2440] text-white flex items-center justify-center shrink-0">
            <MessageSquare size={20} />
          </div>
          <div>
            <h1 className="text-lg font-black text-[#1B2440] leading-tight">{title}</h1>
            <p className="text-xs text-slate-500 font-medium">{subtitle}</p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border ${
            socketConnected
              ? 'bg-[#2F6F48]/12 text-[#2F6F48] border-[#2F6F48]/30'
              : 'bg-[#D96B38]/15 text-[#b85600] border-[#D96B38]/40'
          }`}
        >
          {socketConnected ? <Wifi size={13} /> : <WifiOff size={13} />}
          {socketConnected ? 'Live Socket Connected' : 'Connecting…'}
        </span>
      </div>

      {/* Main Split Chat Panel */}
      <div className="tiranga-card rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-3 h-[580px]">
        {/* Left Contact Sidebar */}
        <div className="border-b md:border-b-0 md:border-r border-[#1B2440]/10 flex flex-col bg-white">
          <div className="p-4 border-b border-[#1B2440]/10">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search contacts..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-[#1B2440]/15 rounded-xl text-xs text-[#1B2440] focus:outline-none focus:border-[#D96B38] focus:bg-white transition"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-thin">
            {loadingContacts ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading contacts…</div>
            ) : filteredContacts.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">{emptyHint}</div>
            ) : (
              filteredContacts.map((contact) => {
                const isSelected = String(activeContactId) === String(contact._id);
                return (
                  <div
                    key={contact._id}
                    onClick={() => {
                      if (String(activeContactId) !== String(contact._id)) {
                        setLoadingMessages(true);
                        setActiveContactId(contact._id);
                      }
                    }}
                    className={`p-4 flex items-center gap-3 cursor-pointer transition-all border-l-4 ${
                      isSelected
                        ? 'bg-[#D96B38]/10 border-l-[#D96B38]'
                        : 'border-l-transparent hover:bg-slate-50'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <AvatarBadge
                        src={contact.avatarUrl}
                        name={contact.name}
                        className="w-11 h-11 rounded-2xl border border-[#1B2440]/15"
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                          contact.online ? 'bg-[#2F6F48]' : 'bg-slate-300'
                        }`}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-sm truncate text-[#1B2440]">{contact.name}</p>
                        {contact.unread > 0 && (
                          <span className="w-5 h-5 rounded-full bg-[#D96B38] text-white text-[10px] font-black flex items-center justify-center shrink-0">
                            {contact.unread}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#2F6F48]">
                        {roleLabel(contact.role)}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {typingFrom[contact._id]
                          ? 'Typing…'
                          : contact.lastMessage || 'Start a conversation'}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Conversation Area */}
        <div className="md:col-span-2 flex flex-col h-full bg-[#FFFCF8]">
          {selectedContact ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-[#1B2440]/10 flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <AvatarBadge
                      src={selectedContact.avatarUrl}
                      name={selectedContact.name}
                      className="w-10 h-10 rounded-2xl border border-[#1B2440]/15"
                    />
                    {selectedContact.online && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-[#2F6F48] border-2 border-white rounded-full" />
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-[#1B2440] text-sm">{selectedContact.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {isContactTyping ? (
                        <span className="text-[#2F6F48] font-bold">Typing…</span>
                      ) : (
                        roleLabel(selectedContact.role)
                      )}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full border ${
                    selectedContact.online
                      ? 'text-[#2F6F48] bg-[#2F6F48]/10 border-[#2F6F48]/30'
                      : 'text-slate-400 bg-slate-50 border-slate-200'
                  }`}
                >
                  {selectedContact.online ? '● Online' : '○ Offline'}
                </span>
              </div>

              {/* Messages Stream */}
              <div className="flex-1 p-5 overflow-y-auto space-y-4 scrollbar-thin">
                {loadingMessages ? (
                  <div className="py-16 text-center text-xs text-slate-400">Loading messages…</div>
                ) : messages.length === 0 ? (
                  <div className="py-16 text-center space-y-2">
                    <p className="text-sm font-bold text-[#1B2440]">No messages yet</p>
                    <p className="text-xs text-slate-400">
                      Say hello to {selectedContact.name} below to start a live chat!
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = String(msg.sender?._id || msg.sender) === String(myId);
                    return (
                      <div
                        key={msg._id}
                        className={`flex flex-col max-w-[78%] ${isMe ? 'ml-auto items-end' : 'items-start'}`}
                      >
                        <div
                          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-xs ${
                            isMe
                              ? 'bg-[#1B2440] text-white rounded-br-xs'
                              : 'bg-white text-[#1B2440] rounded-bl-xs border border-[#1B2440]/12'
                          }`}
                        >
                          {msg.text}
                        </div>
                        <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1 px-1">
                          <span>
                            {msg.createdAt
                              ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                              : ''}
                          </span>
                          {isMe && (
                            <CheckCheck
                              size={12}
                              className={msg.readAt ? 'text-[#2F6F48]' : 'text-slate-300'}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })
                )}

                {isContactTyping && (
                  <div className="flex items-center gap-1.5 text-xs text-[#2F6F48] font-bold bg-white border border-[#2F6F48]/25 px-3.5 py-2 rounded-2xl w-fit shadow-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D96B38] animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1B2440] animate-bounce" style={{ animationDelay: '0.15s' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2F6F48] animate-bounce" style={{ animationDelay: '0.3s' }} />
                    <span className="ml-1">{selectedContact.name} is typing</span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Optional Quick Prompts */}
              {quickPrompts.length > 0 && (
                <div className="px-4 py-2 overflow-x-auto flex gap-2 items-center bg-[#D96B38]/8 border-t border-[#1B2440]/10">
                  <span className="text-[11px] font-bold text-[#b85600] flex items-center gap-1 shrink-0">
                    <Lightbulb size={12} /> Quick asks:
                  </span>
                  {quickPrompts.map((q, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setInputText(q)}
                      className="text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap shrink-0 bg-white text-[#1B2440] border border-[#1B2440]/20 hover:border-[#D96B38] transition cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {/* Message Input */}
              <form onSubmit={handleSend} className="p-4 border-t border-[#1B2440]/10 flex items-center gap-3 bg-white">
                <input
                  type="text"
                  value={inputText}
                  onChange={handleInputChange}
                  placeholder={`Message ${selectedContact.name}…`}
                  className="flex-1 px-4 py-3 bg-slate-50 border border-[#1B2440]/15 rounded-2xl text-sm text-[#1B2440] placeholder-slate-400 focus:outline-none focus:border-[#D96B38] focus:bg-white transition"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || sending}
                  className="p-3 bg-[#2F6F48] hover:bg-[#245A39] text-white rounded-2xl transition disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Send size={17} />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-center">
              <div className="space-y-2">
                <MessageSquare size={32} className="mx-auto text-[#D96B38]" />
                <p className="text-sm font-bold text-[#1B2440]">Select a contact to start chatting</p>
                <p className="text-xs text-slate-400">{emptyHint}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
