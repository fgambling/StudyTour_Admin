import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, InputNumber, DatePicker, Select, Tag, Tabs, Space, Image, Radio, Badge, Descriptions, message } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import request from '../api/request'

const taskStatusMap = { 0: ['未开始', 'default'], 1: ['进行中', 'processing'], 2: ['已结束', 'success'] }
const levelOptions = [
  { value: 1, label: '青铜' },
  { value: 2, label: '黄金' },
  { value: 3, label: '钻石' },
  { value: 4, label: '荣耀' },
  { value: 5, label: '王者' },
]
const orderStatusMap = { 0: ['进行中', 'processing'], 1: ['待审核', 'warning'], 2: ['已完成', 'success'], 3: ['已拒绝', 'error'] }

function TaskList() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState(false)
  const [editModal, setEditModal] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [form] = Form.useForm()
  const [editForm] = Form.useForm()
  const [statusFilter, setStatusFilter] = useState('all')
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 })

  const fetchData = (page = 0, filter = statusFilter) => {
    setLoading(true)
    const status = filter !== 'all' ? `&status=${filter}` : ''
    request.get(`/api/admin/tasks?page=${page}&size=20${status}`).then(res => {
      if (res.code === 200) {
        setData(res.data.content)
        setPagination(p => ({ ...p, total: res.data.totalElements }))
      }
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchData(0, statusFilter) }, [statusFilter])

  const handleSubmit = async () => {
    const values = await form.validateFields()
    const status = values.publishTime && !values.publishTime.startOf('day').isAfter(dayjs()) ? 1 : 0
    const payload = { ...values, publishTime: values.publishTime?.startOf('day').toISOString(), status }
    await request.post('/api/admin/tasks', payload)
    message.success('任务发布成功')
    setModal(false)
    form.resetFields()
    fetchData()
  }

  const openEdit = task => {
    setEditingTask(task)
    editForm.setFieldsValue({
      title: task.title,
      description: task.description,
      commission: task.commission,
      publishTime: task.publishTime ? dayjs(task.publishTime) : null,
      requiredCount: task.requiredCount,
      requiredLevel: task.requiredLevel ?? 1,
    })
    setEditModal(true)
  }

  const handleEdit = async () => {
    const values = await editForm.validateFields()
    const currentStatus = editingTask.status
    const status = currentStatus === 2 ? 2
      : (values.publishTime && !values.publishTime.startOf('day').isAfter(dayjs()) ? 1 : 0)
    const payload = { ...values, publishTime: values.publishTime?.startOf('day').toISOString(), status }
    await request.put(`/api/admin/tasks/${editingTask.id}`, payload)
    message.success('保存成功')
    setEditModal(false)
    fetchData()
  }

  const handleEndTask = async () => {
    await request.put(`/api/admin/tasks/${editingTask.id}`, { status: 2 })
    message.success('任务已结束')
    setEditModal(false)
    fetchData()
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '任务名称', dataIndex: 'title' },
    { title: '佣金', dataIndex: 'commission', render: v => `¥${v}` },
    { title: '发布日期', dataIndex: 'publishTime', render: v => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
    { title: '人数要求', dataIndex: 'requiredCount' },
    { title: '已接单', dataIndex: 'acceptedCount' },
    {
      title: '状态', dataIndex: 'status',
      render: s => { const [l, c] = taskStatusMap[s] || ['未知', 'default']; return <Tag color={c}>{l}</Tag> }
    },
    {
      title: '操作',
      render: (_, row) => <Button size="small" onClick={() => openEdit(row)}>编辑</Button>
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Radio.Group value={statusFilter} onChange={e => setStatusFilter(e.target.value)} optionType="button" buttonStyle="solid">
          <Radio.Button value="all">全部</Radio.Button>
          <Radio.Button value="1">进行中</Radio.Button>
          <Radio.Button value="2">已完成</Radio.Button>
        </Radio.Group>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModal(true)}>发布任务</Button>
      </div>
      <Table rowKey="id" columns={columns} dataSource={data} loading={loading}
        pagination={{ ...pagination, onChange: p => { setPagination(prev => ({ ...prev, current: p })); fetchData(p - 1) } }} />

      <Modal
        title="编辑任务"
        open={editModal}
        onOk={handleEdit}
        onCancel={() => setEditModal(false)}
        footer={(_, { OkBtn, CancelBtn }) => (
          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            {editingTask?.status !== 2
              ? <Button danger onClick={handleEndTask}>结束任务</Button>
              : <span />
            }
            <Space><CancelBtn /><OkBtn /></Space>
          </Space>
        )}
      >
        <Form form={editForm} layout="vertical">
          <Form.Item name="title" label="任务名称" rules={[{ required: true, message: '请输入任务名称' }]}><Input /></Form.Item>
          <Form.Item name="description" label="任务详情"><Input.TextArea rows={4} /></Form.Item>
          <Form.Item name="commission" label="佣金（元）" rules={[{ required: true, message: '请输入佣金' }]}>
            <InputNumber min={0} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="publishTime" label="发布时间">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="requiredCount" label="人数要求" rules={[{ required: true, message: '请输入人数要求' }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="requiredLevel" label="最低等级要求" initialValue={1}>
            <Select options={levelOptions} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="发布任务" open={modal} onOk={handleSubmit} onCancel={() => { setModal(false); form.resetFields() }}>
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="任务名称" rules={[{ required: true, message: '请输入任务名称' }]}><Input /></Form.Item>
          <Form.Item name="description" label="任务详情"><Input.TextArea rows={4} /></Form.Item>
          <Form.Item name="commission" label="佣金（元）" rules={[{ required: true, message: '请输入佣金' }]}>
            <InputNumber min={0} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="publishTime" label="发布时间" rules={[{ required: true, message: '请选择发布时间' }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="requiredCount" label="人数要求" rules={[{ required: true, message: '请输入人数要求' }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="requiredLevel" label="最低等级要求" initialValue={1}>
            <Select options={levelOptions} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

function TaskAcceptance({ onCountChange }) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [detailModal, setDetailModal] = useState(false)
  const [current, setCurrent] = useState(null)
  const [rejectModal, setRejectModal] = useState(false)
  const [rejectNote, setRejectNote] = useState('')

  const fetchData = () => {
    setLoading(true)
    request.get('/api/admin/task-orders?page=0&size=100&status=1').then(res => {
      if (res.code === 200) {
        const list = res.data.content || res.data
        setData(list)
        onCountChange?.(list.length)
      }
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [])

  const openDetail = row => { setCurrent(row); setDetailModal(true) }

  const handleApprove = async id => {
    await request.put(`/api/admin/task-orders/${id}/review`, { status: 2 })
    message.success('已通过')
    setDetailModal(false)
    fetchData()
  }

  const handleReject = async () => {
    await request.put(`/api/admin/task-orders/${current.id}/review`, { status: 3, note: rejectNote })
    message.success('已拒绝')
    setRejectModal(false)
    setRejectNote('')
    setDetailModal(false)
    fetchData()
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '任务', dataIndex: ['task', 'title'] },
    { title: '用户', dataIndex: ['user', 'nickname'] },
    { title: '佣金', dataIndex: ['task', 'commission'], render: v => `¥${v}` },
    { title: '提交时间', dataIndex: 'updatedAt', render: v => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-' },
    {
      title: '状态', dataIndex: 'status',
      render: s => { const [l, c] = orderStatusMap[s] || ['未知', 'default']; return <Tag color={c}>{l}</Tag> }
    },
    {
      title: '操作',
      render: (_, row) => <Button size="small" onClick={() => openDetail(row)}>查看详情</Button>
    }
  ]

  const proofUrls = current?.proofImageUrl ? current.proofImageUrl.split(',').filter(Boolean) : []

  return (
    <>
      <Table rowKey="id" columns={columns} dataSource={data} loading={loading} scroll={{ x: 700 }}
        onRow={row => ({ onClick: () => openDetail(row), style: { cursor: 'pointer' } })} />

      <Modal
        title="任务验收详情"
        open={detailModal}
        onCancel={() => setDetailModal(false)}
        footer={current?.status === 1 ? (
          <Button type="primary" onClick={() => handleApprove(current.id)}>通过</Button>
        ) : null}
        width={640}
      >
        {current && (
          <>
            <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="任务名称" span={2}>{current.task?.title}</Descriptions.Item>
              <Descriptions.Item label="任务详情" span={2}>{current.task?.description || '无'}</Descriptions.Item>
              <Descriptions.Item label="佣金">¥{current.task?.commission}</Descriptions.Item>
              <Descriptions.Item label="提交时间">{current.updatedAt ? dayjs(current.updatedAt).format('YYYY-MM-DD HH:mm') : '-'}</Descriptions.Item>
              <Descriptions.Item label="用户昵称">{current.user?.nickname || '-'}</Descriptions.Item>
              <Descriptions.Item label="用户姓名">{current.user?.realName || '-'}</Descriptions.Item>
              <Descriptions.Item label="手机号" span={2}>{current.user?.phone || '-'}</Descriptions.Item>
              <Descriptions.Item label="用户备注" span={2}>{current.submitRemark || '无'}</Descriptions.Item>
            </Descriptions>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>凭证图片</div>
            {proofUrls.length > 0 ? (
              <Image.PreviewGroup>
                <Space wrap>
                  {proofUrls.map((url, i) => (
                    <Image key={i} src={url} width={120} height={120} style={{ objectFit: 'cover', borderRadius: 8 }} />
                  ))}
                </Space>
              </Image.PreviewGroup>
            ) : <span style={{ color: '#bbb' }}>无凭证图片</span>}
          </>
        )}
      </Modal>

      <Modal title="拒绝原因" open={rejectModal} onOk={handleReject} onCancel={() => { setRejectModal(false); setRejectNote('') }}>
        <Input.TextArea rows={3} value={rejectNote} onChange={e => setRejectNote(e.target.value)} placeholder="请输入拒绝原因" />
      </Modal>
    </>
  )
}

export default function Tasks() {
  const [pendingCount, setPendingCount] = useState(0)

  const tabItems = [
    { key: 'list', label: '所有任务', children: <TaskList /> },
    {
      key: 'acceptance',
      label: <Badge count={pendingCount} offset={[6, -2]}>任务验收</Badge>,
      children: <TaskAcceptance onCountChange={setPendingCount} />
    },
  ]

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>任务管理</h2>
      <Tabs items={tabItems} />
    </div>
  )
}
