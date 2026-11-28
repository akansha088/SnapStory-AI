
import { useState } from "react";
import { supabase } from "./supabase";

function Auth({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleAuth = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (isLogin) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        onLogin(data.user);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });

        if (error) throw error;

        if (data.session) {
          onLogin(data.user);
        } else {
          setMessage("Account created! Please check your email to confirm your account.");
        }
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#faf8f3] px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#eadfd2] bg-white p-8 shadow-sm sm:p-10">

        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#d98255] text-2xl text-white">
            S
          </div>

          <h1 className="mt-5 font-serif text-3xl">
            {isLogin ? "Welcome back." : "Create your account."}
          </h1>

          <p className="mt-3 text-sm text-[#777168]">
            {isLogin
              ? "Sign in to continue creating beautiful stories."
              : "Join SnapStory AI and get 5 free generations."}
          </p>
        </div>

        <form onSubmit={handleAuth} className="mt-8 space-y-5">

          <div>
            <label className="mb-2 block text-sm font-medium">
              Email address
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#e4d6c8] bg-[#faf8f3] px-4 py-3 text-sm outline-none focus:border-[#d98255]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Password
            </label>

            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-[#e4d6c8] bg-[#faf8f3] px-4 py-3 text-sm outline-none focus:border-[#d98255]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#d98255] py-4 text-sm font-semibold text-white transition hover:bg-[#c76e43] disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : isLogin
              ? "Sign In"
              : "Create Account"}
          </button>

        </form>

        {message && (
          <p className="mt-5 rounded-xl bg-[#f4eee5] p-4 text-center text-sm text-[#a86643]">
            {message}
          </p>
        )}

        <p className="mt-7 text-center text-sm text-[#777168]">
          {isLogin ? "Don't have an account?" : "Already have an account?"}

          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setMessage("");
            }}
            className="ml-2 font-semibold text-[#d98255] hover:underline"
          >
            {isLogin ? "Sign Up" : "Sign In"}
          </button>
        </p>

      </div>
    </div>
  );
}

export default Auth;
