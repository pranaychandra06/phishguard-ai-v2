import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";

import {
  loginUser,
  registerUser,
  getCurrentUser,
} from "../services/authService";

import {
  setAccessToken,
} from "../services/api";


const AuthContext = createContext(null);


export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);

  const [token, setToken] = useState(null);

  const [loading, setLoading] = useState(false);

  const expiryTimer = useRef(null);


  // Logout

  function logout() {

    clearTimeout(expiryTimer.current);

    setAccessToken(null);

    setToken(null);

    setUser(null);

    sessionStorage.removeItem(
      "phishguard_scan_history"
    );
  }


  // Login

  async function login(email, password) {

    setLoading(true);

    try {

      const data = await loginUser(
        email,
        password
      );

      const profile = await getCurrentUser(
        data.access_token
      );

      sessionStorage.removeItem(
        "phishguard_scan_history"
      );

      clearTimeout(expiryTimer.current);


      // Configure Axios Authentication

      setAccessToken(data.access_token);

      setToken(data.access_token);

      setUser(profile);


      // Automatic Logout After 30 Minutes

      expiryTimer.current = setTimeout(

        logout,

        30 * 60 * 1000

      );

      return profile;

    } catch (error) {

      logout();

      throw error;

    } finally {

      setLoading(false);
    }
  }


  // Register

  async function register(userData) {

    setLoading(true);

    try {

      return await registerUser(userData);

    } finally {

      setLoading(false);
    }
  }


  // Cleanup

  useEffect(() => {

    return () => {

      clearTimeout(expiryTimer.current);

      setAccessToken(null);
    };

  }, []);


  return (

    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        isAuthenticated: Boolean(user && token),
      }}
    >

      {children}

    </AuthContext.Provider>
  );
}


export function useAuth() {

  const context = useContext(AuthContext);

  if (!context) {

    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}