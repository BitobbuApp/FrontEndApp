import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useChatData } from './hooks/useChatData';
import { useIsMobile } from '@/hooks/use-mobile';
import ConversationList from './components/ConversationList';
import ChatArea from './components/ChatArea';

export default function ChatPage() {
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const isMobile = useIsMobile();
    const [showMobileChat, setShowMobileChat] = useState(false);

    const {
        user,
        conversaciones,
        mensajes,
        loadingConversations,
        loadingMessages,
        sendMutation,
        getOtherParticipant,
        getUnreadCount,
    } = useChatData(selectedConversation?.id);

    // Sync mobile view state when selection changes
    const handleSelectConversation = (conv) => {
        setSelectedConversation(conv);
        if (isMobile) setShowMobileChat(true);
    };

    useEffect(() => {
        if (!selectedConversation) setShowMobileChat(false);
    }, [selectedConversation]);

    // Deep link /Chat/:id (e.g. right after a negotiation is opened): preselect that conversation
    const { id: conversationIdParam } = useParams();
    useEffect(() => {
        if (!conversationIdParam || selectedConversation?.id === conversationIdParam) return;
        const target = conversaciones.find(c => c.id === conversationIdParam);
        if (target) handleSelectConversation(target);
    }, [conversationIdParam, conversaciones]);

    // Derived state: find the latest version of the selected conversation in the current list
    const currentConversation = conversaciones.find(c => c.id === selectedConversation?.id) || selectedConversation;

    // Stable reference: ReviewModal restarts its exit timer whenever this changes
    const leaveConversation = useCallback(() => setSelectedConversation(null), []);

    // Both parties reviewed (status 'completed'): the chat is over, so leave it once the thank-you screen has shown
    const isCompleted = currentConversation?.status === 'completed';
    useEffect(() => {
        if (!isCompleted) return;
        const timer = setTimeout(() => setSelectedConversation(null), 3000);
        return () => clearTimeout(timer);
    }, [isCompleted]);

    return (
        <div className="h-[calc(100dvh-10rem)] lg:h-[calc(100dvh-8rem)] flex flex-col md:flex-row gap-0 md:gap-4 overflow-hidden min-h-0">
            {(!isMobile || !showMobileChat) && (
                <ConversationList
                    conversaciones={conversaciones}
                    loadingConversations={loadingConversations}
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    selectedConversation={selectedConversation}
                    setSelectedConversation={handleSelectConversation}
                    getOtherParticipant={getOtherParticipant}
                    getUnreadCount={getUnreadCount}
                    className="w-full flex-1 md:flex-none md:w-64 lg:w-80 flex-shrink-0"
                />
            )}
            
            {(!isMobile || showMobileChat) && (
                <ChatArea
                    selectedConversation={currentConversation}
                    user={user}
                    mensajes={mensajes}
                    loadingMessages={loadingMessages}
                    getOtherParticipant={getOtherParticipant}
                    sendMutation={sendMutation}
                    isMobile={isMobile}
                    onBack={() => setShowMobileChat(false)}
                    onLeave={leaveConversation}
                    className={`flex-1 min-w-0 ${
                        isMobile && showMobileChat ? 'fixed inset-0 z-[100] h-full w-full bg-background rounded-none border-none' : ''
                    }`}
                />
            )}
        </div>
    );
}
