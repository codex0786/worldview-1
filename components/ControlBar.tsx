"use client";

interface Props {
  isDayNight: boolean;
  isFollowing: boolean;
  isPaused: boolean;
  onToggleDayNight: () => void;
  onFollowSelected: () => void;
  onResetView: () => void;
  onScreenshot: () => void;
  onPauseToggle: () => void;
}

export default function ControlBar({
  isDayNight, isFollowing, isPaused,
  onToggleDayNight, onFollowSelected, onResetView, onScreenshot, onPauseToggle,
}: Props) {
  const buttons = [
    {
      icon: isPaused ? "▶" : "⏸",
      label: isPaused ? "Resume" : "Pause",
      sublabel: "Space",
      onClick: onPauseToggle,
      active: isPaused,
      activeColor: "#ffb800",
      title: "Pause/resume data feeds",
    },
    {
      icon: "🎯",
      label: isFollowing ? "Unfollow" : "Follow",
      sublabel: "F",
      onClick: onFollowSelected,
      active: isFollowing,
      activeColor: "#00f5ff",
      title: "Follow selected entity (F)",
    },
    {
      icon: isDayNight ? "🌞" : "🌙",
      label: isDayNight ? "Day/Night" : "Static",
      sublabel: "T",
      onClick: onToggleDayNight,
      active: isDayNight,
      activeColor: "#ffb800",
      title: "Toggle real-time globe lighting (T)",
    },
    {
      icon: "🌍",
      label: "Reset",
      sublabel: "R",
      onClick: onResetView,
      active: false,
      activeColor: "#00ff88",
      title: "Reset globe view (R)",
    },
    {
      icon: "📸",
      label: "Screenshot",
      sublabel: "E",
      onClick: onScreenshot,
      active: false,
      activeColor: "#f472b6",
      title: "Save screenshot (E)",
    },
  ];

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5">
      <div className="flex items-center gap-1 glass-panel rounded-2xl px-2 py-1.5"
        style={{ border: "1px solid rgba(0,245,255,0.1)", boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}>
        {buttons.map((btn) => (
          <button
            key={btn.label}
            onClick={btn.onClick}
            title={btn.title}
            className="group flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all hover:bg-white/5 relative"
            style={{
              background: btn.active ? `${btn.activeColor}12` : "transparent",
              border: btn.active ? `1px solid ${btn.activeColor}40` : "1px solid transparent",
              boxShadow: btn.active ? `0 0 12px ${btn.activeColor}20` : "none",
            }}
          >
            <span className="text-base leading-none" style={{ filter: btn.active ? `drop-shadow(0 0 4px ${btn.activeColor})` : "none" }}>
              {btn.icon}
            </span>
            <span className="text-[7px] font-mono tracking-wider leading-none"
              style={{ color: btn.active ? btn.activeColor : "#475569" }}>
              {btn.label}
            </span>
            {/* Kbd hint on hover */}
            <div className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              <kbd className="text-[7px] font-mono text-slate-400 bg-black/80 px-1.5 py-0.5 rounded border border-white/10 whitespace-nowrap">
                {btn.sublabel}
              </kbd>
            </div>
          </button>
        ))}

        <div className="w-px h-6 bg-white/10 mx-1" />

        {/* Shortcut help */}
        <button
          className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all hover:bg-white/5"
          style={{ border: "1px solid transparent" }}
          title="Keyboard shortcuts (?)"
          onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "?" }))}
        >
          <span className="text-base leading-none text-slate-500 group-hover:text-slate-300">⌨</span>
          <span className="text-[7px] font-mono text-slate-600 tracking-wider">Shortcuts</span>
        </button>
      </div>
    </div>
  );
}
