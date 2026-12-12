import { useState } from "react";
import { ArrowRight, CheckCircle2, LockKeyhole, ShieldCheck } from "lucide-react";

import { createPracticeApi, PracticeApiError } from "../lib/api";

export default function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("advocate@example.com");
  const [name, setName] = useState("Mangesh Kokane");
  const [password, setPassword] = useState("ChangeMe123!ChangeMe");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    setMessage(null);
    const api = createPracticeApi();
    try {
      const result = mode === "login" ? await api.login(email, password) : await api.register({ email, full_name: name, password, workspace_name: "Kokane Associates" });
      setMessage(`Signed in as ${result.user.full_name}. Opening the practice workspace…`);
      window.setTimeout(() => { window.location.href = "/"; }, 350);
    } catch (error) {
      setMessage(error instanceof PracticeApiError ? error.detail : "The API is not reachable. Start the backend first.");
    } finally {
      setLoading(false);
    }
  };

  return <main className="auth-screen"><section className="auth-card"><div className="auth-mark">K</div><span className="eyebrow">KOKANE PRACTICE OS</span><h1>{mode === "login" ? "Welcome back." : "Create the private workspace."}</h1><p>Secure access for the advocate, associates, and office team.</p><div className="auth-trust"><span><LockKeyhole size={14} /> Private by default</span><span><ShieldCheck size={14} /> Role-aware access</span></div>{mode === "register" && <label><span>Full name</span><input value={name} onChange={(event) => setName(event.target.value)} /></label>}<label><span>Email</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label><span>Password</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label><button className="primary-button auth-submit" disabled={loading} onClick={submit}>{loading ? "Working…" : mode === "login" ? "Sign in" : "Create account"}<ArrowRight size={16} /></button>{message && <div className="auth-message"><CheckCircle2 size={15} />{message}</div>}<button className="auth-switch" onClick={() => { setMode(mode === "login" ? "register" : "login"); setMessage(null); }}>{mode === "login" ? "Need a workspace? Create an account" : "Already have an account? Sign in"}</button></section></main>;
}
