// src/components/ChatDropdown/ChatDropdown.js
import React, { useState, useEffect, useRef } from "react";
import ReactDOM from "react-dom";
import ApiService from "../../ApiServices/ApiServices";
import Loader from "react-js-loader";
import "./ChatDropdown.css";
import authService, { API_URL } from "../../ApiServices/ApiServices";

const ChatDropdown = ({ onClose, unreadChatMessages }) => {
  const [isOpen, setIsOpen] = useState(true);
  const [isClosing, setIsClosing] = useState(false);
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [visibleCount, setVisibleCount] = useState(10);
  const initialPropsLoaded = useRef(false);

  // 🔹 Handle initial props load and subsequent updates
  useEffect(() => {
    if (unreadChatMessages && unreadChatMessages.length >= 0 && !initialPropsLoaded.current) {
      console.log("📨 Initial unread messages received from props:", unreadChatMessages);
      processChatMessages(unreadChatMessages);
      initialPropsLoaded.current = true;
    }
  }, [unreadChatMessages]);

  // 🔹 Handle subsequent prop updates (if props change while component is open)
  useEffect(() => {
    if (initialPropsLoaded.current && unreadChatMessages) {
      console.log("📨 Updated unread messages received from props:", unreadChatMessages);
      processChatMessages(unreadChatMessages);
    }
  }, [unreadChatMessages]);

  // 🔹 Helper function to process chat messages
  const processChatMessages = (messages) => {
    // Filter out any threads without messages array
    const validChats = messages.filter(thread => 
      thread && Array.isArray(thread.messages) && thread.messages.length > 0
    );
    
    if (validChats.length === 0) {
      setChats([]);
      setLoading(false);
      return;
    }

    const sorted = validChats.sort(
      (a, b) =>
        new Date(b.messages?.[0]?.timestamp || 0) -
        new Date(a.messages?.[0]?.timestamp || 0)
    );
    
    setChats(sorted);
    setLoading(false);
  };

  const closeChat = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      if (onClose) onClose();
    }, 300);
  };

  const handleShowMore = () => setVisibleCount((prev) => prev + 10);

  const markThreadAsRead = async (thread) => {
    try {
      await ApiService.markThreadAsRead(thread.thread_id, thread.thread_type);
      setChats((prev) =>
        prev.map((t) =>
          t.thread_id === thread.thread_id ? { ...t, unread_count: 0 } : t
        )
      );
      
      // Trigger event to refresh header counts
      window.dispatchEvent(new CustomEvent("chatMessagesRead"));
    } catch (err) {
      console.error("Failed to mark as read:", err);
    }
  };

  const filteredChats = chats.filter((t) => (t.unread_count ?? t.messages?.length ?? 0) > 0);
  const visibleChats = filteredChats.slice(0, visibleCount);

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <>
      <div className="chat-backdrop" onClick={closeChat}></div>

      <div
        className={`chat-container ${isClosing ? "closing" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="chat-header">
          <h3>Chats</h3>
          <button className="close-btn" onClick={closeChat}>
            &times;
          </button>
        </div>

        {loading ? (
          <div className="chat-loading">
            <Loader type="box-up" bgColor="#000b58" color="#000b58" size={50} />
            <p className="loading-text">Loading chats...</p>
          </div>
        ) : error ? (
          <p className="error-message">{error}</p>
        ) : visibleChats.length > 0 ? (
          <>
            <div className="chat-list-container">
              <ul className="chat-list">
                {visibleChats.map((thread, idx) => (
                  <li
                    key={`${thread.thread_id}-${idx}`}
                    className={`chat-card ${
                      thread.unread_count > 0 ? "unread" : "read"
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      markThreadAsRead(thread);
                    }}
                  >
                    <div className="chat-content">
                      <div className="chat-meta">
                        <span className="chat-title">
                          {thread.declaration_number ||
                            thread.reconciliation_title ||
                            "Untitled"}
                          {thread.organization &&
                          localStorage.getItem("role")?.toLowerCase() ===
                            "auditor"
                            ? ` - ${thread.organization}`
                            : ""}
                        </span>

                        <span className="chat-time">
                          {thread.unread_count > 0
                            ? `${thread.unread_count} unread`
                            : "All read"}
                        </span>
                      </div>

                      <div className="chat-messages">
                        {Array.isArray(thread.messages) && thread.messages.map((msg) => (
                          <p key={msg.message_id} className="chat-message">
                            <strong>
                              {msg.sender_name} ({msg.sender_role})
                            </strong>
                            : {msg.message}
                            <br />
                            <span className="chat-timestamp">
                              {new Date(msg.timestamp).toLocaleString()}
                            </span>
                          </p>
                        ))}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {filteredChats.length > visibleCount && (
              <button
                className="show-more-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleShowMore();
                }}
              >
                {filteredChats.length - visibleCount > 10
                  ? "Show 10 More"
                  : "Show All"}
              </button>
            )}
          </>
        ) : (
          <div className="empty-state">
            <p>No unread chats</p>
          </div>
        )}
      </div>
    </>,
    document.body
  );
};

export default ChatDropdown;