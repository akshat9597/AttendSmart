const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001/api";

function getStoredUserId() {
  try {
    const savedUser = localStorage.getItem("attendSmartUser");
    if (!savedUser) return "";
    const parsedUser = JSON.parse(savedUser);
    return String(parsedUser?.userId || "").trim();
  } catch {
    return "";
  }
}

async function request(path, options = {}) {
  const userId = getStoredUserId();
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(userId ? { "x-user-id": userId } : {}),
      ...options.headers
    },
    ...options
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}

export const subjectApi = {
  list: () => request("/subjects"),
  create: (subject) =>
    request("/subjects", {
      method: "POST",
      body: JSON.stringify(subject)
    }),
  update: (id, subject) =>
    request(`/subjects/${id}`, {
      method: "PUT",
      body: JSON.stringify(subject)
    }),
  remove: (id) =>
    request(`/subjects/${id}`, {
      method: "DELETE"
    })
};

export const authApi = {
  login: (credentials) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials)
    }),
  requestOtp: (account) =>
    request("/auth/register/request-otp", {
      method: "POST",
      body: JSON.stringify(account)
    }),
  verifyOtp: (verification) =>
    request("/auth/register/verify-otp", {
      method: "POST",
      body: JSON.stringify(verification)
    })
};

export const timetableApi = {
  list: () => request("/timetable"),
  create: (entry) =>
    request("/timetable", {
      method: "POST",
      body: JSON.stringify(entry)
    }),
  update: (id, entry) =>
    request(`/timetable/${id}`, {
      method: "PUT",
      body: JSON.stringify(entry)
    }),
  remove: (id) =>
    request(`/timetable/${id}`, {
      method: "DELETE"
    })
};

export const importApi = {
  setup: (payload) =>
    request("/import/setup", {
      method: "POST",
      body: JSON.stringify(payload)
    })
};
