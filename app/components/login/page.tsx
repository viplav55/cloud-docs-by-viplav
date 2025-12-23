"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { login, UserRole } from "../../lib/features/authSlice";

const MOCK_USERS = [
  {
    email: "admin@gmail.com",
    password: "123",
    role: "owner",
    name: "Owner Admin",
  },
  {
    email: "editor@gmail.com",
    password: "123",
    role: "editor",
    name: "John Editor",
  },
  {
    email: "viewer@gmail.com",
    password: "123",
    role: "viewer",
    name: "Jane Viewer",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useDispatch();

  const [email, setEmail] = useState("admin@gmail.com");
  const [password, setPassword] = useState("123");
  const [error, setError] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();

    const user = MOCK_USERS.find(
      (u) =>
        u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );

    if (user) {
      dispatch(
        login({
          email: user.email,
          name: user.name,
          role: user.role as UserRole,
        })
      );
      router.push("/drive");
    } else {
      setError("Invalid email or password");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f172a]">
      <form
        onSubmit={handleLogin}
        className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md"
      >
        <h1 className="text-2xl font-bold text-center mb-2 text-[#0f172a]">
          Login to Drive
        </h1>
        <p className="text-center text-gray-500 mb-6 text-sm">
          Try: admin@gmail.com, editor@gmail.com, or viewer@gmail.com (pass:
          123)
        </p>

        {error && (
          <p className="text-red-500 text-sm mb-4 text-center">{error}</p>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1 text-[#0f172a]">
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-gray-300 rounded-lg text-black px-3 py-2
                       focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
            required
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium mb-1 text-[#0f172a]">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-gray-300 rounded-lg text-black px-3 py-2
                       focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
            required
          />
        </div>

        <button
          type="submit"
          className="w-full bg-[#3b82f6] text-white py-2 rounded-lg
                     hover:opacity-90 transition font-medium"
        >
          Login
        </button>
      </form>
    </div>
  );
}
