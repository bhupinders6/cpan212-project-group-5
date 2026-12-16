"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ClientLoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const loginDetails = {
      email: formData.get("email"),
      password: formData.get("password"),
    };

    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/clients/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginDetails),
      });
      const result = await response.json();

      if (!response.ok) {
        let message = result.error;
        if (typeof message !== "string") {
          message = message?.message;
        }
        setError(message || "Unable to log in.");
        return;
      }

      form.reset();
      setSuccess(`Logged in successfully as ${result.name}.`);
      router.push("/budgets");
      router.refresh();
    } catch (requestError) {
      console.error("Client login failed:", requestError);
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/clients/logout", { method: "POST" });
      if (!response.ok) {
        setError("Unable to log out. Please try again.");
        return;
      }

      setSuccess("Logged out successfully.");
    } catch (requestError) {
      console.error("Client logout failed:", requestError);
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">REMITTANCE TRACKER</p>
          <h1>Client Login</h1>
        </div>
        <Link href="/" className="button">Home</Link>
      </header>

      {error && <p className="notice" role="alert">{error}</p>}
      {success && <p className="notice" role="status">{success}</p>}

      <form onSubmit={handleSubmit} className="detail-card" style={{ maxWidth: "500px" }}>
        <div style={{ marginBottom: "1rem" }}>
          <label htmlFor="email" style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            className="input-field"
            style={{ width: "100%", padding: "0.5rem" }}
          />
        </div>
        <div style={{ marginBottom: "1.5rem" }}>
          <label htmlFor="password" style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
            className="input-field"
            style={{ width: "100%", padding: "0.5rem" }}
          />
        </div>
        <button type="submit" disabled={isLoading || isLoggingOut} className="button button-primary" style={{ width: "100%" }}>
          {isLoading ? "Logging in..." : "Log In"}
        </button>
      </form>

      <button type="button" onClick={handleLogout} disabled={isLoading || isLoggingOut} className="button" style={{ marginTop: "1rem" }}>
        {isLoggingOut ? "Logging out..." : "Log Out"}
      </button>
    </main>
  );
}