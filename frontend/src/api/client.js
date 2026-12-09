import axios from 'axios'

const TOKEN_KEY = 'orderflow_token'

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY)
export const setStoredToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = getStoredToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.endsWith('/login')) {
      setStoredToken(null)
      window.dispatchEvent(new Event('orderflow:unauthorized'))
    }
    return Promise.reject(error)
  }
)

export const loginUser = async (email, password) => {
  const { data } = await api.post('/login', { email, password })
  setStoredToken(data.token)
  return data
}

export const registerUser = async (payload) => {
  const { data } = await api.post('/register', payload)
  return data
}

export const fetchCurrentUser = async () => (await api.get('/me')).data

export const logoutUser = async () => {
  try {
    await api.post('/logout')
  } finally {
    setStoredToken(null)
  }
}

export const fetchUsers = async () => (await api.get('/users')).data
export const updateUserApproval = async (id, approval_status) =>
  (await api.patch(`/users/${id}/approval`, { approval_status })).data
export const updateUserRole = async (id, role) =>
  (await api.patch(`/users/${id}/role`, { role })).data
export const deleteUser = async (id) => (await api.delete(`/users/${id}`)).data

export const fetchMenuItems = async () => (await api.get('/menu-items')).data
export const createMenuItem = async (payload) => (await api.post('/menu-items', payload)).data
export const updateMenuItem = async (id, payload) => (await api.put(`/menu-items/${id}`, payload)).data
export const deleteMenuItem = async (id) => (await api.delete(`/menu-items/${id}`)).data

export const fetchMonthOrders = async (month) => (await api.get('/orders', { params: { month } })).data
export const createOrder = async (payload) => (await api.post('/orders', payload)).data
export const updateOrder = async (id, payload) => (await api.put(`/orders/${id}`, payload)).data
export const updateOrderStatus = async (id, status) => (await api.patch(`/orders/${id}/status`, { status })).data
export const deleteOrder = async (id) => (await api.delete(`/orders/${id}`)).data

export const fetchCustomers = async (search = '') => {
  const config = search.trim() ? { params: { search: search.trim() } } : undefined
  return (await api.get('/customers', config)).data
}

export const fetchCustomerHistory = async (id) => (await api.get(`/customers/${id}`)).data

export default api