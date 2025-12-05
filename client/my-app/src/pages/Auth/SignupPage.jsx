import React, { useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

export default function SignupPage() {
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
  });
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  const appKey = import.meta.env.VITE_APP_API_KEY;

  async function submit(e) {
    e.preventDefault();
    try {
      const res = await axios.post(`${apiBase}/auth/signup`, form, {
        headers: { "x-api-key": appKey },
      });
      const token = res.data.token;
      localStorage.setItem("token", token);
      window.location.href = "/";
    } catch (err) {
      alert(err.response?.data?.error || "Signup error");
    }
  }

  return (
    <form
      onSubmit={submit}
      className="max-w-md mx-auto bg-slate-900 p-6 rounded"
    >
      <h2 className="text-2xl mb-4">Sign Up</h2>
      <input
        placeholder="Name"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        className="w-full mb-3 p-2 bg-slate-800 rounded"
      />
      <input
        placeholder="Username"
        value={form.username}
        onChange={(e) => setForm({ ...form, username: e.target.value })}
        className="w-full mb-3 p-2 bg-slate-800 rounded"
      />
      <input
        placeholder="Email"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className="w-full mb-3 p-2 bg-slate-800 rounded"
      />
      <input
        type="password"
        placeholder="Password"
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
        className="w-full mb-3 p-2 bg-slate-800 rounded"
      />
      <button className="w-full py-2 bg-purple-600 rounded">
        Create account
      </button>

      <div className="mt-4 text-center">
        <p className="text-gray-400">
          Do have an account?{" "}
          <Link to="/login" className="underline text-purple-400">
            Sign In
          </Link>
        </p>
      </div>

      <div className="mt-4 text-center">
        <a className="underline" href={`${apiBase}/auth/google`}>
          Sign up with Google
        </a>
      </div>
    </form>
  );
}
