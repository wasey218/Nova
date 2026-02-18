import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { X, Send, Copy, History, Plus, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "../styles/ChatInterface.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LANGUAGES = [
  { value: "python", label: "Python" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "java", label: "Java" },
  { value: "cpp", label: "C++" },
  { value: "c", label: "C" },
  { value: "csharp", label: "C#" },
  { value: "ruby", label: "Ruby" },
  { value: "go", label: "Go" },
  { value: "php", label: "PHP" },
  { value: "swift", label: "Swift" },
  { value: "kotlin", label: "Kotlin" },
];

const ChatInterface = () => {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/history`);
      setHistory(response.data);
    } catch (error) {
      console.error("Error fetching history:", error);
    }
  };

  const handleDebug = async () => {
    console.log("handleDebug called!", { code, language, loading });
    if (!code.trim()) {
      console.log("Code is empty, returning");
      return;
    }

    console.log("Proceeding with debug...");
    const userMessage = {
      type: "user",
      code,
      language,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);
    setCode("");

    try {
      console.log("Making API call to:", `${API}/debug`);
      const response = await axios.post(`${API}/debug`, {
        code,
        language,
      });
      console.log("API response received:", response.data);

      const aiMessage = {
        type: "ai",
        data: response.data,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
      fetchHistory();
    } catch (error) {
      console.error("Error debugging code:", error);
      const errorMessage = {
        type: "error",
        message: "Failed to debug code. Please try again.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setCode("");
  };

  const copyToClipboard = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  const loadHistoryItem = async (id) => {
    try {
      const response = await axios.get(`${API}/history/${id}`);
      const data = response.data;
      
      setMessages([
        {
          type: "user",
          code: data.code,
          language: data.language,
          timestamp: new Date(data.timestamp),
        },
        {
          type: "ai",
          data: data,
          timestamp: new Date(data.timestamp),
        },
      ]);
      setShowHistory(false);
    } catch (error) {
      console.error("Error loading history item:", error);
    }
  };

  return (
    <div className="chat-container" data-testid="chat-interface">
      <div className="chat-background">
        <div className="chat-glass-shape chat-glass-1"></div>
        <div className="chat-glass-shape chat-glass-2"></div>
        <div className="chat-glass-shape chat-glass-3"></div>
        <div className="bg-glow-1"></div>
        <div className="bg-glow-2"></div>
      </div>

      <nav className="chat-nav">
        <div className="nav-brand" data-testid="chat-brand-logo">NOVA</div>
        <div className="nav-buttons">
          <button className="nav-btn-contact" data-testid="chat-contact-btn">Contact us</button>
          <button className="nav-btn-try" data-testid="chat-try-btn" onClick={() => navigate('/')}>Try it now</button>
        </div>
      </nav>

      <div className="chat-main">
        <div className="sidebar" data-testid="sidebar">
          <div className="sidebar-header">
            <h2 className="sidebar-title" data-testid="sidebar-title">Nova</h2>
          </div>
          
          <div className="sidebar-content">
            <button className="new-chat-btn" data-testid="new-chat-btn" onClick={handleNewChat}>
              <Plus size={18} />
              New Chat
            </button>
            
            <button className="history-btn" data-testid="history-btn" onClick={() => setShowHistory(!showHistory)}>
              <History size={18} />
              History
            </button>
          </div>
        </div>

        <div className="chat-content">
          <button className="close-btn" data-testid="close-chat-btn" onClick={() => navigate('/')}>
            <X size={24} />
          </button>

          {showHistory ? (
            <div className="history-panel" data-testid="history-panel">
              <h3 className="history-title">Debugging History</h3>
              <div className="history-list">
                {history.length === 0 ? (
                  <p className="history-empty">No history yet</p>
                ) : (
                  history.map((item) => (
                    <div
                      key={item.id}
                      className="history-item"
                      data-testid={`history-item-${item.id}`}
                      onClick={() => loadHistoryItem(item.id)}
                    >
                      <div className="history-item-lang">{item.language}</div>
                      <div className="history-item-code">{item.code_snippet}</div>
                      <div className="history-item-date">
                        {new Date(item.timestamp).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="messages-area" data-testid="messages-area">
                {messages.length === 0 ? (
                  <div className="welcome-message" data-testid="welcome-message">
                    <h2>How can Nova help you today?</h2>
                    <p>Paste your code below and I'll help you debug it</p>
                  </div>
                ) : (
                  messages.map((message, index) => (
                    <div key={index} className={`message ${message.type}`} data-testid={`message-${index}`}>
                      {message.type === "user" && (
                        <div className="user-message">
                          <div className="message-header">
                            <span className="message-label">Your Code</span>
                            <span className="message-lang">{message.language}</span>
                          </div>
                          <SyntaxHighlighter
                            language={message.language}
                            style={vscDarkPlus}
                            customStyle={{
                              borderRadius: "8px",
                              padding: "1rem",
                              fontSize: "0.9rem",
                            }}
                          >
                            {message.code}
                          </SyntaxHighlighter>
                        </div>
                      )}

                      {message.type === "ai" && (
                        <div className="ai-message">
                          <div className="message-header">
                            <span className="message-label">Nova's Analysis</span>
                          </div>

                          <div className="analysis-section">
                            <h4 className="section-title">Explanation</h4>
                            <p className="section-content" data-testid={`explanation-${index}`}>{message.data.explanation}</p>
                          </div>

                          <div className="analysis-section">
                            <h4 className="section-title">Errors Found</h4>
                            <p className="section-content" data-testid={`errors-${index}`}>{message.data.errors}</p>
                          </div>

                          <div className="analysis-section">
                            <h4 className="section-title">How to Fix</h4>
                            <p className="section-content" data-testid={`how-to-fix-${index}`}>{message.data.how_to_fix}</p>
                          </div>

                          <div className="analysis-section">
                            <div className="section-header">
                              <h4 className="section-title">Fixed Code</h4>
                              <button
                                className="copy-btn"
                                data-testid={`copy-btn-${index}`}
                                onClick={() => copyToClipboard(message.data.fixed_code, index)}
                              >
                                {copiedIndex === index ? (
                                  <>
                                    <Check size={16} />
                                    Copied!
                                  </>
                                ) : (
                                  <>
                                    <Copy size={16} />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>
                            <SyntaxHighlighter
                              language={message.data.language}
                              style={vscDarkPlus}
                              customStyle={{
                                borderRadius: "8px",
                                padding: "1rem",
                                fontSize: "0.9rem",
                              }}
                              data-testid={`fixed-code-${index}`}
                            >
                              {message.data.fixed_code}
                            </SyntaxHighlighter>
                          </div>
                        </div>
                      )}

                      {message.type === "error" && (
                        <div className="error-message" data-testid={`error-message-${index}`}>
                          <p>{message.message}</p>
                        </div>
                      )}
                    </div>
                  ))
                )}
                {loading && (
                  <div className="loading-message" data-testid="loading-message">
                    <div className="loading-spinner"></div>
                    <p>Analyzing your code...</p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="input-area" data-testid="input-area">
                <div className="language-selector" data-testid="language-selector">
                  <label htmlFor="language">Language:</label>
                  <select
                    id="language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    data-testid="language-dropdown"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang.value} value={lang.value}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="input-wrapper">
                  <textarea
                    className="code-input"
                    data-testid="code-input"
                    placeholder="Paste your code here..."
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && e.ctrlKey) {
                        e.preventDefault();
                        handleDebug();
                      }
                    }}
                  />
                  <button
                    className="send-btn"
                    data-testid="send-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleDebug();
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleDebug();
                    }}
                    disabled={!code.trim() || loading}
                    type="button"
                  >
                    <Send size={20} />
                    Send
                  </button>
                </div>
                
                <div className="shortcut-hint">
                  <span>Tip: Press</span>
                  <kbd>Ctrl</kbd>
                  <span>+</span>
                  <kbd>Enter</kbd>
                  <span>to send</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;