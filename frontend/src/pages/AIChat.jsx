import { useState, useRef, useEffect } from "react";

import {
  Bot,
  Send,
  User,
  Sparkles,
  Plus,
  MessageSquare,
  Trash2,
  Menu,
  X
} from "lucide-react";

import API from "../services/api";
import "./AIChat.css";

const welcomeMessage = {
  role: "assistant",
  text: "Hello! I'm your ThePlanner AI assistant. How can I help you with your studies today?"
};

function AIChat() {
  const [messages, setMessages] = useState([welcomeMessage]);
  const [input, setInput] = useState("");

  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);

  const [loading, setLoading] = useState(false);
  const [creatingConversation, setCreatingConversation] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);

  // Scroll to the latest message.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages]);

  // Load conversation history.
  const fetchConversations = async () => {
    try {
      const response = await API.get("/api/chat/conversations");

      setConversations(
        Array.isArray(response.data?.conversations)
          ? response.data.conversations
          : []
      );

    } catch (err) {
      console.error("Unable to load conversations:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load conversation history."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  // Create a new conversation.
  const createConversation = async () => {
    if (creatingConversation || loading) {
      return null;
    }

    setCreatingConversation(true);
    setError("");

    try {
      const response = await API.post(
        "/api/chat/conversations",
        {}
      );

      const conversationId = response.data?.conversationId;

      if (conversationId === undefined || conversationId === null) {
        throw new Error("Conversation ID was not returned.");
      }

      setActiveConversation(conversationId);
      setMessages([welcomeMessage]);
      setSidebarOpen(false);

      await fetchConversations();

      return conversationId;

    } catch (err) {
      console.error("Unable to create conversation:", err);

      setError(
        err.response?.data?.message ||
        "Unable to create a new conversation. Please try again."
      );

      return null;

    } finally {
      setCreatingConversation(false);
    }
  };

  // Load messages from a selected conversation.
  const loadConversation = async (conversationId) => {
    if (loading || creatingConversation) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await API.get(
        `/api/chat/conversations/${conversationId}/messages`
      );

      const loadedMessages = Array.isArray(response.data?.messages)
        ? response.data.messages.map((message) => ({
            role: message.role === "user" ? "user" : "assistant",
            text: String(message.message || "")
          }))
        : [];

      setMessages(
        loadedMessages.length > 0
          ? loadedMessages
          : [welcomeMessage]
      );

      setActiveConversation(conversationId);
      setSidebarOpen(false);

    } catch (err) {
      console.error("Unable to load conversation:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load this conversation."
      );

    } finally {
      setLoading(false);
    }
  };

  // Delete a conversation.
  const deleteConversation = async (conversationId) => {
    if (loading || creatingConversation) {
      return;
    }

    const confirmed = window.confirm(
      "Delete this conversation permanently?"
    );

    if (!confirmed) {
      return;
    }

    setError("");

    try {
      await API.delete(
        `/api/chat/conversations/${conversationId}`
      );

      if (
        String(activeConversation) === String(conversationId)
      ) {
        setActiveConversation(null);
        setMessages([welcomeMessage]);
      }

      await fetchConversations();

    } catch (err) {
      console.error("Unable to delete conversation:", err);

      setError(
        err.response?.data?.message ||
        "Unable to delete this conversation."
      );
    }
  };

  // Send a message.
  const sendMessage = async (messageText = input) => {
    const text = messageText.trim();

    if (
      !text ||
      loading ||
      creatingConversation
    ) {
      return;
    }

    setError("");

    let conversationId = activeConversation;

    // Create a conversation if one is not selected.
    if (!conversationId) {
      conversationId = await createConversation();

      if (!conversationId) {
        return;
      }
    }

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text
      }
    ]);

    setInput("");
    setLoading(true);

    try {
      const response = await API.post(
        `/api/chat/conversations/${conversationId}/messages`,
        {
          message: text
        }
      );

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: response.data?.reply ||
            "I couldn't generate a response. Please try again."
        }
      ]);

      await fetchConversations();

    } catch (err) {
      console.error("Unable to send message:", err);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: err.response?.data?.message ||
            "Sorry, something went wrong. Please try again."
        }
      ]);

    } finally {
      setLoading(false);
    }
  };

  const suggestions = [
    "Help me create a study schedule",
    "How can I manage my assignments?",
    "Give me effective study tips",
    "Help me prepare for exams"
  ];

  return (
    <div className="ai-chat-layout">

      {/* CONVERSATION SIDEBAR */}

      <aside
        className={`chat-history-sidebar ${
          sidebarOpen ? "history-open" : ""
        }`}
      >

        <div className="history-header">
          <h3>Chat History</h3>

          <button
            className="history-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close chat history"
          >
            <X size={19} />
          </button>
        </div>

        <button
          className="history-new-chat"
          onClick={createConversation}
          disabled={loading || creatingConversation}
        >
          <Plus size={17} />
          {creatingConversation
            ? "Creating..."
            : "New Conversation"}
        </button>

        <div className="conversation-list">

          {historyLoading ? (
            <p className="history-empty">
              Loading history...
            </p>
          ) : conversations.length === 0 ? (
            <p className="history-empty">
              No previous conversations.
            </p>
          ) : (
            conversations.map((conversation) => (
              <div
                key={conversation.id}
                className={`conversation-item ${
                  String(activeConversation) === String(conversation.id)
                    ? "active-conversation"
                    : ""
                }`}
              >

                <button
                  className="conversation-select"
                  onClick={() => loadConversation(conversation.id)}
                  disabled={loading || creatingConversation}
                >
                  <MessageSquare size={16} />

                  <span>{conversation.title}</span>
                </button>

                <button
                  className="conversation-delete"
                  onClick={() => deleteConversation(conversation.id)}
                  title="Delete conversation"
                  aria-label={`Delete ${conversation.title || "conversation"}`}
                  disabled={loading || creatingConversation}
                >
                  <Trash2 size={15} />
                </button>

              </div>
            ))
          )}

        </div>

      </aside>

      {/* MAIN CHAT */}

      <div className="ai-chat-page">

        <div className="ai-chat-header">

          <button
            className="history-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="Chat history"
            aria-label="Toggle chat history"
          >
            <Menu size={21} />
          </button>

          <div className="ai-avatar">
            <Bot size={25} />
          </div>

          <div>
            <h2>ThePlanner AI</h2>
            <p>
              <span className="online-dot"></span>
              Your personal study assistant
            </p>
          </div>

          <Sparkles className="ai-sparkle" size={25} />

        </div>

        <div className="ai-chat-body">

          {error && (
            <p className="chat-error" role="alert">
              {error}
            </p>
          )}

          {messages.length <= 1 && (
            <div className="ai-welcome">

              <div className="welcome-icon">
                <Sparkles size={30} />
              </div>

              <h2>How can I help you today?</h2>

              <p>
                Ask me anything about studying, time management
                or academic planning.
              </p>

              <div className="suggestion-grid">

                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => sendMessage(suggestion)}
                    disabled={loading || creatingConversation}
                  >
                    <MessageSquare size={17} />
                    {suggestion}
                  </button>
                ))}

              </div>

            </div>
          )}

          <div className="chat-messages" aria-live="polite">

            {messages.map((message, index) => (

              <div
                key={index}
                className={`chat-message ${message.role}`}
              >

                <div className="message-avatar">
                  {message.role === "assistant" ? (
                    <Bot size={19} />
                  ) : (
                    <User size={19} />
                  )}
                </div>

                <div className="message-content">
                  {message.text}
                </div>

              </div>

            ))}

            {loading && (
              <div className="typing-indicator">
                <Bot size={19} />
                <span>Thinking...</span>
              </div>
            )}

            <div ref={messagesEndRef} />

          </div>

        </div>

        <div className="ai-chat-input-area">

          <div className="ai-input-box">

            <button
              className="new-chat-button"
              title="New conversation"
              aria-label="Start a new conversation"
              onClick={createConversation}
              disabled={loading || creatingConversation}
            >
              <Plus size={20} />
            </button>

            <input
              type="text"
              placeholder="Ask ThePlanner AI anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  sendMessage();
                }
              }}
              aria-label="Enter your message"
              disabled={loading || creatingConversation}
            />

            <button
              className="send-button"
              onClick={() => sendMessage()}
              disabled={
                !input.trim() ||
                loading ||
                creatingConversation
              }
              aria-label="Send message"
            >
              <Send size={19} />
            </button>

          </div>

          <p className="ai-disclaimer">
            ThePlanner AI uses predefined study guidance.
            Verify important information.
          </p>

        </div>

      </div>

    </div>
  );
}

export default AIChat;