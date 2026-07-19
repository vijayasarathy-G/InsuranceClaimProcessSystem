import React, { useState } from "react";
import "./Chatbot.css";
import API from "../../services/api";

function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hello! I am your Insurance AI Assistant. How can I help you today?"
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [apiKey, setApiKey] = useState("");

  const saveApiKey = async () => {
    if (!apiKey.trim()) return;
    setLoading(true);
    try {
      await API.post("/Chat/apikey", { ApiKey: apiKey.trim() });
      alert("Gemini API Key saved successfully! Live Gemini AI is now active.");
      setShowKeyInput(false);
      setApiKey("");
    } catch (err) {
      console.error("Failed to save API key:", err);
      alert("Failed to save API Key. Please verify backend server state.");
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (input.trim() === "") return;

    const userMessageText = input.trim();
    const userMessage = {
      sender: "user",
      text: userMessageText
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    // Optimistically add typing indicator
    setMessages((prev) => [...prev, { sender: "bot", text: "..." }]);

    try {
      const user = JSON.parse(localStorage.getItem("user")) || {};
      const response = await API.post("/Chat", { 
        Message: userMessageText,
        UserId: user.userId || 0,
        Email: user.email || "",
        Role: user.role || "",
        FullName: user.fullName || ""
      });
      
      setMessages((prev) => {
        const list = [...prev];
        // Replace the last message ("...") with the actual reply
        list[list.length - 1] = {
          sender: "bot",
          text: response.data.response
        };
        return list;
      });
    } catch (error) {
      console.error("Chatbot request failed:", error);
      setMessages((prev) => {
        const list = [...prev];
        list[list.length - 1] = {
          sender: "bot",
          text: "I'm having trouble reaching the AI server. Please make sure the backend is active."
        };
        return list;
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      sendMessage();
    }
  };

  return (
    <>
      <button className="chat-button" onClick={() => setOpen(!open)}>
        💬
      </button>

      {open && (
        <div className="chat-box">
          <div className="chat-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>Insurance AI Assistant</span>
            <button
              onClick={() => setShowKeyInput(!showKeyInput)}
              style={{
                background: "rgba(255, 255, 255, 0.2)",
                border: "none",
                color: "white",
                fontSize: "11px",
                fontWeight: "700",
                padding: "3px 8px",
                borderRadius: "10px",
                cursor: "pointer",
                transition: "background 0.2s"
              }}
            >
              🔑 {showKeyInput ? "Close" : "API Key"}
            </button>
          </div>

          {showKeyInput && (
            <div style={{ background: "#f1f5f9", padding: "10px", borderBottom: "1px solid #cbd5e1", display: "flex", flexDirection: "column", gap: "6px" }}>
              <span style={{ fontSize: "10.5px", fontWeight: "700", color: "#475569" }}>
                Configure Gemini API Key:
              </span>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  type="password"
                  placeholder="Paste Key (AIzaSy...)"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  style={{ flex: 1, padding: "5px 8px", fontSize: "11.5px", border: "1px solid #cbd5e1", borderRadius: "6px", background: "white", width: "auto", height: "auto" }}
                />
                <button
                  onClick={saveApiKey}
                  style={{ background: "#2563eb", color: "white", padding: "5px 10px", border: "none", borderRadius: "6px", fontSize: "11px", fontWeight: "700", cursor: "pointer" }}
                >
                  Save
                </button>
              </div>
            </div>
          )}

          <div className="chat-body">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={msg.sender === "bot" ? "bot-message" : "user-message"}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <div className="chat-input">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me anything..."
              disabled={loading}
            />
            <button onClick={sendMessage} disabled={loading || !input.trim()}>
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default Chatbot;