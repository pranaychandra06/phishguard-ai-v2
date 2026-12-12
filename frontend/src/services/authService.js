import api from "./api";


// Register New User

export async function registerUser(userData) {
  const response = await api.post(
    "/api/auth/register",
    userData
  );

  return response.data;
}


// Login User

export async function loginUser(email, password) {
  const formData = new URLSearchParams();

  formData.append("grant_type", "password");
  formData.append("username", email);
  formData.append("password", password);

  const response = await api.post(
    "/api/auth/login",
    formData,
    {
      headers: {
        "Content-Type":
          "application/x-www-form-urlencoded",
      },
    }
  );

  return response.data;
}


// Get Current User

export async function getCurrentUser(token) {
  const response = await api.get(
    "/api/auth/me",
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
}