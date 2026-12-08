import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    try {
      const data = localStorage.getItem("user");

      // 🔥 handle invalid cases
      if (!data || data === "undefined") {
        localStorage.removeItem("user");
        return;
      }

      setUser(JSON.parse(data));

    } catch (err) {
      console.log("Invalid user data, clearing...");
      localStorage.removeItem("user");
    }
  }, []);

  const login = (data) => {
    try {
      localStorage.setItem("user", JSON.stringify(data));
      setUser(data);
    } catch (err) {
      console.log("Error saving user");
    }
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);