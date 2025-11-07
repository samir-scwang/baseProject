// ChatBox.jsx
import React, { Component, createRef, useState, useEffect } from "react";
import ChatBoxExternal from "./ChatBox.jsx";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github.css";
import { RiRobot2Line } from "react-icons/ri";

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

function useSessions() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const reload = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/sessions');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json(); // expect [{id,name,updatedAt}, ...]
      setSessions(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  const createNew = async () => {
    const res = await fetch('/session/new', { method: 'POST' });
    if (!res.ok) throw new Error(`create session failed: ${res.status}`);
    const data = await res.json();
    return data; // {id,name,updatedAt}
  };

  return { sessions, loading, error, reload, createNew };
}

function formatTime(ts) {
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return '';
  }
}

export default function ChatPage() {
  const { sessions, loading, error, reload, createNew } = useSessions();
  const [activeId, setActiveId] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const [menuState, setMenuState] = useState({ open: false, x: 0, y: 0, session: null });

  useEffect(() => {
    reload();
  }, []);

  useEffect(() => {
    // 初始选中：优先 localStorage，其次第一项
    if (activeId) return;
    const sid = localStorage.getItem('sid');
    if (sid) {
      setActiveId(sid);
    } else if (sessions.length > 0) {
      setActiveId(sessions[0].id);
      localStorage.setItem('sid', sessions[0].id);
    } else if (!loading) {
      // 无会话则自动创建一个
      (async () => {
        try {
          const s = await createNew();
          await reload();
          setActiveId(s.id);
          localStorage.setItem('sid', s.id);
        } catch (e) {
          console.error(e);
        }
      })();
    }
  }, [sessions]);

  useEffect(() => {
    const hide = (e) => setMenuState((m) => (m.open ? { ...m, open: false } : m));
    const hideOnKey = (e) => {
      if (e.key === 'Escape') hide();
    };
    window.addEventListener('click', hide);
    window.addEventListener('resize', hide);
    window.addEventListener('keydown', hideOnKey);
    return () => {
      window.removeEventListener('click', hide);
      window.removeEventListener('resize', hide);
      window.removeEventListener('keydown', hideOnKey);
    };
  }, []);

  const onNewSession = async () => {
    try {
      const s = await createNew();
      await reload();
      setActiveId(s.id);
      localStorage.setItem('sid', s.id);
    } catch (e) {
      console.error(e);
      alert('创建会话失败');
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.layout}>
        <aside style={styles.sidebar}>
          <div style={styles.sessionsHeader}>
            <div style={{ fontWeight: 700 }}>会话</div>
            <button style={styles.newBtn} onClick={onNewSession}>新建</button>
          </div>
          <div style={styles.sessionsList}>
            {loading && <div style={styles.sessionHint}>加载中…</div>}
            {error && <div style={styles.sessionError}>加载失败</div>}
            {!loading && sessions.map(s => (
              <div key={s.id} style={{ marginBottom: 6 }}>
                <button
                  style={{
                    ...styles.sessionItem,
                    ...(activeId === s.id ? styles.sessionItemActive : {}),
                    ...(hoverId === s.id && activeId !== s.id ? styles.sessionItemHover : {}),
                  }}
                  onClick={() => {
                    setActiveId(s.id);
                    localStorage.setItem('sid', s.id);
                  }}
                  onMouseEnter={() => setHoverId(s.id)}
                  onMouseLeave={() => setHoverId(null)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setMenuState({ open: true, x: e.clientX, y: e.clientY, session: s });
                  }}
                  title={s.name || s.id}
                >
                  <div style={styles.sessionRow}>
                    <div>
                      <div style={styles.sessionName}>{s.name || '未命名会话'}</div>
                      {s.updatedAt && <div style={styles.sessionTime}>{formatTime(s.updatedAt)}</div>}
                    </div>
                    {/* 右键菜单触发，不在行内展示操作按钮 */}
                  </div>
                </button>
              </div>
            ))}
            {!loading && sessions.length === 0 && (
              <div style={styles.sessionHint}>暂无会话，点击右上角新建</div>
            )}
          </div>
        </aside>
        <main style={styles.chatMain}>
          <ChatBoxExternal sessionId={activeId} onSessionUpdated={reload} />
        </main>
      </div>

      {menuState.open && menuState.session && (
        <div style={{ ...styles.ctxMenu, left: menuState.x, top: menuState.y }} onClick={(e) => e.stopPropagation()}>
          <button
            style={styles.ctxItem}
            onClick={async () => {
              const name = window.prompt('输入新名称', menuState.session.name || '');
              if (name == null) return;
              try {
                await fetch('/session/rename', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
                  body: new URLSearchParams({ sessionId: menuState.session.id, name }),
                });
                setMenuState({ open: false, x: 0, y: 0, session: null });
                await reload();
              } catch (e) {
                console.error(e);
                alert('重命名失败');
              }
            }}
          >重命名</button>
          <button
            style={{ ...styles.ctxItem, color: '#dc2626' }}
            onClick={async () => {
              if (!window.confirm('确认删除该会话及其历史？')) return;
              try {
                const delId = menuState.session.id;
                await fetch(`/session/${encodeURIComponent(delId)}`, { method: 'DELETE' });
                setMenuState({ open: false, x: 0, y: 0, session: null });
                await reload();
                if (activeId === delId) {
                  const next = (sessions.find(x => x.id !== delId) || {}).id || null;
                  setActiveId(next);
                  if (next) localStorage.setItem('sid', next); else localStorage.removeItem('sid');
                }
              } catch (e) {
                console.error(e);
                alert('删除失败');
              }
            }}
          >删除</button>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: { width: "100%", height: "100%", background: "#f5f7fb" },
  layout: { width: "100%", height: "100%", display: "flex" },
  sidebar: {
    width: 260,
    borderRight: "1px solid #e5e7eb",
    background: "#fff",
    display: "flex",
    flexDirection: "column",
    boxShadow: "2px 0 16px rgba(0,0,0,0.04)",
  },
  sessionsHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "14px 14px",
    borderBottom: "1px solid #e5e7eb",
    position: "sticky",
    top: 0,
    background: "#fff",
    zIndex: 1,
  },
  newBtn: {
    background: "#111827",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "8px 12px",
    cursor: "pointer",
    fontSize: 12,
    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
  },
  sessionsList: { flex: 1, overflowY: "auto", padding: 10 },
  sessionItem: {
    width: "100%",
    textAlign: "left",
    background: "transparent",
    border: 0,
    borderRadius: 10,
    padding: "12px 12px",
    cursor: "pointer",
    marginBottom: 6,
    transition: "background 120ms ease, border-color 120ms ease",
  },
  sessionItemActive: { background: "#eef2ff", border: "1px solid #e5e7eb" },
  sessionItemHover: { background: "#f3f4f6" },
  sessionName: { fontSize: 14, color: "#111827", fontWeight: 600 },
  sessionTime: { fontSize: 12, color: "#6b7280", marginTop: 2 },
  sessionHint: { fontSize: 12, color: "#6b7280", padding: 8, textAlign: "center" },
  sessionError: { fontSize: 12, color: "#dc2626", padding: 8, textAlign: "center" },
  sessionRow: { display: "flex", alignItems: "center", justifyContent: "space-between" },
  sessionActions: { display: "flex", gap: 6 },
  sessionActionBtn: {
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: 8,
    padding: "4px 6px",
    fontSize: 12,
    cursor: "pointer",
  },

  // 右键菜单
  ctxMenu: {
    position: "fixed",
    zIndex: 1000,
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: 10,
    boxShadow: "0 12px 32px rgba(0,0,0,0.12)",
    padding: 6,
    display: "flex",
    flexDirection: "column",
    minWidth: 120,
  },
  ctxItem: {
    background: "transparent",
    border: 0,
    textAlign: "left",
    padding: "8px 10px",
    borderRadius: 8,
    fontSize: 13,
    cursor: "pointer",
  },

  chatMain: { flex: 1, display: "flex", flexDirection: "column" },
  box: { width: "100%", height: "100%", display: "flex", flexDirection: "column" },
  history: {
    flex: 1,
    overflowY: "auto",
    padding: "0px 20px 20px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  historyInner: { width: "100%", maxWidth: 880, display: "flex", flexDirection: "column", gap: 12 },
  msgRow: { display: "flex" },
  bubbleBase: {
    maxWidth: "85%",
    padding: "8px 16px",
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
    background: "#f8fafc",
    border: "1px solid #e5e7eb",
    borderRadius: 14,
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
