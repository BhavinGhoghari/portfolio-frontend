"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageOutlined,
  CloseOutlined,
  SendOutlined,
  RobotOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Input, Button, Spin } from "antd";

interface Message {
  role: "user" | "bot";
  content: string;
}

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "bot",
      content:
        "Hi! I'm Bhavin's AI Assistant. Ask me about Bhavin's skills, projects, experience, or how to get in touch.",
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!inputValue.trim()) return;

    const newMessages: Message[] = [
      ...messages,
      { role: "user", content: inputValue },
    ];
    setMessages(newMessages);
    setInputValue("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.details || errorData.error || "Failed to fetch");
      }

      const data = await response.json();
      setMessages([
        ...newMessages,
        {
          role: "bot",
          content:
            data.reply ||
            "Sorry, I couldn't generate a response. Please try again.",
        },
      ]);
    } catch (error: any) {
      setMessages([
        ...newMessages,
        {
          role: "bot",
          content: `Oops! Error: ${error.message}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div
        style={{
          position: "fixed",
          bottom: "32px",
          right: "32px",
          zIndex: 9999,
        }}
      >
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="glass glow-card"
              style={{
                position: "absolute",
                bottom: "70px",
                right: "0",
                width: "350px",
                height: "500px",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                borderRadius: "20px",
              }}
            >
              {/* Header */}
              <div
                style={{
                  padding: "16px 20px",
                  borderBottom: "1px solid var(--border)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  background: "var(--surface)",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "10px" }}
                >
                  <div
                    style={{
                      background: "var(--accent)",
                      color: "#000",
                      padding: "6px",
                      borderRadius: "50%",
                      display: "flex",
                    }}
                  >
                    <RobotOutlined style={{ fontSize: "18px" }} />
                  </div>
                  <div>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: "16px",
                        fontWeight: 600,
                        color: "var(--text)",
                      }}
                    >
                      AI Assistant
                    </h3>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "12px",
                        color: "var(--muted)",
                      }}
                    >
                      Ask about Bhavin
                    </p>
                  </div>
                </div>
                <Button
                  type="text"
                  icon={<CloseOutlined style={{ color: "var(--muted)" }} />}
                  onClick={() => setIsOpen(false)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                />
              </div>

              {/* Messages Area */}
              <div
                ref={scrollRef}
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                {messages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      display: "flex",
                      flexDirection:
                        msg.role === "user" ? "row-reverse" : "row",
                      gap: "10px",
                      alignItems: "flex-end",
                    }}
                  >
                    <div
                      style={{
                        background:
                          msg.role === "user" ? "var(--bg)" : "var(--surface)",
                        color:
                          msg.role === "user" ? "var(--text)" : "var(--text)",
                        border: "1px solid var(--border)",
                        padding: "4px",
                        borderRadius: "50%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "28px",
                        height: "28px",
                        flexShrink: 0,
                      }}
                    >
                      {msg.role === "user" ? (
                        <UserOutlined style={{ fontSize: "14px" }} />
                      ) : (
                        <RobotOutlined
                          style={{ fontSize: "14px", color: "var(--accent)" }}
                        />
                      )}
                    </div>
                    <div
                      style={{
                        background:
                          msg.role === "user"
                            ? "var(--accent)"
                            : "rgba(56, 189, 248, 0.05)",
                        color: msg.role === "user" ? "#000" : "var(--text)",
                        border:
                          msg.role === "user"
                            ? "none"
                            : "1px solid var(--border)",
                        padding: "10px 14px",
                        borderRadius:
                          msg.role === "user"
                            ? "18px 18px 0px 18px"
                            : "18px 18px 18px 0px",
                        maxWidth: "80%",
                        fontSize: "14px",
                        lineHeight: 1.5,
                      }}
                    >
                      {msg.content}
                    </div>
                  </motion.div>
                ))}
                {isLoading && (
                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                    }}
                  >
                    <div
                      style={{
                        padding: "4px",
                        borderRadius: "50%",
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      <RobotOutlined
                        style={{ fontSize: "14px", color: "var(--accent)" }}
                      />
                    </div>
                    <div
                      style={{
                        padding: "10px",
                        background: "rgba(56, 189, 248, 0.05)",
                        borderRadius: "18px 18px 18px 0px",
                        border: "1px solid var(--border)",
                      }}
                    >
                      <Spin size="small" />
                    </div>
                  </div>
                )}
              </div>

              {/* Input Area */}
              <div
                style={{
                  padding: "16px",
                  borderTop: "1px solid var(--border)",
                  background: "var(--surface)",
                }}
              >
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onPressEnter={handleSend}
                  placeholder="Ask about Bhavin's skills, projects..."
                  variant="borderless"
                  suffix={
                    <Button
                      type="primary"
                      shape="circle"
                      icon={<SendOutlined />}
                      onClick={handleSend}
                      disabled={!inputValue.trim() || isLoading}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    />
                  }
                  style={{
                    background: "var(--bg)",
                    color: "var(--text)",
                    borderRadius: "24px",
                    padding: "8px 16px",
                    border: "1px solid var(--border)",
                  }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(!isOpen)}
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "50%",
            background: "var(--accent)",
            border: "none",
            boxShadow: "0 4px 20px rgba(56, 189, 248, 0.4)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#000",
            fontSize: "24px",
          }}
        >
          {isOpen ? <CloseOutlined /> : <MessageOutlined />}
        </motion.button>
      </div>
    </>
  );
}
