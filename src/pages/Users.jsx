import { useEffect, useState } from 'react'
import { Table, Tag, Button, Space, Popconfirm, Select, Input, Modal,
         Form, Descriptions, Avatar, message, Tabs, Badge } from 'antd'
import { SearchOutlined, UserOutlined } from '@ant-design/icons'
import request from '../api/request'

const levelMap = { 1: '青铜', 2: '黄金', 3: '钻石', 4: '荣耀', 5: '王者' }
const levelColor = { 1: 'default', 2: 'gold', 3: 'cyan', 4: 'purple', 5: 'red' }

export default function Users() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 })
  const [statusFilter, setStatusFilter] = useState('1')
  const [pendingCount, setPendingCount] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [levelFilter, setLevelFilter] = useState(null)
  const [detail, setDetail] = useState(null)   // 当前弹窗用户
  const [editing, setEditing] = useState(false)
  const [form] = Form.useForm()

  const fetchData = (page = 0, size = 20, filter = statusFilter, kw = keyword) => {
    setLoading(true)
    const params = new URLSearchParams({ page, size, status: filter })
    if (kw) params.set('keyword', kw)
    request.get(`/api/admin/users?${params}`).then(res => {
      if (res.code === 200) {
        setData(res.data.content)
        setPagination(p => ({ ...p, total: res.data.totalElements }))
      }
    }).finally(() => setLoading(false))
  }

  const fetchPendingCount = () => {
    request.get('/api/admin/users?page=0&size=1&status=0').then(res => {
      if (res.code === 200) setPendingCount(res.data.totalElements || 0)
    })
  }

  useEffect(() => { fetchData(); fetchPendingCount() }, [])

  const handleTabChange = key => {
    setStatusFilter(key)
    setKeyword('')
    setLevelFilter(null)
    setPagination(p => ({ ...p, current: 1 }))
    fetchData(0, pagination.pageSize, key, '')
  }

  const handleSearch = kw => {
    setKeyword(kw)
    setPagination(p => ({ ...p, current: 1 }))
    fetchData(0, pagination.pageSize, statusFilter, kw)
  }

  const handleStatusChange = async (id, status) => {
    await request.put(`/api/admin/users/${id}/status`, { status })
    message.success('状态已更新')
    fetchData(pagination.current - 1, pagination.pageSize)
    fetchPendingCount()
    if (detail?.id === id) setDetail(d => ({ ...d, status }))
  }

  const handleDelete = async id => {
    await request.delete(`/api/admin/users/${id}`)
    message.success('用户已删除')
    fetchData(pagination.current - 1, pagination.pageSize)
    setDetail(null)
  }

  const openDetail = row => {
    setDetail(row)
    setEditing(false)
    form.setFieldsValue(row)
  }

  const handleSave = async () => {
    const values = await form.validateFields()
    await request.put(`/api/admin/users/${detail.id}`, values)
    message.success('保存成功')
    setDetail(d => ({ ...d, ...values }))
    setEditing(false)
    fetchData(pagination.current - 1, pagination.pageSize)
  }

  // 全部用户：只显示 ID、头像昵称、等级、操作
  const normalColumns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    {
      title: '头像',
      width: 72,
      render: (_, row) => <Avatar src={row.avatar} icon={<UserOutlined />} />
    },
    { title: '昵称', dataIndex: 'nickname', width: 150 },
    { title: '姓名', dataIndex: 'realName', width: 100 },
    { title: '手机', dataIndex: 'phone', width: 140 },
    {
      title: '等级',
      dataIndex: 'level',
      width: 100,
      render: level => <Tag color={levelColor[level]}>{levelMap[level] || '-'}</Tag>
    },
    {
      title: '操作',
      width: 80,
      render: (_, row) => (
        <Button size="small" onClick={() => openDetail(row)}>详情</Button>
      )
    },
  ]

  // 待审核列
  const pendingColumns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '姓名', dataIndex: 'realName' },
    { title: '部门', dataIndex: 'department' },
    { title: '工号', dataIndex: 'workNumber', width: 140 },
    { title: '手机', dataIndex: 'phone', width: 160 },
    { title: '邮箱', dataIndex: 'email', width: 220 },
    {
      title: '操作',
      render: (_, row) => (
        <Space>
          <Button size="small" type="primary" onClick={() => handleStatusChange(row.id, 1)}>通过</Button>
          <Popconfirm title="确认删除该用户？" onConfirm={() => handleDelete(row.id)}>
            <Button size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      )
    },
  ]

  const tabItems = [
    { key: '1', label: '全部用户' },
    { key: '0', label: <Badge count={pendingCount} offset={[6, -2]}><span style={{ paddingRight: 8 }}>待审核</span></Badge> },
  ]

  const displayData = levelFilter ? data.filter(u => u.level === levelFilter) : data

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>用户管理</h2>
      <Tabs items={tabItems} onChange={handleTabChange} style={{ marginBottom: 16 }} />

      {statusFilter === '1' && (
        <Space style={{ marginBottom: 16 }}>
          <Input.Search
            prefix={<SearchOutlined />}
            placeholder="搜索昵称 / 姓名 / 手机号"
            allowClear
            style={{ width: 280 }}
            onSearch={handleSearch}
            onChange={e => { if (!e.target.value) handleSearch('') }}
          />
          <Select
            placeholder="筛选等级"
            allowClear
            style={{ width: 120 }}
            value={levelFilter}
            onChange={v => setLevelFilter(v ?? null)}
            options={Object.entries(levelMap).map(([k, v]) => ({ value: Number(k), label: v }))}
          />
        </Space>
      )}

      <Table
        rowKey="id"
        columns={statusFilter === '0' ? pendingColumns : normalColumns}
        dataSource={displayData}
        loading={loading}
        pagination={{
          ...pagination,
          onChange: (page, pageSize) => {
            setPagination(p => ({ ...p, current: page, pageSize }))
            fetchData(page - 1, pageSize)
          }
        }}
        scroll={{ x: 500 }}
      />

      {/* 用户详情弹窗 */}
      <Modal
        open={!!detail}
        title="用户详情"
        onCancel={() => { setDetail(null); setEditing(false) }}
        footer={
          editing ? (
            <Space>
              <Button onClick={() => setEditing(false)}>取消</Button>
              <Button type="primary" onClick={handleSave}>保存</Button>
            </Space>
          ) : (
            <Space>
              <Popconfirm title="确认删除该用户？" onConfirm={() => handleDelete(detail?.id)}>
                <Button danger>删除</Button>
              </Popconfirm>
              <Button type="primary" onClick={() => setEditing(true)}>编辑</Button>
            </Space>
          )
        }
        width={560}
      >
        {detail && !editing && (
          <Descriptions column={2} bordered size="small" style={{ marginTop: 8 }}>
            <Descriptions.Item label="ID">{detail.id}</Descriptions.Item>
            <Descriptions.Item label="昵称">{detail.nickname}</Descriptions.Item>
            <Descriptions.Item label="姓名">{detail.realName}</Descriptions.Item>
            <Descriptions.Item label="部门">{detail.department}</Descriptions.Item>
            <Descriptions.Item label="工号">{detail.workNumber}</Descriptions.Item>
            <Descriptions.Item label="手机">{detail.phone}</Descriptions.Item>
            <Descriptions.Item label="邮箱">{detail.email}</Descriptions.Item>
            <Descriptions.Item label="等级">
              <Tag color={levelColor[detail.level]}>{levelMap[detail.level]}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="余额">¥{detail.balance}</Descriptions.Item>
          </Descriptions>
        )}
        {detail && editing && (
          <Form form={form} layout="vertical" style={{ marginTop: 8 }}>
            <Form.Item name="nickname" label="昵称"><Input /></Form.Item>
            <Form.Item name="realName" label="姓名"><Input /></Form.Item>
            <Form.Item name="department" label="部门"><Input /></Form.Item>
            <Form.Item name="workNumber" label="工号"><Input /></Form.Item>
            <Form.Item name="phone" label="手机"><Input /></Form.Item>
            <Form.Item name="email" label="邮箱"><Input /></Form.Item>
            <Form.Item name="level" label="等级">
              <Select options={Object.entries(levelMap).map(([k, v]) => ({ value: Number(k), label: v }))} />
            </Form.Item>
            <Form.Item name="balance" label="余额"><Input type="number" /></Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  )
}
