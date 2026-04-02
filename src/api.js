const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("vv_token") || ""}`,
});

const handle = async (res) => {
  if (!res.ok) throw new Error(await res.text());
  return res.json().catch(() => null);
};

// AUTH
export const login = (username, password) =>
  fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  }).then(handle);

// EXPENSES
export const getExpenses = (params = "") =>
  fetch(`${BASE_URL}/expenses?${params}`, { headers: getHeaders() }).then(handle);
export const addExpense = (data) =>
  fetch(`${BASE_URL}/expenses`, { method: "POST", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);
export const deleteExpense = (id) =>
  fetch(`${BASE_URL}/expenses/${id}`, { method: "DELETE", headers: getHeaders() }).then(handle);
export const getExpenseSummary = () =>
  fetch(`${BASE_URL}/expenses/summary`, { headers: getHeaders() }).then(handle);

// INCOME
export const getIncomes = () =>
  fetch(`${BASE_URL}/income`, { headers: getHeaders() }).then(handle);
export const addIncome = (data) =>
  fetch(`${BASE_URL}/income`, { method: "POST", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);

// SAVINGS
export const getSavings = () =>
  fetch(`${BASE_URL}/savings`, { headers: getHeaders() }).then(handle);
export const addSavingsGoal = (data) =>
  fetch(`${BASE_URL}/savings`, { method: "POST", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);
export const updateSavingsGoal = (id, data) =>
  fetch(`${BASE_URL}/savings/${id}`, { method: "PUT", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);
export const deleteSavingsGoal = (id) =>
  fetch(`${BASE_URL}/savings/${id}`, { method: "DELETE", headers: getHeaders() }).then(handle);

// MILK
export const getMilkLogs = (month, year) =>
  fetch(`${BASE_URL}/milk?month=${month}&year=${year}`, { headers: getHeaders() }).then(handle);
export const saveMilkLog = (data) =>
  fetch(`${BASE_URL}/milk`, { method: "POST", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);
export const getMilkSettings = () =>
  fetch(`${BASE_URL}/milk/settings`, { headers: getHeaders() }).then(handle);
export const updateMilkSettings = (data) =>
  fetch(`${BASE_URL}/milk/settings`, { method: "PUT", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);

// MAID
export const getMaidLogs = (month, year) =>
  fetch(`${BASE_URL}/maid?month=${month}&year=${year}`, { headers: getHeaders() }).then(handle);
export const saveMaidLog = (data) =>
  fetch(`${BASE_URL}/maid`, { method: "POST", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);
export const getMaidSettings = () =>
  fetch(`${BASE_URL}/maid/settings`, { headers: getHeaders() }).then(handle);
export const updateMaidSettings = (data) =>
  fetch(`${BASE_URL}/maid/settings`, { method: "PUT", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);

// PERIODS
export const getPeriodLogs = () =>
  fetch(`${BASE_URL}/periods`, { headers: getHeaders() }).then(handle);
export const addPeriodLog = (data) =>
  fetch(`${BASE_URL}/periods`, { method: "POST", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);
export const updatePeriodLog = (id, data) =>
  fetch(`${BASE_URL}/periods/${id}`, { method: "PUT", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);

// GROCERY
export const getGroceryItems = () =>
  fetch(`${BASE_URL}/grocery`, { headers: getHeaders() }).then(handle);
export const addGroceryItem = (data) =>
  fetch(`${BASE_URL}/grocery`, { method: "POST", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);
export const toggleGroceryItem = (id) =>
  fetch(`${BASE_URL}/grocery/${id}/toggle`, { method: "PATCH", headers: getHeaders() }).then(handle);
export const deleteGroceryItem = (id) =>
  fetch(`${BASE_URL}/grocery/${id}`, { method: "DELETE", headers: getHeaders() }).then(handle);
export const clearCheckedItems = () =>
  fetch(`${BASE_URL}/grocery/clear-checked`, { method: "DELETE", headers: getHeaders() }).then(handle);

// BILLS
export const getBills = () =>
  fetch(`${BASE_URL}/bills`, { headers: getHeaders() }).then(handle);
export const addBill = (data) =>
  fetch(`${BASE_URL}/bills`, { method: "POST", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);
export const updateBill = (id, data) =>
  fetch(`${BASE_URL}/bills/${id}`, { method: "PUT", headers: getHeaders(), body: JSON.stringify(data) }).then(handle);
export const markBillPaid = (id) =>
  fetch(`${BASE_URL}/bills/${id}/pay`, { method: "PATCH", headers: getHeaders() }).then(handle);
export const deleteBill = (id) =>
  fetch(`${BASE_URL}/bills/${id}`, { method: "DELETE", headers: getHeaders() }).then(handle);

// DASHBOARD
export const getDashboardStats = () =>
  fetch(`${BASE_URL}/dashboard`, { headers: getHeaders() }).then(handle);
