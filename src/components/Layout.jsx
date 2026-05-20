import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout as AntLayout, Menu, Button, theme } from 'antd'
import {
  DashboardOutlined, UserOutlined, CalendarOutlined,
  OrderedListOutlined, StarOutlined,
  WalletOutlined, TeamOutlined, FileTextOutlined,
  LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined
} from '@ant-design/icons'
import request from '../api/request'

const { Header, Sider, Content } = AntLayout

const menuDefs = [
  { key: '/dashboard',     icon: <DashboardOutlined />,  label: '数据统计',  perm: null },
  { key: '/users',         icon: <UserOutlined />,        label: '用户管理',  perm: 'user_manage',       badgeKey: 'users' },
  { key: '/activities',    icon: <CalendarOutlined />,    label: '活动管理',  perm: 'activity_manage' },
  { key: '/tasks',         icon: <OrderedListOutlined />, label: '任务管理',  perm: 'task_manage',       badgeKey: 'tasks' },
  { key: '/scores',        icon: <StarOutlined />,        label: '评分管理',  perm: 'score_manage' },
  { key: '/withdrawals',   icon: <WalletOutlined />,      label: '提现管理',  perm: 'withdrawal_manage', badgeKey: 'withdrawals' },
  { key: '/sub-accounts',  icon: <TeamOutlined />,        label: '权限管理',  perm: 'admin_only' },
  { key: '/public-content',icon: <FileTextOutlined />,    label: '公共信息',  perm: 'content_manage' },
]

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false)
  const [badges, setBadges] = useState({ users: 0, tasks: 0, withdrawals: 0 })
  const navigate = useNavigate()
  const location = useLocation()
  const { token: { colorBgContainer } } = theme.useToken()

  useEffect(() => {
    const fetchBadges = () => {
      Promise.allSettled([
        request.get('/api/admin/users?status=0&page=0&size=1'),
        request.get('/api/admin/task-orders?page=0&size=100&status=1'),
        request.get('/api/admin/withdrawals?page=0&size=1&status=0'),
      ]).then(([usersRes, tasksRes, withdrawalsRes]) => {
        setBadges({
          users: usersRes.status === 'fulfilled' && usersRes.value?.code === 200
            ? usersRes.value.data.totalElements : 0,
          tasks: tasksRes.status === 'fulfilled' && tasksRes.value?.code === 200
            ? (tasksRes.value.data.content || tasksRes.value.data).length : 0,
          withdrawals: withdrawalsRes.status === 'fulfilled' && withdrawalsRes.value?.code === 200
            ? withdrawalsRes.value.data.totalElements : 0,
        })
      })
    }
    fetchBadges()
    const timer = setInterval(fetchBadges, 60000)
    return () => clearInterval(timer)
  }, [location.pathname])

  const role = localStorage.getItem('admin_role') || 'admin'
  const perms = localStorage.getItem('admin_permissions') || ''

  const visibleMenus = menuDefs
    .filter(({ perm }) => {
      if (perm === null) return true
      if (role === 'admin') return true
      if (perm === 'admin_only') return false
      return perms.includes(perm)
    })
    .map(({ key, icon, label, badgeKey }) => ({
      key,
      icon,
      label: badgeKey && badges[badgeKey] > 0
        ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {label}
            <span style={{ background: '#ff4d4f', color: '#fff', borderRadius: 10, padding: '0 6px', fontSize: 11, lineHeight: '18px', marginLeft: 8, flexShrink: 0 }}>
              {badges[badgeKey]}
            </span>
          </span>
        : label,
    }))

  const handleLogout = () => {
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_role')
    localStorage.removeItem('admin_permissions')
    navigate('/login')
  }

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider trigger={null} collapsible collapsed={collapsed} width={220}>
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ color: '#fff', fontSize: collapsed ? 14 : 18, fontWeight: 'bold' }}>
            {collapsed ? '研学' : '研学小程序管理'}
          </span>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={visibleMenus}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <AntLayout>
        <Header style={{ background: colorBgContainer, padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 16, width: 64, height: 64 }}
          />
          <Button type="text" icon={<LogoutOutlined />} onClick={handleLogout}>退出登录</Button>
        </Header>
        <Content style={{ margin: 24, padding: 24, background: colorBgContainer, borderRadius: 8, minHeight: 280 }}>
          <Outlet />
        </Content>
      </AntLayout>
    </AntLayout>
  )
}
