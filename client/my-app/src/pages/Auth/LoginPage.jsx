import React, { useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom"; // use react-router for navigation

export default function LoginPage() {
  const [form, setForm] = useState({
    usernameOrEmail: "",
    password: "",
  });
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  const appKey = import.meta.env.VITE_APP_API_KEY;

  async function submit(e) {
    e.preventDefault();
    try {
      const res = await axios.post(`${apiBase}/auth/signin`, form, {
        headers: { "x-api-key": appKey },
      });
      const token = res.data.token;
      localStorage.setItem("token", token);
      window.location.href = "/";
    } catch (err) {
      alert(err.response?.data?.error || "Login error");
    }
  }

  return (
    <form
      onSubmit={submit}
      className="max-w-md mx-auto bg-slate-900 p-6 rounded"
    >
      <h2 className="text-2xl mb-4">Sign In</h2>
      <input
        placeholder="Email or Username"
        value={form.usernameOrEmail}
        onChange={(e) => setForm({ ...form, usernameOrEmail: e.target.value })}
        className="w-full mb-3 p-2 bg-slate-800 rounded"
      />
      <input
        type="password"
        placeholder="Password"
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
        className="w-full mb-3 p-2 bg-slate-800 rounded"
      />
      <button className="w-full py-2 bg-purple-600 rounded">Log in</button>

      <div className="mt-4 text-center">
        <p className="text-gray-400">
          Don’t have an account?{" "}
          <Link to="/signup" className="underline text-purple-400">
            Sign up
          </Link>
        </p>
      </div>

      <div className="mt-2 text-center">
        <a className="underline" href={`${apiBase}/auth/google`}>
          Sign in with Google
        </a>
      </div>
    </form>
  );
}
