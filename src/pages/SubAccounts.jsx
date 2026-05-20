import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, Checkbox, Popconfirm, message, Space } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import request from '../api/request'

const allPermissions = [
  { value: 'user_manage', label: '用户管理' },
  { value: 'activity_manage', label: '活动管理' },
  { value: 'task_manage', label: '任务管理' },
  { value: 'score_manage', label: '评分管理' },
  { value: 'withdrawal_manage', label: '提现管理' },
  { value: 'content_manage', label: '公共信息管理' },
]

export default function SubAccounts() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState(false)
  const [editModal, setEditModal] = useState(false)
  const [current, setCurrent] = useState(null)
  const [form] = Form.useForm()
  const [editForm] = Form.useForm()

  const fetchData = () => {
    setLoading(true)
    request.get('/api/admin/sub-accounts').then(res => {
      if (res.code === 200) setData(res.data)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [])

  const handleCreate = async () => {
    const values = await form.validateFields()
    const payload = { ...values, permissions: values.permissions?.join(',') }
    await request.post('/api/admin/sub-accounts', payload)
    message.success('子账号创建成功')
    setModal(false)
    form.resetFields()
    fetchData()
  }

  const handleEdit = async () => {
    const values = await editForm.validateFields()
    await request.put(`/api/admin/sub-accounts/${current.id}`, { permissions: values.permissions?.join(',') })
    message.success('权限已更新')
    setEditModal(false)
    fetchData()
  }

  const handleDelete = async id => {
    await request.delete(`/api/admin/sub-accounts/${id}`)
    message.success('账号已禁用')
    fetchData()
  }

  const openEdit = row => {
    setCurrent(row)
    editForm.setFieldsValue({ permissions: row.permissions?.split(',').filter(Boolean) })
    setEditModal(true)
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '账号', dataIndex: 'username' },
    { title: '姓名', dataIndex: 'name' },
    { title: '权限', dataIndex: 'permissions', render: v => v || '无' },
    { title: '状态', dataIndex: 'status', render: s => s === 1 ? '启用' : '禁用' },
    {
      title: '操作',
      render: (_, row) => (
        <Space>
          <Button size="small" onClick={() => openEdit(row)}>编辑权限</Button>
          <Popconfirm title="确认禁用该账号？" onConfirm={() => handleDelete(row.id)}>
            <Button size="small" danger>禁用</Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2>权限管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModal(true)}>新增子账号</Button>
      </div>
      <Table rowKey="id" columns={columns} dataSource={data} loading={loading} />

      <Modal title="新增子账号" open={modal} onOk={handleCreate} onCancel={() => { setModal(false); form.resetFields() }}>
        <Form form={form} layout="vertical">
          <Form.Item name="username" label="账号" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true }]}><Input.Password /></Form.Item>
          <Form.Item name="name" label="姓名"><Input /></Form.Item>
          <Form.Item name="permissions" label="权限">
            <Checkbox.Group options={allPermissions} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="编辑权限" open={editModal} onOk={handleEdit} onCancel={() => setEditModal(false)}>
        <Form form={editForm} layout="vertical">
          <Form.Item name="permissions" label="权限">
            <Checkbox.Group options={allPermissions} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
