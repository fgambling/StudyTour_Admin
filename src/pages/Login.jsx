import { Form, Input, Button, Card, message } from 'antd'
import { UserOutlined, LockOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import request from '../api/request'

export default function Login() {
  const navigate = useNavigate()
  const [form] = Form.useForm()

  const onFinish = async values => {
    // 先尝试主管理员登录，失败再尝试子账号登录
    try {
      const res = await request.post('/api/auth/admin-login', values)
      if (res.code === 200) {
        localStorage.setItem('admin_token', res.data.token)
        localStorage.setItem('admin_role', 'admin')
        localStorage.setItem('admin_permissions', 'all')
        message.success('登录成功')
        navigate('/dashboard')
        return
      }
    } catch {}

    try {
      const res = await request.post('/api/auth/sub-account-login', {
        username: values.phone,
        password: values.password,
      })
      if (res.code === 200) {
        localStorage.setItem('admin_token', res.data.token)
        localStorage.setItem('admin_role', 'sub_admin')
        localStorage.setItem('admin_permissions', res.data.user.permissions || '')
        message.success('登录成功')
        navigate('/dashboard')
      } else {
        message.error(res.message || '账号或密码错误')
      }
    } catch {
      message.error('账号或密码错误')
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f2f5' }}>
      <Card title="研学小程序管理后台" style={{ width: 400 }}>
        <Form form={form} onFinish={onFinish} layout="vertical">
          <Form.Item name="phone" label="账号" rules={[{ required: true, message: '请输入账号' }]}>
            <Input prefix={<UserOutlined />} placeholder="账号" size="large" />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码" size="large" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block size="large">登录</Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}
