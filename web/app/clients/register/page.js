"use client";

import { useState } from "react";
import Link from "next/link";

export default function ClientRegistrationPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setIsLoading(true);
    setError("");
    setSuccess("");

    const formData = new FormData(event.currentTarget);
    const client = {
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      password: formData.get("password"),
    };

    try {
      const response = await fetch("/api/clients/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(client),
      });

      const result = await response.json();
      if (response.status === 409) {
        setError(typeof result.error === "string" ? result.error : "A client with this email is already registered.");
        return;
      }
      if (!response.ok) {
        const message = typeof result.error === "string" ? result.error : result.error?.message;
        setError(message || "Unable to register client.");
        return;
      }

      setSuccess("Client registered successfully.");
      form.reset();
    } catch (requestError) {
      console.error("Client registration failed:", requestError);
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">REMITTANCE TRACKER</p>
          <h1>Client Registration</h1>
          <p className="subtitle">Register a client with their contact details.</p>
        </div>
        <Link href="/" className="button">Home</Link>
      </header>

      {error && <p className="notice" role="alert">{error}</p>}
      {success && <p className="notice" role="status">{success}</p>}

      <form onSubmit={handleSubmit} className="detail-card" style={{ maxWidth: "500px" }}>
        <div style={{ marginBottom: "1rem" }}>
          <label htmlFor="name" style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Name</label>
          <input id="name" name="name" type="text" autoComplete="name" required maxLength={120} className="input-field" style={{ width: "100%", padding: "0.5rem" }} />
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <label htmlFor="email" style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="input-field" style={{ width: "100%", padding: "0.5rem" }} />
        </div>

        <div style={{ marginBottom: "1.5rem" }}>
          <label htmlFor="phone" style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Phone</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" required maxLength={40} className="input-field" style={{ width: "100%", padding: "0.5rem" }} />
        </div>

        <div style={{ marginBottom: "1.5rem" }}>
          <label htmlFor="password" style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="input-field" style={{ width: "100%", padding: "0.5rem" }} />
        </div>

        <button type="submit" disabled={isLoading} className="button button-primary" style={{ width: "100%" }}>
          {isLoading ? "Registering..." : "Register Client"}
        </button>
      </form>
    </main>
  );
}
