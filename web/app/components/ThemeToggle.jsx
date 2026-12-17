"use client";
import { useEffect, useState } from "react";

export default function ThemeToggle() {
  // Initialize state safely for Next.js (avoids the useEffect error)
  const [dark, setDark] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("theme") === "dark";
    }
    return false;
  });

  // This effect just syncs the HTML class whenever 'dark' changes
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  function toggle() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("theme", next ? "dark" : "light");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle dark mode"
      style={{
        position: "fixed", 
        bottom: "1rem", 
        right: "1rem", 
        zIndex: 9999,
        padding: "0.5rem 0.75rem", 
        borderRadius: "999px", 
        cursor: "pointer",
        border: "1px solid #ccc", 
        background: dark ? "#2a2a2a" : "#fff",
        color: dark ? "#fff" : "#000",
        fontSize: "1rem",
      }}
    >
      {dark ? "☀️ Light" : "🌙 Dark"}
    </button>
  );
}