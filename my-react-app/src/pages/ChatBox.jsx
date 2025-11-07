import React, { Component, createRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github.css";
import { RiRobot2Line } from "react-icons/ri";

export default class ChatBox extends Component {
  constructor(props) {
    super(props);
    this.state = {
      question: "",
      messages: [], // { role: 'user' | 'ai', content: string }
      loading: false,
    };
    this.chatRef = createRef();
    this.abortController = null;
    this.shouldAutoScroll = true;
  }

  async componentDidMount() {
    // 首次加载历史
    await this.loadHistory(this.props.sessionId);
  }

  async componentDidUpdate(prevProps, prevState) {
    // sessionId 变化 -> 清空并加载该会话历史
    if (prevProps.sessionId !== this.props.sessionId) {
      this.stopStream();
      this.setState({ messages: [] });
      await this.loadHistory(this.props.sessionId);
    }

    // 保持接近底部时自动滚动
    if (prevState.messages !== this.state.messages && this.chatRef.current) {
      const el = this.chatRef.current;
      const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      // 当接近底部（阈值更宽松）或用户标记应自动跟随时，滚动到底部
      if (this.shouldAutoScroll || distanceToBottom <= 64) {
        el.scrollTop = el.scrollHeight;
      }
    }
  }

  componentWillUnmount() {
    this.stopStream();
  }

  // —— 新增：加载历史 —— //
  loadHistory = async (sessionId) => {
    if (!sessionId) return;
    try {
      const res = await fetch(`/history?sessionId=${encodeURIComponent(sessionId)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json(); // List<ChatMessage> (LangChain4j)
      const mapped = (data || []).map((m) => {
        const role = m.type === "USER" ? "user" : "ai";
        // 优先 text；否则把 contents 里有 text 的拼起来
        let content = m.text || "";
        if ((!content || !content.trim()) && Array.isArray(m.contents)) {
          content = m.contents
            .map((c) => (c && typeof c.text === "string" ? c.text : ""))
            .join("");
        }
        return { role, content: content || "" };
      });
      this.setState({ messages: mapped });
    } catch (e) {
      console.error("加载历史失败：", e);
    }
  };

  handleChange = (e) => this.setState({ question: e.target.value });

  handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!this.state.loading) this.startChat();
    }
  };

  handleHistoryScroll = () => {
    const el = this.chatRef.current;
    if (!el) return;
    const threshold = 64; // 更宽松：只要靠近底部就跟随
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    this.shouldAutoScroll = distanceToBottom <= threshold;
  };

  startChat = () => {
    const q = this.state.question.trim();
    console.log(q)
    if (!q) return;

    this.stopStream();

    // 关键：在 setState 之前判断是否为该会话第一次用户发言
    const isFirstUserMessage = (this.state.messages?.length || 0) === 0;

    this.setState(
      (prev) => ({
        messages: [
          ...prev.messages,
          { role: "user", content: q },
          { role: "ai", content: "" },
        ],
        question: "",
        loading: true,
      }),
      async () => {
        // 若是本会话第一次用户发言，调用标题服务生成精炼标题并重命名会话
        if (isFirstUserMessage && this.props.sessionId) {
          try {
            let suggested = '';
            try {
              const res = await fetch('/title/suggest', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: q, maxLen: 16, lang: 'zh' }),
              });
              if (res.ok) {
                const data = await res.json();
                console.log(data)
                suggested = (data && (data.title || data.suggestedTitle || data.name)) || '';
              }
            } catch (_) {
              // ignore suggest error
            }
            if (!suggested || !suggested.trim()) {
              suggested = q.split(/\r?\n/)[0].slice(0, 16);
            }
            if (suggested && suggested.trim()) {
              await fetch('/session/rename', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
                body: new URLSearchParams({ sessionId: this.props.sessionId, name: suggested.trim() }),
              });
              if (typeof this.props.onSessionUpdated === 'function') {
                this.props.onSessionUpdated();
              }
            }
          } catch (e) {
            console.error('title suggest/rename failed', e);
          }
        }
        this.openReadableStream(q);
      }
    );
  };

  stopStream = () => {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.state.loading) this.setState({ loading: false });
  };

  fixUnclosedCodeFence = (text) => {
    const n = (text.match(/```/g) || []).length;
    return n % 2 === 1 ? text + "\n```" : text;
  };

  sanitizeChunk = (chunk) => chunk.replace(/\r/g, "");

  // —— 改动：带上 sessionId —— //
  openReadableStream = async (question) => {
    const { sessionId } = this.props;
    const url = `/flux-stream/chatWithMemoryPersistence?sessionId=${encodeURIComponent(
      sessionId
    )}&question=${encodeURIComponent(question)}`;
    this.abortController = new AbortController();

    try {
      const res = await fetch(url, {
        method: "GET",
        signal: this.abortController.signal,
        headers: { Accept: "text/plain" },
      });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;

      while (!done) {
        const { value, done: d } = await reader.read();
        done = d;
        if (value) {
          const chunk = this.sanitizeChunk(decoder.decode(value, { stream: true }));
          this.setState((prev) => {
            const msgs = [...prev.messages];
            const last = msgs[msgs.length - 1];
            if (last && last.role === "ai") {
              last.content += chunk;
              msgs[msgs.length - 1] = { ...last };
            }
            return { messages: msgs };
          });
        }
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        console.error(err);
        this.appendAi("\n\n> ❌ 连接异常，请重试。");
      }
    } finally {
      this.setState({ loading: false });
      this.abortController = null;
      if (typeof this.props.onSessionUpdated === 'function') {
        this.props.onSessionUpdated();
      }
    }
  };

  appendAi = (text) => {
    this.setState((prev) => {
      const msgs = [...prev.messages];
      const last = msgs[msgs.length - 1];
      if (last && last.role === "ai") {
        last.content += text;
        msgs[msgs.length - 1] = { ...last };
      } else {
        msgs.push({ role: "ai", content: text });
      }
      return { messages: msgs };
    });
  };

  render() {
    const { question, messages, loading } = this.state;
    const username = (sessionStorage.getItem("username") || "我").trim();
    const userInitial = (username[0] || "我").toUpperCase();

    return (
      <div style={styles.page}>
        <div style={styles.box}>
          <div ref={this.chatRef} style={styles.history} onScroll={this.handleHistoryScroll}>
            <div style={styles.historyInner}>
              {messages.length === 0 && (
                <div style={styles.placeholder}>
                  👋 你好！这是一个流式 AI 聊天框。输入问题，按 Enter 发送（Shift+Enter 换行）。
                  <div style={{ marginTop: 6, opacity: 0.7 }}>
                    例如：<code>(15*3)+7 等于几？</code>
                  </div>
                </div>
              )}
              {messages.map((m, i) => {
                const isUser = m.role === "user";
                const content = this.fixUnclosedCodeFence(m.content);
                return (
                  <div
                    key={i}
                    style={{
                      ...styles.msgRow,
                      justifyContent: isUser ? "flex-end" : "flex-start",
                    }}
                  >
                    {!isUser && (
                      <div style={{ ...styles.avatar, ...styles.avatarBot }}>
                        <RiRobot2Line size={18} />
                      </div>
                    )}

                    <div
                      style={{
                        ...styles.bubbleBase,
                        ...(isUser ? styles.userBubble : styles.aiBubble),
                      }}
                    >
                      {isUser ? (
                        <div style={styles.userText}>{m.content}</div>
                      ) : (
                        <div style={styles.aiText}>
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            rehypePlugins={[rehypeHighlight]}
                            components={{
                              code({ inline, className, children, node, ...props }) {
                                if (inline) {
                                  return (
                                    <code className={className} style={styles.inlineCode} {...props}>
                                      {children}
                                    </code>
                                  );
                                }
                                const codeText =
                                  (node && node.children && node.children[0] && node.children[0].value) ||
                                  String(children);
                                return (
                                  <CopyableCodeBlock className={className} codeText={codeText}>
                                    {children}
                                  </CopyableCodeBlock>
                                );
                              },
                              p: (props) => <p style={{ margin: "0.35em 0" }} {...props} />,
                              li: (props) => <li style={{ margin: "0.25em 0" }} {...props} />,
                              ul: (props) => <ul style={{ margin: "0.35em 0 0.35em 1.2em" }} {...props} />,
                              ol: (props) => <ol style={{ margin: "0.35em 0 0.35em 1.2em" }} {...props} />,
                              blockquote: (props) => (
                                <blockquote
                                  style={{
                                    margin: "0.5em 0",
                                    padding: "0.5em 0.75em",
                                    borderLeft: "3px solid #e5e7eb",
                                    background: "#f9fafb",
                                    borderRadius: 6,
                                  }}
                                  {...props}
                                />
                              ),
                              h1: (props) => <h1 style={{ margin: "0.4em 0 0.3em", fontSize: 24, lineHeight: 1.25 }} {...props} />,
                              h2: (props) => <h2 style={{ margin: "0.45em 0 0.3em", fontSize: 20, lineHeight: 1.3 }} {...props} />,
                              h3: (props) => <h3 style={{ margin: "0.45em 0 0.25em", fontSize: 18, lineHeight: 1.35 }} {...props} />,
                            }}
                          >
                            {content}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div style={{ ...styles.avatar, ...styles.avatarUser }}>
                        {userInitial}
                      </div>
                    )}
                  </div>
                );
              })}
              {loading && (
                <div style={{ ...styles.msgRow, justifyContent: "flex-start" }}>
                  <div style={{ ...styles.bubbleBase, ...styles.aiBubble }}>
                    正在生成中…
                  </div>
                </div>
              )}
            </div>
          </div>

          <div style={styles.inputBar}>
            <div style={styles.inputInner}>
              <div style={styles.inputBox}>
                <textarea
                  value={question}
                  onChange={this.handleChange}
                  onKeyDown={this.handleKeyDown}
                  placeholder="说点什么…（Shift+Enter 换行，Enter 发送）"
                  rows={1}
                  style={styles.input}
                />
                <button
                  onClick={this.startChat}
                  style={{ ...styles.sendBtn, opacity: loading ? 0.7 : 1 }}
                  disabled={loading}
                >
                  {loading ? "生成中…" : "发送"}
                </button>
              </div>
              {/* <div style={styles.inputHint}>Shift+Enter 换行 · Enter 发送</div> */}
            </div>
          </div>
        </div>
      </div>
    );
  }
}

// 支持复制的代码块组件（块级）
function CopyableCodeBlock({ className, codeText, children }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div style={styles.blockCodeWrapper}>
      <pre style={styles.blockCode}>
        <code className={className}>{children}</code>
      </pre>
      <button onClick={handleCopy} style={styles.copyBtn}>
        {copied ? "已复制" : "复制"}
      </button>
    </div>
  );
}

const styles = {
  page: { width: "100%", height: "100%", background: "linear-gradient(180deg,#f8fafc 0%,#f5f7fb 100%)" },
  box: { width: "100%", height: "100%", display: "flex", flexDirection: "column" },
  history: {
    flex: 1,
    overflowY: "auto",
    padding: "24px 20px 20px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  historyInner: { width: "100%", maxWidth: 1100, display: "flex", flexDirection: "column", gap: 12 },
  msgRow: { display: "flex" },
  bubbleBase: {
    maxWidth: "85%",
    padding: "10px 16px",
    borderRadius: 16,
    fontSize: 16,
    lineHeight: 1.5,
    boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
  },
  aiBubble: { background: "#f7f9fd", border: "1px solid #e7ebf3" },
  userBubble: { background: "#eaf5ff", border: "1px solid #cfe6ff" },
  aiText: { whiteSpace: "normal", wordBreak: "break-word" },
  userText: { whiteSpace: "pre-wrap", wordBreak: "break-word" },
  inlineCode: {
    background: "rgba(27,31,35,.06)",
    padding: "2px 6px",
    borderRadius: 6,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
  blockCode: {
    display: "block",
    background: "#f6f8fa",
    padding: "10px 12px",
    borderRadius: 10,
    overflowX: "auto",
    whiteSpace: "pre",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
  blockCodeWrapper: {
    position: "relative",
    background: "#f6f8fa",
    border: "1px solid #e5e7eb",
    borderRadius: 10,
    padding: "10px 12px",
  },
  copyBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    background: "#111827",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    padding: "4px 8px",
    cursor: "pointer",
    fontSize: 12,
    opacity: 0.9,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 999,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 8px",
    flex: "0 0 auto",
    fontSize: 14,
    fontWeight: 700,
  },
  avatarUser: { background: "#4f46e5", color: "#fff" },
  avatarBot: { background: "#e5e7eb", color: "#111827" },
  inputBar: {
    borderTop: "1px solid #e9ecf2",
    background: "#fff",
    padding: "12px 16px",
    display: "flex",
    gap: 10,
    alignItems: "center",
    position: "sticky",
    bottom: 0,
  },
  inputInner: { width: "100%", maxWidth: 880, margin: "0 auto" },
  inputBox: {
    display: "flex",
    gap: 10,
    padding: 8,
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: 16,
    boxShadow: "0 8px 20px rgba(0,0,0,0.06)",
  },
  input: {
    flex: 1,
    height: 40,
    maxHeight: 200,
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #dfe3ea",
    outline: "none",
    fontSize: 16,
    fontFamily: "inherit",
    background: "#fff",
    resize: "vertical",
    lineHeight: 1.4,
    transition: "border-color 120ms ease, box-shadow 120ms ease",
  },
  inputFocus: {
    borderColor: "#93c5fd",
    boxShadow: "0 0 0 3px rgba(147,197,253,0.35)",
  },
  sendBtn: {
    height: 40,
    padding: "0 16px",
    borderRadius: 10,
    background: "#1677ff",
    color: "#fff",
    border: "none",
    cursor: "pointer",
    fontSize: 16,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 2px 6px rgba(22,119,255,0.18)",
  },
  inputHint: { marginTop: 6, fontSize: 12, color: "#6b7280", textAlign: "center" },
  placeholder: { color: "#6b7280", fontSize: 14, marginTop: 24, textAlign: "center" },
};
