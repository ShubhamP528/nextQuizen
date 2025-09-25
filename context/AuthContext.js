"use client";

import { createContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = () => {
      try {
        const token = localStorage.getItem("token");
        if (token) {
          const userData = JSON.parse(atob(token.split(".")[1]));

          // Check if token is expired
          if (userData.exp && userData.exp * 1000 < Date.now()) {
            localStorage.removeItem("token");
            setUser(null);
          } else {
            setUser({ id: userData.id, username: userData.username });
          }
        }
      } catch (error) {
        console.error("Error parsing token:", error);
        localStorage.removeItem("token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = (token, redirectTo = "/") => {
    try {
      localStorage.setItem("token", token);
      const userData = JSON.parse(atob(token.split(".")[1]));
      setUser({ id: userData.id, username: userData.username });
      router.push(redirectTo);
    } catch (error) {
      console.error("Error during login:", error);
      localStorage.removeItem("token");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
