import { useEffect, useState } from "react";
import PracticeApp from "./components/PracticeApp";
import AuthScreen from "./components/AuthScreen";

export default function App() {
  const [route, setRoute] = useState(() => {
    if (typeof window === "undefined") return "app";
    return window.location.pathname.includes("login") ? "login" : "app";
  });

  useEffect(() => {
    const handlePop = () => {
      setRoute(window.location.pathname.includes("login") ? "login" : "app");
    };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, []);

  return route === "login" ? <AuthScreen /> : <PracticeApp />;
}
