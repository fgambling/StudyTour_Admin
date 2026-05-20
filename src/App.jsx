import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Users from './pages/Users'
import Activities from './pages/Activities'
import Tasks from './pages/Tasks'
import Scores from './pages/Scores'
import Withdrawals from './pages/Withdrawals'
import SubAccounts from './pages/SubAccounts'
import PublicContent from './pages/PublicContent'

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('admin_token')
  return token ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="users" element={<Users />} />
          <Route path="activities" element={<Activities />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="scores" element={<Scores />} />
          <Route path="withdrawals" element={<Withdrawals />} />
          <Route path="sub-accounts" element={<SubAccounts />} />
          <Route path="public-content" element={<PublicContent />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
