const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5001/api").replace(/\/$/, "");

const statusMessages = {
  400: "Проверьте введённые данные и доступное количество товара.",
  401: "Для выполнения действия войдите в систему.",
  403: "У вас недостаточно прав для этого действия.",
  404: "Запрошенные данные не найдены.",
  500: "На сервере произошла ошибка. Попробуйте позже.",
};

async function request(path, { userId, body, ...options } = {}) {
  const headers = { Accept: "application/json", ...options.headers };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (userId !== undefined) headers["x-user-id"] = String(userId);
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  } catch {
    throw new Error("Не удалось связаться с сервером. Проверьте, что backend запущен и доступен по адресу http://localhost:5001.");
  }
  let payload = null;
  try { payload = await response.json(); } catch { /* non-JSON error bodies are handled below */ }
  if (!response.ok) {
    const serverMessage = payload?.error || payload?.message;
    throw new Error(serverMessage || statusMessages[response.status] || `Ошибка сервера (${response.status}).`);
  }
  return payload;
}

export const api = {
  login: (login) => request("/auth/login", { method: "POST", body: { login } }),
  categories: () => request("/categories"),
  products: ({ search = "", categoryId = "", sort = "" } = {}) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (categoryId && categoryId !== "all") params.set("categoryId", categoryId);
    if (sort) params.set("sort", sort);
    const query = params.toString();
    return request(`/products${query ? `?${query}` : ""}`);
  },
  product: (id) => request(`/products/${encodeURIComponent(id)}`),
  orders: (userId) => request("/orders", { userId }),
  createOrder: (userId, body) => request("/orders", { method: "POST", userId, body }),
  updateOrder: (userId, id, status) => request(`/orders/${encodeURIComponent(id)}`, { method: "PATCH", userId, body: { status } }),
  deleteOrder: (userId, id) => request(`/orders/${encodeURIComponent(id)}`, { method: "DELETE", userId }),
};
