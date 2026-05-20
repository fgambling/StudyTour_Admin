import { useEffect, useState } from 'react'
import { Card, Col, Row, Statistic, Spin } from 'antd'
import { UserOutlined, OrderedListOutlined, CalendarOutlined, WalletOutlined } from '@ant-design/icons'
import request from '../api/request'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    request.get('/api/admin/statistics').then(res => {
      if (res.code === 200) setStats(res.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <Spin />

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>数据统计</h2>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="累计用户数" value={stats?.userCount ?? 0} prefix={<UserOutlined />} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="任务总数" value={stats?.taskCount ?? 0} prefix={<OrderedListOutlined />} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="活动总数" value={stats?.activityCount ?? 0} prefix={<CalendarOutlined />} valueStyle={{ color: '#faad14' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="已发放佣金（元）" value={stats?.commissionTotal ?? 0} precision={2} prefix={<WalletOutlined />} valueStyle={{ color: '#f5222d' }} />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
