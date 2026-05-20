import { useEffect, useState } from 'react'
import { Table, Button, Tag, Popconfirm, Space, Tabs, message } from 'antd'
import dayjs from 'dayjs'
import request from '../api/request'

const statusMap = { 0: ['待审核', 'processing'], 1: ['已通过', 'success'], 2: ['已拒绝', 'error'] }

export default function Withdrawals() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 })

  const fetchData = (page = 0, filter = statusFilter) => {
    setLoading(true)
    const status = filter !== 'all' ? `&status=${filter}` : ''
    request.get(`/api/admin/withdrawals?page=${page}&size=20${status}`).then(res => {
      if (res.code === 200) {
        setData(res.data.content)
        setPagination(p => ({ ...p, total: res.data.totalElements }))
      }
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchData(0, statusFilter) }, [statusFilter])

  const handleApprove = async id => {
    await request.put(`/api/admin/withdrawals/${id}/review`, { status: 1 })
    message.success('已通过，请手动打款')
    fetchData(pagination.current - 1)
  }

  const handleReject = async id => {
    await request.put(`/api/admin/withdrawals/${id}/review`, { status: 2 })
    message.success('已拒绝')
    fetchData(pagination.current - 1)
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '用户', dataIndex: ['user', 'nickname'] },
    { title: '手机', dataIndex: ['user', 'phone'] },
    { title: '申请金额', dataIndex: 'amount', render: v => `¥${v}` },
    { title: '申请时间', dataIndex: 'createdAt', render: v => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-' },
    { title: '处理时间', dataIndex: 'reviewedAt', render: v => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-' },
    {
      title: '状态', dataIndex: 'status',
      render: s => { const [l, c] = statusMap[s] || ['未知', 'default']; return <Tag color={c}>{l}</Tag> }
    },
    {
      title: '操作',
      render: (_, row) => row.status === 0 ? (
        <Space>
          <Button size="small" type="primary" onClick={() => handleApprove(row.id)}>通过打款</Button>
          <Popconfirm title="确认拒绝该提现申请？" onConfirm={() => handleReject(row.id)}>
            <Button size="small" danger>拒绝</Button>
          </Popconfirm>
        </Space>
      ) : '-'
    }
  ]

  const tabItems = [
    { key: 'all', label: '全部提现' },
    { key: '0',   label: '待审核' },
  ]

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>提现管理</h2>
      <Tabs items={tabItems} onChange={key => setStatusFilter(key)} style={{ marginBottom: 16 }} />
      <Table rowKey="id" columns={columns} dataSource={data} loading={loading}
        pagination={{ ...pagination, onChange: p => { setPagination(prev => ({ ...prev, current: p })); fetchData(p - 1) } }}
        scroll={{ x: 800 }} />
    </div>
  )
}
