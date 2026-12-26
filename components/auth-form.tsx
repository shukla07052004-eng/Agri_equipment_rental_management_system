"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type AccountRole = "farmer" | "admin" | "owner" | "worker" | "staff";

export function AuthForm({ mode, selectedRole = "farmer" }: { mode: "login" | "register"; selectedRole?: AccountRole | null }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const router = useRouter();
  const register = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError("");

    // Collect all form input values
    const data = Object.fromEntries(
      new FormData(event.currentTarget).entries()
    );
      if (register && selectedRole) data.role = selectedRole;

    try {
      // Send form data to the login or register API
      const response = await fetch(
        `/api/auth/${register ? "register" : "login"}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        }
      );

      const result = await response.json();

      // Handle API errors
      if (!response.ok) {
        setError(result.error ?? "Could not sign in.");
        setBusy(false);
        return;
      }

      // Redirect after successful authentication
      const role = result.role as AccountRole | undefined;
      const dashboard = role === "admin" || role === "owner"
        ? "/dashboard/admin"
        : role === "staff" || role === "worker"
          ? "/dashboard/worker"
          : "/dashboard/farmer";
      router.push(dashboard);
      router.refresh();

    } catch {
      setError("The server could not be reached. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit}>

      {/* Full name – only required during registration */}
      {register && (
        <label>
          Full name
          <input
            name="fullName"
            placeholder="Your name"
            required
            autoComplete="name"
          />
        </label>
      )}

      {register && <input type="hidden" name="role" value={selectedRole ?? "farmer"} />}

      {/* Email address */}
      <label>
        Email address
        <input
          name="email"
          type="email"
          placeholder="you@farm.com"
          required
          autoComplete="email"
        />
      </label>

      {/* Additional farmer details – registration only */}
      {register && (
        <>
          <label>
            Phone number
            <input
              name="phone"
              placeholder="+91 98765 43210"
              autoComplete="tel"
            required
            />
          </label>

          <div className="auth-split">
            <label>
              Village
              <input
                name="village"
                placeholder="Village"
              />
            </label>

            <label>
              Farm / business name
              <input
                name="farmName"
                placeholder="Your farm or business"
              />
            </label>
          </div>
        </>
      )}

      {/* Password */}
      <label>
        Password
        <input
          name="password"
          type="password"
          placeholder={
            register
              ? "9+ characters, mixed case & symbol"
              : "Enter your password"
          }
          required
          autoComplete={
            register ? "new-password" : "current-password"
          }
          minLength={register ? 9 : 1}
        />
      </label>

      {/* Display error message */}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {/* Submit button */}
      <button
        className="button button-primary auth-submit"
        disabled={busy}
      >
        {busy
          ? "Please wait…"
          : register
            ? `Create ${selectedRole ?? "farmer"} account`
            : "Sign in"}

        <span>→</span>
      </button>

    </form>
  );
}
