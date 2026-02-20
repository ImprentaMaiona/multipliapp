import { useState, useEffect, useCallback } from "react";

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const todayKey = () => new Date().toISOString().slice(0, 10); // "2025-02-20"

const DAY_LABELS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const AVATARS = ["🦁", "🐯", "🐻", "🦊", "🐧", "🦄", "🐸", "🐼", "🦋", "🐺"];

function newQuestion() {
  const a = rand(1, 10);
  const b = rand(1, 10);
  return { a, b, correct: a * b };
}

// Last 7 calendar dates (oldest → newest)
function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

// Storage key per player
const playerKey = (name) => `mq_player_${name.toLowerCase().trim()}`;
const playersListKey = "mq_players_list";

// ─────────────────────────────────────────────────────────────
// CONFETTI
// ─────────────────────────────────────────────────────────────
function Confetti({ active }) {
  if (!active) return null;
  const pieces = Array.from({ length: 32 }, (_, i) => i);
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 200 }}>
      {pieces.map((i) => {
        const colors = ["#FFD700", "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7", "#FF9FF3"];
        return (
          <div key={i} style={{
            position: "absolute",
            left: `${rand(5, 95)}%`,
            top: "-20px",
            width: rand(8, 16), height: rand(8, 16),
            background: colors[i % colors.length],
            borderRadius: rand(0, 1) ? "50%" : "2px",
            animation: `fall 1.3s ${(i * 0.04).toFixed(2)}s ease-in forwards`,
            transform: `rotate(${rand(0, 360)}deg)`,
          }} />
        );
      })}
      <style>{`@keyframes fall{0%{transform:translateY(0) rotate(0);opacity:1}100%{transform:translateY(110vh) rotate(720deg);opacity:0}}`}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// NUMPAD
// ─────────────────────────────────────────────────────────────
function NumPad({ input, onPress, onDelete, onSubmit, disabled }) {
  const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, "⌫"];
  const btnBase = {
    cursor: "pointer", border: "1px solid #ffffff22", borderRadius: 16,
    height: 60, fontWeight: 900, fontFamily: "inherit",
    color: "#fff", transition: "transform .1s",
  };
  return (
    <div style={{ width: "100%", maxWidth: 320, margin: "0 auto" }}>
      <div style={{
        background: "#ffffff15", border: "2px solid #ffffff33", borderRadius: 16,
        padding: "12px 20px", textAlign: "center", fontSize: 46, fontWeight: 900,
        letterSpacing: 4, marginBottom: 10, minHeight: 72,
        color: input ? "#FFD700" : "#ffffff33",
      }}>
        {input || "_ _"}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginBottom: 10 }}>
        {keys.map((k, i) => {
          if (k === null) return <div key={i} />;
          const isDel = k === "⌫";
          return (
            <button key={i} disabled={disabled}
              onClick={() => isDel ? onDelete() : onPress(String(k))}
              style={{
                ...btnBase,
                fontSize: isDel ? 24 : 28,
                background: isDel ? "linear-gradient(135deg,#FF6B6B,#c0392b)" : "linear-gradient(135deg,#302b63,#1a1a4e)",
                opacity: disabled ? 0.5 : 1,
                cursor: disabled ? "not-allowed" : "pointer",
              }}
              onMouseDown={e => { if (!disabled) e.currentTarget.style.transform = "scale(0.91)"; }}
              onMouseUp={e => { e.currentTarget.style.transform = "scale(1)"; }}
              onTouchStart={e => { if (!disabled) e.currentTarget.style.transform = "scale(0.91)"; }}
              onTouchEnd={e => { e.currentTarget.style.transform = "scale(1)"; }}
            >{k}</button>
          );
        })}
      </div>
      <button disabled={disabled || !input} onClick={onSubmit}
        style={{
          width: "100%", padding: "16px", border: "none", borderRadius: 16,
          fontSize: 20, fontWeight: 900, fontFamily: "inherit",
          cursor: disabled || !input ? "not-allowed" : "pointer",
          background: input && !disabled ? "linear-gradient(135deg,#4ECDC4,#45B7D1)" : "#ffffff22",
          color: input && !disabled ? "#1a1a2e" : "#ffffff44",
        }}
        onMouseDown={e => { if (!disabled && input) e.currentTarget.style.transform = "scale(0.97)"; }}
        onMouseUp={e => { e.currentTarget.style.transform = "scale(1)"; }}
      >✔ Confirmar</button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// WEEKLY PROFILE SCREEN
// ─────────────────────────────────────────────────────────────
function ProfileScreen({ playerData, playerName, onBack, onReset }) {
  const last7 = getLast7Days();
  const history = playerData.history || {};
  const totalPoints = playerData.totalPoints || 0;
  const progressPct = (totalPoints / 70) * 100;

  const scoreColor = (s) => s === null ? "#ffffff22" : s >= 8 ? "#FFD700" : s >= 5 ? "#4ECDC4" : "#FF6B6B";
  const scoreEmoji = (s) => s === null ? "—" : s === 10 ? "🌟" : s >= 7 ? "😊" : s >= 5 ? "😐" : "😅";

  const totalDaysPlayed = Object.keys(history).length;
  const avg = totalDaysPlayed > 0
    ? (Object.values(history).reduce((a, b) => a + b, 0) / totalDaysPlayed).toFixed(1)
    : "—";

  return (
    <div style={{ width: "100%", maxWidth: 400, animation: "fadeIn 0.3s ease" }}>
      {/* Back button */}
      <button onClick={onBack} style={{
        background: "none", border: "1px solid #ffffff33", borderRadius: 12,
        color: "#fff", fontSize: 14, fontFamily: "inherit", fontWeight: 700,
        padding: "8px 16px", cursor: "pointer", marginBottom: 20,
      }}>← Volver al juego</button>

      {/* Player card */}
      <div style={{ background: "linear-gradient(135deg,#302b63,#0f0c29)", border: "2px solid #ffffff22", borderRadius: 24, padding: "24px", marginBottom: 16, textAlign: "center" }}>
        <div style={{ fontSize: 52 }}>{playerData.avatar || "🦁"}</div>
        <div style={{ fontSize: 26, fontWeight: 900, marginTop: 6 }}>{playerName}</div>
        <div style={{ fontSize: 13, opacity: 0.55, marginTop: 2 }}>Jugador MathQuest 70</div>

        {/* Global progress */}
        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5, opacity: 0.8 }}>
            <span>Progreso total</span>
            <span style={{ fontWeight: 900, color: "#FFD700" }}>{totalPoints} / 70 ⭐</span>
          </div>
          <div style={{ background: "#ffffff22", borderRadius: 999, height: 12, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${progressPct}%`, background: "linear-gradient(90deg,#4ECDC4,#FFD700)", borderRadius: 999, transition: "width 0.5s" }} />
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: "flex", justifyContent: "space-around", marginTop: 18 }}>
          {[["📅", "Días jugados", totalDaysPlayed], ["📊", "Nota media", avg], ["🏆", "Quest", totalPoints >= 70 ? "¡Completa!" : `${totalPoints}/70`]].map(([icon, label, val]) => (
            <div key={label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 22 }}>{icon}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: "#FFD700" }}>{val}</div>
              <div style={{ fontSize: 11, opacity: 0.5, marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly chart */}
      <div style={{ background: "linear-gradient(135deg,#302b63,#0f0c29)", border: "2px solid #ffffff22", borderRadius: 24, padding: "20px" }}>
        <div style={{ fontSize: 15, fontWeight: 900, marginBottom: 14, opacity: 0.8 }}>📆 Últimos 7 días</div>
        <div style={{ display: "flex", gap: 6, alignItems: "flex-end", justifyContent: "space-between" }}>
          {last7.map((dateStr) => {
            const d = new Date(dateStr + "T12:00:00");
            const label = DAY_LABELS[d.getDay()];
            const score = history[dateStr] !== undefined ? history[dateStr] : null;
            const isToday = dateStr === todayKey();
            const barH = score !== null ? Math.max(score * 10, 8) : 0;
            const col = scoreColor(score);
            return (
              <div key={dateStr} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                {/* Emoji */}
                <div style={{ fontSize: 14 }}>{scoreEmoji(score)}</div>
                {/* Score label */}
                <div style={{ fontSize: 11, fontWeight: 900, color: score !== null ? col : "#ffffff33" }}>
                  {score !== null ? `${score}/10` : ""}
                </div>
                {/* Bar */}
                <div style={{ width: "100%", background: "#ffffff11", borderRadius: 8, height: 80, display: "flex", alignItems: "flex-end", overflow: "hidden" }}>
                  <div style={{
                    width: "100%", height: `${barH}%`, minHeight: score !== null ? 6 : 0,
                    background: col, borderRadius: 8,
                    transition: "height 0.6s ease",
                    boxShadow: score !== null ? `0 0 8px ${col}88` : "none",
                  }} />
                </div>
                {/* Day label */}
                <div style={{
                  fontSize: 11, fontWeight: 900,
                  color: isToday ? "#FFD700" : "#ffffff66",
                  borderBottom: isToday ? "2px solid #FFD700" : "none",
                  paddingBottom: 2,
                }}>{label}{isToday ? " ★" : ""}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reset */}
      <button onClick={onReset} style={{
        marginTop: 20, width: "100%", background: "none",
        border: "1px solid #FF6B6B44", borderRadius: 12, color: "#FF6B6B88",
        fontSize: 12, cursor: "pointer", fontFamily: "inherit", padding: "10px",
      }}>🗑 Reiniciar progreso de {playerName}</button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// LOGIN SCREEN
// ─────────────────────────────────────────────────────────────
function LoginScreen({ onLogin, existingPlayers }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  function handleSelect(n) { onLogin(n); }

  function handleNew() {
    const trimmed = name.trim();
    if (!trimmed) { setError("Escribe tu nombre primero 👆"); return; }
    if (trimmed.length < 2) { setError("El nombre debe tener al menos 2 letras"); return; }
    onLogin(trimmed);
  }

  return (
    <div style={{ width: "100%", maxWidth: 380, animation: "fadeIn 0.4s ease" }}>
      {/* Logo */}
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{ fontSize: 56 }}>🌟</div>
        <div style={{ fontSize: 36, fontWeight: 900, background: "linear-gradient(90deg,#FFD700,#FF6B6B)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          MathQuest 70
        </div>
        <div style={{ fontSize: 14, opacity: 0.6, marginTop: 4 }}>¿Quién va a jugar hoy?</div>
      </div>

      {/* Existing players */}
      {existingPlayers.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 13, opacity: 0.6, marginBottom: 10, textAlign: "center" }}>Elige tu perfil</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {existingPlayers.map(({ name: pName, data }) => {
              const tp = data.totalPoints || 0;
              const today = todayKey();
              const todayScore = data.history?.[today];
              return (
                <button key={pName} onClick={() => handleSelect(pName)}
                  style={{
                    background: "linear-gradient(135deg,#302b63,#1a1a4e)",
                    border: "2px solid #ffffff22", borderRadius: 18,
                    padding: "14px 18px", cursor: "pointer", color: "#fff",
                    fontFamily: "inherit", display: "flex", alignItems: "center", gap: 14,
                    transition: "border-color 0.2s, transform 0.1s",
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "#FFD70066"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = "#ffffff22"}
                  onMouseDown={e => e.currentTarget.style.transform = "scale(0.98)"}
                  onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
                >
                  <div style={{ fontSize: 36 }}>{data.avatar || "🦁"}</div>
                  <div style={{ textAlign: "left" }}>
                    <div style={{ fontSize: 18, fontWeight: 900 }}>{pName}</div>
                    <div style={{ fontSize: 12, opacity: 0.6, marginTop: 2 }}>
                      {tp}/70 ⭐ &nbsp;•&nbsp;
                      {todayScore !== undefined ? `Hoy: ${todayScore}/10` : "Hoy: sin jugar"}
                    </div>
                  </div>
                  <div style={{ marginLeft: "auto", fontSize: 20, opacity: 0.4 }}>›</div>
                </button>
              );
            })}
          </div>
          <div style={{ textAlign: "center", fontSize: 13, opacity: 0.4, margin: "20px 0 12px" }}>— o crea un perfil nuevo —</div>
        </div>
      )}

      {/* New player */}
      <div style={{ background: "linear-gradient(135deg,#302b63,#0f0c29)", border: "2px solid #ffffff22", borderRadius: 20, padding: "20px" }}>
        <div style={{ fontSize: 14, opacity: 0.7, marginBottom: 10 }}>👤 Nuevo jugador</div>
        <input
          type="text"
          value={name}
          onChange={e => { setName(e.target.value); setError(""); }}
          onKeyDown={e => e.key === "Enter" && handleNew()}
          placeholder="Escribe tu nombre..."
          maxLength={20}
          style={{
            width: "100%", padding: "14px 16px", borderRadius: 14,
            border: "2px solid #ffffff33", background: "#ffffff11",
            color: "#fff", fontSize: 18, fontFamily: "inherit", fontWeight: 700,
            outline: "none", marginBottom: 8,
          }}
        />
        {error && <div style={{ color: "#FF6B6B", fontSize: 13, marginBottom: 8 }}>{error}</div>}
        <button onClick={handleNew}
          style={{
            width: "100%", padding: "14px", border: "none", borderRadius: 14,
            fontSize: 18, fontWeight: 900, fontFamily: "inherit", cursor: "pointer",
            background: name.trim() ? "linear-gradient(135deg,#4ECDC4,#45B7D1)" : "#ffffff22",
            color: name.trim() ? "#1a1a2e" : "#ffffff44",
          }}
        >🚀 ¡Empezar!</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// AVATAR PICKER (shown on first login)
// ─────────────────────────────────────────────────────────────
function AvatarPicker({ name, onPick }) {
  const [selected, setSelected] = useState(AVATARS[0]);
  return (
    <div style={{ width: "100%", maxWidth: 380, textAlign: "center", animation: "fadeIn 0.3s ease" }}>
      <div style={{ fontSize: 48 }}>{selected}</div>
      <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>¡Hola, {name}!</div>
      <div style={{ fontSize: 14, opacity: 0.6, marginTop: 4, marginBottom: 24 }}>Elige tu avatar</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 10, marginBottom: 24 }}>
        {AVATARS.map(a => (
          <button key={a} onClick={() => setSelected(a)}
            style={{
              fontSize: 32, background: selected === a ? "#FFD70033" : "transparent",
              border: selected === a ? "2px solid #FFD700" : "2px solid #ffffff22",
              borderRadius: 14, padding: "10px", cursor: "pointer",
              transition: "border-color 0.2s, background 0.2s",
            }}
          >{a}</button>
        ))}
      </div>
      <button onClick={() => onPick(selected)}
        style={{
          width: "100%", padding: "16px", border: "none", borderRadius: 16,
          fontSize: 20, fontWeight: 900, fontFamily: "inherit", cursor: "pointer",
          background: "linear-gradient(135deg,#FFD700,#FFA500)", color: "#1a1a2e",
        }}
      >¡Este es el mío! ✨</button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// GAME SCREEN
// ─────────────────────────────────────────────────────────────
function GameScreen({ playerData, playerName, onUpdateData, onProfile, onLogout }) {
  const today = todayKey();
  const history = playerData.history || {};
  const totalPoints = playerData.totalPoints || 0;

  const todayHistory = history[today];
  const missionDone = todayHistory !== undefined;
  const questComplete = totalPoints >= 70;

  // Today's in-progress state (not yet saved to history)
  const [score, setScore] = useState(0);    // correct today
  const [asked, setAsked] = useState(0);    // attempted today

  const [question, setQuestion] = useState(newQuestion);
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [confetti, setConfetti] = useState(false);
  const [shake, setShake] = useState(false);
  const [answered, setAnswered] = useState(false);

  const progressPct = (totalPoints / 70) * 100;
  const scoreColor = score >= 8 ? "#FFD700" : score >= 5 ? "#4ECDC4" : "#FF6B6B";

  function handlePress(d) { if (!answered) setInput(p => p.length < 3 ? p + d : p); }
  function handleDelete() { if (!answered) setInput(p => p.slice(0, -1)); }

  function handleSubmit() {
    if (answered || !input) return;
    setAnswered(true);
    const userAnswer = parseInt(input, 10);
    const newAsked = asked + 1;

    if (userAnswer === question.correct) {
      const newScore = score + 1;
      const newTotal = Math.min(totalPoints + 1, 70);
      setScore(newScore);
      setAsked(newAsked);
      setFeedback("correct");
      setConfetti(true);

      // Save to playerData if this was the 10th question
      if (newAsked === 10) {
        const newHistory = { ...history, [today]: newScore };
        onUpdateData({ ...playerData, totalPoints: newTotal, history: newHistory });
      } else {
        onUpdateData({ ...playerData, totalPoints: newTotal });
      }

      setTimeout(() => setConfetti(false), 1400);
      setTimeout(() => {
        setFeedback(null); setAnswered(false); setInput(""); setQuestion(newQuestion());
      }, 1600);
    } else {
      setAsked(newAsked);
      setFeedback("wrong");
      setShake(true);

      if (newAsked === 10) {
        const newHistory = { ...history, [today]: score };
        onUpdateData({ ...playerData, history: newHistory });
      }

      setTimeout(() => setShake(false), 600);
      setTimeout(() => {
        setFeedback(null); setAnswered(false); setInput(""); setQuestion(newQuestion());
      }, 2200);
    }
  }

  const finalScore = missionDone ? todayHistory : score;
  const finalScoreColor = finalScore >= 8 ? "#FFD700" : finalScore >= 5 ? "#4ECDC4" : "#FF6B6B";

  return (
    <div style={{ width: "100%", maxWidth: 400 }}>
      <Confetti active={confetti} />

      {/* Top bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <button onClick={onLogout} style={{ background: "none", border: "1px solid #ffffff22", borderRadius: 10, color: "#ffffff66", fontSize: 12, fontFamily: "inherit", padding: "6px 12px", cursor: "pointer" }}>
          ← Salir
        </button>
        <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: -1, background: "linear-gradient(90deg,#FFD700,#FF6B6B)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          MathQuest 70
        </div>
        <button onClick={onProfile}
          style={{ background: "none", border: "1px solid #ffffff22", borderRadius: 10, color: "#fff", fontSize: 20, padding: "4px 10px", cursor: "pointer" }}>
          {playerData.avatar || "🦁"}
        </button>
      </div>

      {/* Player + progress */}
      <div style={{ background: "linear-gradient(135deg,#302b63,#0f0c29)", border: "2px solid #ffffff22", borderRadius: 20, padding: "14px 18px", marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <span style={{ fontSize: 15, fontWeight: 900 }}>{playerData.avatar} {playerName}</span>
          <span style={{ fontSize: 13, fontWeight: 900, color: "#FFD700" }}>{totalPoints} / 70 ⭐</span>
        </div>
        <div style={{ background: "#ffffff22", borderRadius: 999, height: 10, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${progressPct}%`, background: "linear-gradient(90deg,#4ECDC4,#FFD700)", borderRadius: 999, transition: "width 0.5s" }} />
        </div>
      </div>

      {/* Daily dots */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
        <div style={{ display: "flex", gap: 5 }}>
          {Array.from({ length: 10 }, (_, i) => {
            const done = i < asked;
            const correct = i < score;
            return (
              <div key={i} style={{
                width: 20, height: 20, borderRadius: "50%",
                background: !done ? "#ffffff22" : correct ? "linear-gradient(135deg,#FFD700,#FF6B6B)" : "transparent",
                border: done && !correct ? "2px solid #FF6B6B88" : "none",
                boxShadow: correct ? "0 0 6px #FFD70099" : "none",
                transition: "background 0.3s",
              }} />
            );
          })}
        </div>
        {asked > 0 && <div style={{ fontSize: 13, fontWeight: 900, color: scoreColor }}>{score}/{asked}</div>}
      </div>

      {/* ── QUEST COMPLETE ── */}
      {questComplete ? (
        <div style={{ textAlign: "center", background: "#FFD70022", border: "2px solid #FFD700", borderRadius: 24, padding: "28px 20px" }}>
          <div style={{ fontSize: 56 }}>🏆</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#FFD700" }}>¡QUEST COMPLETA!</div>
          <div style={{ marginTop: 8, fontSize: 15, opacity: 0.85 }}>¡70 puntos! Eres un campeón 🌟</div>
          <button onClick={onProfile} style={{ marginTop: 16, cursor: "pointer", border: "none", borderRadius: 14, padding: "12px 24px", fontSize: 16, fontWeight: 900, fontFamily: "inherit", background: "linear-gradient(90deg,#4ECDC4,#45B7D1)", color: "#1a1a2e" }}>
            Ver mi perfil 📊
          </button>
        </div>

      ) : missionDone ? (
        /* ── MISSION DONE ── */
        <div style={{ textAlign: "center", animation: "fadeIn 0.5s ease", background: "#4ECDC422", border: "2px solid #4ECDC4", borderRadius: 24, padding: "28px 20px" }}>
          <div style={{ fontSize: 52 }}>🌙</div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#4ECDC4" }}>¡Misión Cumplida!</div>
          <div style={{ marginTop: 12, fontSize: 18, fontWeight: 900 }}>
            Nota de hoy: <span style={{ color: finalScoreColor, fontSize: 34 }}>{finalScore}/10</span>
          </div>
          <div style={{ marginTop: 8, fontSize: 14, opacity: 0.8 }}>
            {finalScore === 10 ? "¡Perfecto absoluto! 🎉" : finalScore >= 7 ? "¡Muy bien! 💪" : "¡Mañana lo harás mejor! 😊"}
          </div>
          <button onClick={onProfile} style={{ marginTop: 16, cursor: "pointer", border: "none", borderRadius: 14, padding: "12px 24px", fontSize: 15, fontWeight: 900, fontFamily: "inherit", background: "linear-gradient(90deg,#302b63,#1a1a4e)", color: "#fff", border: "1px solid #ffffff33" }}>
            Ver progreso semanal 📆
          </button>
        </div>

      ) : (
        /* ── GAME ── */
        <div style={{ animation: "fadeIn 0.3s ease" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, opacity: 0.55, marginBottom: 8 }}>
            <span>Pregunta {asked + 1} de 10</span>
            <span>✅ {score} correctas</span>
          </div>

          {/* Equation */}
          <div style={{
            background: "linear-gradient(135deg,#302b63,#0f0c29)", border: "2px solid #ffffff22",
            borderRadius: 24, padding: "24px", textAlign: "center", marginBottom: 16,
            animation: shake ? "shake 0.5s ease" : feedback === "correct" ? "pop 0.4s ease" : "none",
          }}>
            {!feedback && (<>
              <div style={{ fontSize: 14, opacity: 0.5, marginBottom: 2 }}>¿Cuánto es?</div>
              <div style={{ fontSize: 60, fontWeight: 900, letterSpacing: -2 }}>{question.a} × {question.b}</div>
              <div style={{ fontSize: 16, marginTop: 4, opacity: 0.35 }}>= ?</div>
            </>)}
            {feedback === "correct" && <div style={{ fontSize: 40 }}>🌟<br /><span style={{ fontSize: 18, color: "#4ECDC4" }}>¡Correcto! +1 punto</span></div>}
            {feedback === "wrong" && (<div>
              <div style={{ fontSize: 32 }}>😅</div>
              <div style={{ fontSize: 15, color: "#FF6B6B", marginTop: 4 }}>¡Casi! La respuesta era</div>
              <div style={{ fontSize: 48, fontWeight: 900, color: "#FFD700" }}>{question.correct}</div>
              <div style={{ fontSize: 12, opacity: 0.6, marginTop: 4 }}>¡Tú puedes! 💪</div>
            </div>)}
          </div>

          {!feedback && <NumPad input={input} onPress={handlePress} onDelete={handleDelete} onSubmit={handleSubmit} disabled={answered} />}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// ROOT APP
// ─────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("loading"); // loading | login | avatar | game | profile
  const [players, setPlayers] = useState({});       // { name: playerData }
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [isNewPlayer, setIsNewPlayer] = useState(false);

  // ── Load all players on mount ──
  useEffect(() => {
    (async () => {
      try {
        const listRes = await window.storage.get(playersListKey);
        if (listRes) {
          const names = JSON.parse(listRes.value);
          const loaded = {};
          for (const name of names) {
            try {
              const r = await window.storage.get(playerKey(name));
              if (r) loaded[name] = JSON.parse(r.value);
            } catch (_) {}
          }
          setPlayers(loaded);
        }
      } catch (_) {}
      setScreen("login");
    })();
  }, []);

  // ── Persist a single player ──
  const persistPlayer = useCallback(async (name, data) => {
    try {
      await window.storage.set(playerKey(name), JSON.stringify(data));
    } catch (_) {}
  }, []);

  // ── Persist players list ──
  const persistList = useCallback(async (names) => {
    try {
      await window.storage.set(playersListKey, JSON.stringify(names));
    } catch (_) {}
  }, []);

  function handleLogin(name) {
    const existing = players[name];
    if (existing) {
      setCurrentPlayer(name);
      setIsNewPlayer(false);
      setScreen("game");
    } else {
      setCurrentPlayer(name);
      setIsNewPlayer(true);
      setScreen("avatar");
    }
  }

  function handleAvatarPick(avatar) {
    const newData = { totalPoints: 0, history: {}, avatar };
    const newPlayers = { ...players, [currentPlayer]: newData };
    setPlayers(newPlayers);
    persistPlayer(currentPlayer, newData);
    persistList(Object.keys(newPlayers));
    setIsNewPlayer(false);
    setScreen("game");
  }

  function handleUpdateData(newData) {
    const newPlayers = { ...players, [currentPlayer]: newData };
    setPlayers(newPlayers);
    persistPlayer(currentPlayer, newData);
  }

  function handleReset() {
    const fresh = { totalPoints: 0, history: {}, avatar: players[currentPlayer]?.avatar || "🦁" };
    handleUpdateData(fresh);
    setScreen("game");
  }

  function handleLogout() {
    setCurrentPlayer(null);
    setScreen("login");
  }

  const existingPlayers = Object.entries(players).map(([name, data]) => ({ name, data }));
  const currentData = currentPlayer ? players[currentPlayer] : null;

  const shell = (children) => (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #0f0c29, #302b63, #24243e)",
      display: "flex", flexDirection: "column", alignItems: "center",
      padding: "20px 16px 40px",
      fontFamily: "'Nunito', 'Comic Sans MS', cursive",
      color: "#fff", userSelect: "none",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@700;900&display=swap');
        * { box-sizing: border-box; }
        @keyframes pop { 0%{transform:scale(1)} 50%{transform:scale(1.18)} 100%{transform:scale(1)} }
        @keyframes shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-14px)} 75%{transform:translateX(14px)} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        input::placeholder { color: #ffffff44; }
        input:focus { border-color: #FFD70066 !important; }
      `}</style>
      {children}
    </div>
  );

  if (screen === "loading") return shell(
    <div style={{ marginTop: "40vh", fontSize: 32, color: "#FFD700" }}>🌟 Cargando...</div>
  );

  if (screen === "login") return shell(
    <LoginScreen onLogin={handleLogin} existingPlayers={existingPlayers} />
  );

  if (screen === "avatar") return shell(
    <AvatarPicker name={currentPlayer} onPick={handleAvatarPick} />
  );

  if (screen === "game" && currentData) return shell(
    <GameScreen
      playerData={currentData}
      playerName={currentPlayer}
      onUpdateData={handleUpdateData}
      onProfile={() => setScreen("profile")}
      onLogout={handleLogout}
    />
  );

  if (screen === "profile" && currentData) return shell(
    <ProfileScreen
      playerData={currentData}
      playerName={currentPlayer}
      onBack={() => setScreen("game")}
      onReset={handleReset}
    />
  );

  return shell(<div>Error: pantalla desconocida</div>);
}
