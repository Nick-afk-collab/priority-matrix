import { useState, useRef, useEffect, useCallback } from "react";

/* ─── hex → rgba ─── */
const hexToRgba = (hex, a) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
};

/* ─── カテゴリ初期値 ─── */
const INITIAL_CATEGORIES = {
  開発:         { color: "#4ade80" },
  緊急:         { color: "#c084fc" },
  バックオフィス: { color: "#60a5fa" },
  マーケティング: { color: "#fb923c" },
  その他:       { color: "#94a3b8" },
};

/* ─── 色パレット ─── */
const COLOR_PALETTE = [
  "#4ade80","#c084fc","#60a5fa","#fb923c",
  "#f87171","#fbbf24","#67e8f9","#a78bfa",
  "#f472b6","#34d399","#fb7185","#7dd3fc",
];

/* ─── API Base URL ─── */
const API_BASE = '/api';

/* ── 共通スタイル定数 ── */
const INPUT_STYLE = {
  width: "100%", boxSizing: "border-box",
  background: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: "8px",
  padding: "10px 14px",
  color: "#fff", fontSize: "13px",
  marginBottom: "18px", outline: "none",
};
const LABEL_STYLE = {
  fontSize: "10px", color: "#3d5a72",
  letterSpacing: "1px", textTransform: "uppercase",
  marginBottom: "6px", display: "block",
};
const MODAL_OVERLAY = {
  position: "fixed", inset: 0,
  background: "rgba(0,0,0,0.58)",
  backdropFilter: "blur(5px)",
  zIndex: 1000,
  display: "flex", alignItems: "center", justifyContent: "center",
};
const MODAL_BOX = {
  background: "#111e2c",
  border: "1px solid rgba(80,120,160,0.18)",
  borderRadius: "16px",
  padding: "30px",
  width: "350px",
  boxShadow: "0 24px 70px rgba(0,0,0,0.55)",
};

/* ════════════ サブコンポーネント ════════════ */

function BtnCancel({ onClick, label = "キャンセル" }) {
  return (
    <button onClick={onClick} style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#6a85a0", padding: "8px 20px", borderRadius: "7px", cursor: "pointer", fontSize: "13px" }}>
      {label}
    </button>
  );
}

function BtnPrimary({ onClick, label, color = "#4ade80" }) {
  const bg0 = hexToRgba(color, 0.22);
  const bg1 = hexToRgba(color, 0.14);
  const bgH = hexToRgba(color, 0.3);
  return (
    <button onClick={onClick}
      style={{ background: `linear-gradient(135deg,${bg0},${bg1})`, border: `1px solid ${color}66`, color, padding: "8px 22px", borderRadius: "7px", cursor: "pointer", fontSize: "13px", fontWeight: 600, transition: "background 0.2s" }}
      onMouseEnter={e => (e.currentTarget.style.background = bgH)}
      onMouseLeave={e => (e.currentTarget.style.background = `linear-gradient(135deg,${bg0},${bg1})`)}
    >
      {label}
    </button>
  );
}

function BtnDanger({ onClick, label = "削除" }) {
  return (
    <button onClick={onClick}
      style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.22)", color: "#f87171", padding: "8px 16px", borderRadius: "7px", cursor: "pointer", fontSize: "12px", transition: "background 0.15s" }}
      onMouseEnter={e => (e.currentTarget.style.background = "rgba(248,113,113,0.18)")}
      onMouseLeave={e => (e.currentTarget.style.background = "rgba(248,113,113,0.08)")}
    >
      {label}
    </button>
  );
}

function CategoryPicker({ value, categories, onChange }) {
  return (
    <div>
      <label style={LABEL_STYLE}>CATEGORY</label>
      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "18px" }}>
        {Object.keys(categories).map(name => {
          const active = value === name;
          const c = categories[name] || categories["その他"];
          const color = c.color;
          const bg = hexToRgba(color, 0.18);
          return (
            <button key={name} onClick={() => onChange(name)}
              style={{
                background: active ? bg : "rgba(255,255,255,0.04)",
                border: `1px solid ${active ? color + "55" : "rgba(255,255,255,0.08)"}`,
                color: active ? color : "#6a85a0",
                padding: "5px 11px", borderRadius: "6px",
                cursor: "pointer", fontSize: "12px", fontWeight: active ? 600 : 500,
                transition: "all 0.15s",
              }}
            >{name}</button>
          );
        })}
      </div>
    </div>
  );
}

function DeadlinePicker({ value, onChange }) {
  return (
    <div>
      <label style={LABEL_STYLE}>DEADLINE</label>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "26px" }}>
        <input type="number" min="1" max="60" value={value}
          onChange={e => onChange(Math.max(1, parseInt(e.target.value) || 1))}
          style={{ width: "68px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", padding: "10px 14px", color: "#fff", fontSize: "14px", fontWeight: 600, outline: "none", textAlign: "center" }}
        />
        <span style={{ fontSize: "13px", color: "#4a6a82" }}>日後</span>
      </div>
    </div>
  );
}

/* ════════════ メインコンポーネント ════════════ */
export default function App() {
  /* ── state ── */
  const [categories, setCategories]     = useState(INITIAL_CATEGORIES);
  const [tasks, setTasks]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [draggingId, setDraggingId]     = useState(null);
  const [hoveredId, setHoveredId]       = useState(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [editTask, setEditTask]         = useState(null);

  const [newTask, setNewTask]   = useState({ name: "", category: "開発", daysLeft: 1 });
  const [editData, setEditData] = useState({ name: "", category: "開発", daysLeft: 1 });

  const [newCatName, setNewCatName]   = useState("");
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE[0]);

  /* ── refs ── */
  const matrixRef = useRef(null);
  const dragRef   = useRef(null);
  const tasksRef  = useRef(tasks);
  useEffect(() => { tasksRef.current = tasks; }, [tasks]);

  /* ── Notionからタスク取得 ── */
  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/tasks`);
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  /* ── ドラッグ・クリック ── */
  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current || !matrixRef.current) return;
      e.preventDefault();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      if (!dragRef.current.moved) {
        if (Math.abs(cx - dragRef.current.startX) < 6 && Math.abs(cy - dragRef.current.startY) < 6) return;
        dragRef.current.moved = true;
      }
      const r  = matrixRef.current.getBoundingClientRect();
      const dx = ((cx - dragRef.current.startX) / r.width)  * 100;
      const dy = ((cy - dragRef.current.startY) / r.height) * 100;
      const nx = Math.max(1, Math.min(84, dragRef.current.origX + dx));
      const ny = Math.max(1, Math.min(84, dragRef.current.origY + dy));
      const dragId = dragRef.current.id;
      setTasks(prev => prev.map(t => (t.id === dragId ? { ...t, x: nx, y: ny } : t)));
    };

    const onUp = async () => {
      if (dragRef.current) {
        if (dragRef.current.moved) {
          // ドラッグ完了 → Notionに位置を保存
          const task = tasksRef.current.find(t => t.id === dragRef.current.id);
          if (task) {
            try {
              await fetch(`${API_BASE}/tasks/${task.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ x: task.x, y: task.y }),
              });
            } catch (err) {
              console.error('Failed to update position:', err);
            }
          }
        } else {
          // クリック → 編集モーダル
          const task = tasksRef.current.find(t => t.id === dragRef.current.id);
          if (task) {
            setEditTask(task);
            setEditData({ name: task.name, category: task.category, daysLeft: task.daysLeft });
          }
        }
      }
      dragRef.current = null;
      setDraggingId(null);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
    };
  }, []);

  const startDrag = (e, task) => {
    e.preventDefault();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    dragRef.current = { id: task.id, startX: cx, startY: cy, origX: task.x, origY: task.y, moved: false };
    setDraggingId(task.id);
  };

  /* ── タスク CRUD ── */
  const addTask = async () => {
    if (!newTask.name.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newTask.name.trim(),
          category: newTask.category,
          daysLeft: newTask.daysLeft,
          x: 12 + Math.random() * 28,
          y: 12 + Math.random() * 28,
        }),
      });
      const created = await res.json();
      setTasks(prev => [...prev, created]);
      setNewTask({ name: "", category: Object.keys(categories)[0], daysLeft: 1 });
      setShowAddModal(false);
    } catch (err) {
      console.error('Failed to add task:', err);
    }
  };

  const saveTask = async () => {
    if (!editData.name.trim() || !editTask) return;
    try {
      await fetch(`${API_BASE}/tasks/${editTask.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editData.name.trim(),
          category: editData.category,
          daysLeft: editData.daysLeft,
        }),
      });
      setTasks(prev => prev.map(t => (t.id === editTask.id ? { ...t, name: editData.name.trim(), category: editData.category, daysLeft: editData.daysLeft } : t)));
      setEditTask(null);
    } catch (err) {
      console.error('Failed to save task:', err);
    }
  };

  const deleteTaskFromModal = async () => {
    if (!editTask) return;
    try {
      await fetch(`${API_BASE}/tasks/${editTask.id}`, { method: 'DELETE' });
      setTasks(prev => prev.filter(t => t.id !== editTask.id));
      setEditTask(null);
    } catch (err) {
      console.error('Failed to delete task:', err);
    }
  };

  /* ── カテゴリ CRUD ── */
  const addCategory = () => {
    const trimmed = newCatName.trim();
    if (!trimmed || categories[trimmed]) return;
    setCategories(prev => ({ ...prev, [trimmed]: { color: newCatColor } }));
    setNewCatName("");
  };
  const deleteCategory = (name) => {
    if (name === "その他") return;
    setCategories(prev => { const n = { ...prev }; delete n[name]; return n; });
    setTasks(prev => prev.map(t => (t.category === name ? { ...t, category: "その他" } : t)));
  };

  /* ── カテゴリ色・bg 取得 ── */
  const getCat = (name) => {
    const c = categories[name] || categories["その他"];
    return { color: c.color, bg: hexToRgba(c.color, 0.18) };
  };

  /* ─────────────── RENDER ─────────────── */
  if (loading) {
    return (
      <div style={{ width: "100vw", height: "100vh", background: "#0b1520", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Hiragino Sans', system-ui, sans-serif" }}>
        <div style={{ fontSize: "14px", color: "#5a7a90" }}>Loading tasks from Notion...</div>
      </div>
    );
  }

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#0b1520", color: "#fff", fontFamily: "'Hiragino Sans', 'SF Pro Display', system-ui, sans-serif", overflow: "hidden", display: "flex", flexDirection: "column" }}>

      {/* ── ヘッダー ── */}
      <div style={{ padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(80,120,160,0.1)", flexShrink: 0, background: "rgba(10,18,28,0.7)", backdropFilter: "blur(6px)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#3a6585", textTransform: "uppercase", fontWeight: 700 }}>PRIORITY MATRIX</div>
          <div style={{ fontSize: "11px", color: "#5a7a90", background: "rgba(255,255,255,0.04)", padding: "3px 10px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.06)" }}>{tasks.length} tasks</div>
          <div style={{ fontSize: "10px", color: "#4ade80", background: "rgba(74,222,128,0.1)", padding: "3px 8px", borderRadius: "10px" }}>🔗 Notion</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button onClick={() => setShowCatModal(true)}
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#5a7a90", width: "34px", height: "34px", borderRadius: "7px", cursor: "pointer", fontSize: "15px", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.18s" }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.08)"; e.currentTarget.style.color = "#fff"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.color = "#5a7a90"; }}
            title="カテゴリ管理"
          >⚙</button>
          <button onClick={() => setShowAddModal(true)}
            style={{ background: "linear-gradient(135deg, rgba(74,222,128,0.18), rgba(74,222,128,0.08))", border: "1px solid rgba(74,222,128,0.35)", color: "#4ade80", padding: "6px 18px", borderRadius: "7px", cursor: "pointer", fontSize: "13px", fontWeight: 500, transition: "background 0.2s" }}
            onMouseEnter={e => (e.currentTarget.style.background = "rgba(74,222,128,0.28)")}
            onMouseLeave={e => (e.currentTarget.style.background = "linear-gradient(135deg, rgba(74,222,128,0.18), rgba(74,222,128,0.08))")}
          >+ タスク追加</button>
        </div>
      </div>

      {/* ── マトリクス本体 ── */}
      <div style={{ flex: 1, position: "relative", padding: "28px 36px 32px 52px" }}>
        <div style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%) rotate(-90deg)", fontSize: "11px", color: "#2f5272", letterSpacing: "2px", whiteSpace: "nowrap", fontWeight: 600, pointerEvents: "none" }}>重要度 ↑</div>
        <div style={{ position: "absolute", bottom: "8px", left: "50%", transform: "translateX(-50%)", fontSize: "11px", color: "#2f5272", letterSpacing: "2px", fontWeight: 600, pointerEvents: "none" }}>緊急度 →</div>
        <div style={{ position: "absolute", top: "26px", left: "48px", fontSize: "9px", color: "#2a4560", pointerEvents: "none" }}>高</div>
        <div style={{ position: "absolute", bottom: "30px", left: "48px", fontSize: "9px", color: "#2a4560", pointerEvents: "none" }}>低</div>
        <div style={{ position: "absolute", bottom: "8px", right: "30px", fontSize: "9px", color: "#2a4560", pointerEvents: "none" }}>高</div>
        <div style={{ position: "absolute", bottom: "8px", left: "48px", fontSize: "9px", color: "#2a4560", pointerEvents: "none" }}>低</div>

        <div ref={matrixRef} style={{ position: "relative", width: "100%", height: "100%", borderRadius: "4px", overflow: "hidden" }}>
          <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} preserveAspectRatio="none">
            <defs>
              <pattern id="sm" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(70,110,150,0.07)" strokeWidth="0.5" /></pattern>
              <pattern id="lg" width="160" height="160" patternUnits="userSpaceOnUse"><rect width="160" height="160" fill="url(#sm)" /><path d="M 160 0 L 0 0 0 160" fill="none" stroke="rgba(70,110,150,0.13)" strokeWidth="0.8" /></pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#lg)" />
          </svg>

          <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            <div style={{ position: "absolute", top: 0, left: 0, width: "50%", height: "50%", background: "radial-gradient(ellipse at top left, rgba(74,222,128,0.22) 0%, rgba(74,222,128,0.08) 55%, transparent 75%)" }} />
            <div style={{ position: "absolute", top: 0, right: 0, width: "50%", height: "50%", background: "radial-gradient(ellipse at top right, rgba(248,113,113,0.26) 0%, rgba(248,113,113,0.10) 55%, transparent 75%)" }} />
            <div style={{ position: "absolute", bottom: 0, left: 0, width: "50%", height: "50%", background: "radial-gradient(ellipse at bottom left, rgba(96,165,250,0.18) 0%, rgba(96,165,250,0.07) 55%, transparent 75%)" }} />
            <div style={{ position: "absolute", bottom: 0, right: 0, width: "50%", height: "50%", background: "radial-gradient(ellipse at bottom right, rgba(167,139,250,0.22) 0%, rgba(167,139,250,0.08) 55%, transparent 75%)" }} />
          </div>

          <div style={{ position: "absolute", top: 0, left: "50%", width: "1px", height: "100%", background: "linear-gradient(to bottom, transparent 2%, rgba(140,170,200,0.35) 50%, transparent 98%)", pointerEvents: "none" }} />
          <div style={{ position: "absolute", top: "50%", left: 0, width: "100%", height: "1px", background: "linear-gradient(to right, transparent 2%, rgba(140,170,200,0.35) 50%, transparent 98%)", pointerEvents: "none" }} />

          <div style={{ position: "absolute", top: "27%", left: "25%", transform: "translate(-50%,-50%)", fontSize: "16px", fontWeight: 600, color: "#4ade80", opacity: 0.65, letterSpacing: "1.5px", pointerEvents: "none", textShadow: "0 0 24px #4ade8066" }}>計画</div>
          <div style={{ position: "absolute", top: "27%", left: "75%", transform: "translate(-50%,-50%)", fontSize: "16px", fontWeight: 600, color: "#f87171", opacity: 0.65, letterSpacing: "1.5px", pointerEvents: "none", textShadow: "0 0 24px #f8717166" }}>最優先</div>
          <div style={{ position: "absolute", top: "73%", left: "25%", transform: "translate(-50%,-50%)", fontSize: "16px", fontWeight: 600, color: "#60a5fa", opacity: 0.65, letterSpacing: "1.5px", pointerEvents: "none", textShadow: "0 0 24px #60a5fa66" }}>削除</div>
          <div style={{ position: "absolute", top: "73%", left: "75%", transform: "translate(-50%,-50%)", fontSize: "16px", fontWeight: 600, color: "#a78bfa", opacity: 0.65, letterSpacing: "1.5px", pointerEvents: "none", textShadow: "0 0 24px #a78bfa66" }}>委任</div>

          {tasks.map(task => {
            const cat = getCat(task.category);
            const isDrag = draggingId === task.id;
            const isHover = hoveredId === task.id && !isDrag;
            return (
              <div key={task.id}
                onMouseDown={(e) => startDrag(e, task)}
                onTouchStart={(e) => startDrag(e, task)}
                onMouseEnter={() => setHoveredId(task.id)}
                onMouseLeave={() => setHoveredId(null)}
                style={{
                  position: "absolute", left: `${task.x}%`, top: `${task.y}%`, width: "158px",
                  background: isDrag ? "rgba(16,24,36,0.96)" : "rgba(16,24,36,0.85)",
                  backdropFilter: "blur(12px)",
                  border: `1px solid ${isDrag ? cat.color + "55" : isHover ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.07)"}`,
                  borderRadius: "9px", padding: "10px 11px",
                  cursor: isDrag ? "grabbing" : "grab", userSelect: "none",
                  zIndex: isDrag ? 200 : isHover ? 100 : 1,
                  boxShadow: isDrag ? `0 10px 40px rgba(0,0,0,0.45), 0 0 16px ${cat.color}1a` : isHover ? `0 6px 20px rgba(0,0,0,0.4), 0 0 0 1px ${cat.color}22` : "0 2px 8px rgba(0,0,0,0.28)",
                  transform: isDrag ? "scale(1.04)" : "scale(1)",
                  transition: isDrag ? "none" : "box-shadow 0.18s, border-color 0.18s, transform 0.18s",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "5px" }}>
                  <span style={{ fontSize: "9px", fontWeight: 700, color: cat.color, background: cat.bg, padding: "2px 8px", borderRadius: "4px", letterSpacing: "0.4px" }}>{task.category}</span>
                  <span style={{ fontSize: "9px", color: "#4a6a82", fontWeight: 500 }}>{task.daysLeft}日後</span>
                </div>
                <div style={{ fontSize: "12.8px", color: "#cdd9e5", lineHeight: 1.42 }}>{task.name}</div>
                {isHover && !isDrag && (
                  <div style={{ position: "absolute", bottom: "7px", right: "9px", fontSize: "11px", color: cat.color, opacity: 0.55, pointerEvents: "none" }}>✎</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ═══════ 追加モーダル ═══════ */}
      {showAddModal && (
        <div style={MODAL_OVERLAY} onClick={() => setShowAddModal(false)}>
          <div style={MODAL_BOX} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: "15px", fontWeight: 600, color: "#fff", marginBottom: "22px" }}>新規タスク</div>
            <label style={LABEL_STYLE}>TASK NAME</label>
            <input autoFocus value={newTask.name}
              onChange={e => setNewTask(p => ({ ...p, name: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && addTask()}
              placeholder="タスク名を入力してください"
              style={INPUT_STYLE}
            />
            <CategoryPicker value={newTask.category} categories={categories} onChange={v => setNewTask(p => ({ ...p, category: v }))} />
            <DeadlinePicker value={newTask.daysLeft} onChange={v => setNewTask(p => ({ ...p, daysLeft: v }))} />
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <BtnCancel onClick={() => setShowAddModal(false)} />
              <BtnPrimary onClick={addTask} label="追加する" color="#4ade80" />
            </div>
          </div>
        </div>
      )}

      {/* ═══════ 編集モーダル ═══════ */}
      {editTask && (
        <div style={MODAL_OVERLAY} onClick={() => setEditTask(null)}>
          <div style={{ ...MODAL_BOX, borderLeft: `3px solid ${getCat(editData.category).color}`, transition: "border-left-color 0.2s" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "22px" }}>
              <div style={{ fontSize: "15px", fontWeight: 600, color: "#fff" }}>タスク編集</div>
              <button onClick={() => setEditTask(null)} style={{ background: "none", border: "none", color: "#4a6a82", fontSize: "20px", cursor: "pointer", lineHeight: 1, padding: "0 4px" }}
                onMouseEnter={e => (e.currentTarget.style.color = "#fff")} onMouseLeave={e => (e.currentTarget.style.color = "#4a6a82")}
              >×</button>
            </div>
            <label style={LABEL_STYLE}>TASK NAME</label>
            <input autoFocus value={editData.name}
              onChange={e => setEditData(p => ({ ...p, name: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && saveTask()}
              style={INPUT_STYLE}
            />
            <CategoryPicker value={editData.category} categories={categories} onChange={v => setEditData(p => ({ ...p, category: v }))} />
            <DeadlinePicker value={editData.daysLeft} onChange={v => setEditData(p => ({ ...p, daysLeft: v }))} />
            <div style={{ display: "flex", gap: "10px", justifyContent: "space-between", alignItems: "center" }}>
              <BtnDanger onClick={deleteTaskFromModal} />
              <div style={{ display: "flex", gap: "10px" }}>
                <BtnCancel onClick={() => setEditTask(null)} />
                <BtnPrimary onClick={saveTask} label="保存する" color="#60a5fa" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════ カテゴリ管理モーダル ═══════ */}
      {showCatModal && (
        <div style={MODAL_OVERLAY} onClick={() => setShowCatModal(false)}>
          <div style={{ ...MODAL_BOX, width: "380px", maxHeight: "80vh", display: "flex", flexDirection: "column" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexShrink: 0 }}>
              <div style={{ fontSize: "15px", fontWeight: 600, color: "#fff" }}>カテゴリ管理</div>
              <button onClick={() => setShowCatModal(false)} style={{ background: "none", border: "none", color: "#4a6a82", fontSize: "20px", cursor: "pointer", lineHeight: 1, padding: "0 4px" }}
                onMouseEnter={e => (e.currentTarget.style.color = "#fff")} onMouseLeave={e => (e.currentTarget.style.color = "#4a6a82")}
              >×</button>
            </div>

            <div style={{ overflowY: "auto", flex: 1, marginBottom: "20px", display: "flex", flexDirection: "column", gap: "6px" }}>
              {Object.keys(categories).map(name => {
                const { color } = getCat(name);
                const isOther = name === "その他";
                const taskCount = tasks.filter(t => t.category === name).length;
                return (
                  <div key={name} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "8px 10px", borderRadius: "8px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", transition: "background 0.15s" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.06)")}
                    onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
                  >
                    <div style={{ width: "14px", height: "14px", borderRadius: "4px", background: color, flexShrink: 0, boxShadow: `0 0 6px ${color}44` }} />
                    <div style={{ fontSize: "13px", color: "#cdd9e5", fontWeight: 500, flex: 1 }}>{name}</div>
                    {taskCount > 0 && (
                      <div style={{ fontSize: "10px", color: color, background: hexToRgba(color, 0.15), padding: "2px 7px", borderRadius: "10px", fontWeight: 600 }}>{taskCount}</div>
                    )}
                    {!isOther ? (
                      <button onClick={() => deleteCategory(name)}
                        style={{ background: "none", border: "none", color: "#4a6a82", fontSize: "16px", cursor: "pointer", lineHeight: 1, padding: "0 2px", borderRadius: "4px", transition: "color 0.15s", flexShrink: 0 }}
                        onMouseEnter={e => (e.currentTarget.style.color = "#f87171")}
                        onMouseLeave={e => (e.currentTarget.style.color = "#4a6a82")}
                        title="削除"
                      >×</button>
                    ) : (
                      <div style={{ width: "20px", flexShrink: 0 }} />
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: "18px", flexShrink: 0 }}>
              <label style={LABEL_STYLE}>NEW CATEGORY</label>
              <input value={newCatName}
                onChange={e => setNewCatName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addCategory()}
                placeholder="カテゴリ名を入力"
                style={{ ...INPUT_STYLE, marginBottom: "12px" }}
              />
              <label style={{ ...LABEL_STYLE, marginBottom: "8px" }}>COLOR</label>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "16px", alignItems: "center" }}>
                {COLOR_PALETTE.map(c => {
                  const active = newCatColor === c;
                  return (
                    <div key={c} onClick={() => setNewCatColor(c)}
                      style={{
                        width: active ? "26px" : "22px", height: active ? "26px" : "22px",
                        borderRadius: "6px", background: c, cursor: "pointer",
                        boxShadow: active ? `0 0 0 2px #111e2c, 0 0 0 4px ${c}, 0 0 10px ${c}55` : "none",
                        transition: "all 0.15s",
                      }}
                    />
                  );
                })}
                <div style={{ position: "relative", width: "22px", height: "22px", marginLeft: "4px" }}>
                  <input type="color" value={newCatColor} onChange={e => setNewCatColor(e.target.value)}
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer", margin: 0, padding: 0 }}
                  />
                  <div style={{
                    position: "absolute", inset: 0, borderRadius: "6px",
                    background: "linear-gradient(135deg, rgba(255,255,255,0.5), transparent), conic-gradient(red, yellow, lime, aqua, blue, magenta, red)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    pointerEvents: "none",
                  }} />
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <BtnPrimary onClick={addCategory} label="+ 追加" color={newCatColor} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
