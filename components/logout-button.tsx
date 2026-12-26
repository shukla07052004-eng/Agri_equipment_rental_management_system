
"use client";

import { useRouter } from "next/navigation";

export function LogoutButton() {

  // 1. Initialize Next.js router
  const router = useRouter();


  // 2. Render Logout Button
  return (

    <button
      className="logout-button"
      aria-label="Sign out"

      // 3. Handle logout click
      onClick={async () => {

        // Send POST request to logout API
        await fetch("/api/auth/logout", {
          method: "POST",
        });

        // Redirect user to login page
        router.push("/sign-in");

        // Refresh current route
        router.refresh();

      }}
    >
      ↗
    </button>

  );
}
