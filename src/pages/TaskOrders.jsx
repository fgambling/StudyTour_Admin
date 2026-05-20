import { useEffect, useState } from 'react'
import { Table, Button, Tag, Modal, Input, Space, message, Image } from 'antd'
import dayjs from 'dayjs'
import request from '../api/request'

const statusMap = { 0: ['进行中', 'processing'], 1: ['待审核', 'warning'], 2: ['已完成', 'success'], 3: ['已拒绝', 'error'] }

export default function TaskOrders() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [rejectModal, setRejectModal] = useState(false)
  const [rejectNote, setRejectNote] = useState('')
  const [currentId, setCurrentId] = useState(null)

  const fetchData = () => {
    setLoading(true)
    request.get('/api/admin/task-orders?page=0&size=100').then(res => {
      if (res.code === 200) setData(res.data.content || res.data)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [])

  const handleApprove = async id => {
    await request.put(`/api/admin/task-orders/${id}/review`, { status: 2 })
    message.success('已通过')
    fetchData()
  }

  const handleReject = async () => {
    await request.put(`/api/admin/task-orders/${currentId}/review`, { status: 3, note: rejectNote })
    message.success('已拒绝')
    setRejectModal(false)
    setRejectNote('')
    fetchData()
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '任务', dataIndex: ['task', 'title'] },
    { title: '用户', dataIndex: ['user', 'nickname'] },
    { title: '佣金', dataIndex: ['task', 'commission'], render: v => `¥${v}` },
    {
      title: '凭证',
      dataIndex: 'proofImageUrl',
      render: url => url ? <Image src={url} width={60} /> : '-'
    },
    { title: '提交时间', dataIndex: 'updatedAt', render: v => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-' },
    {
      title: '状态', dataIndex: 'status',
      render: s => { const [l, c] = statusMap[s] || ['未知', 'default']; return <Tag color={c}>{l}</Tag> }
    },
    {
      title: '操作',
      render: (_, row) => row.status === 1 ? (
        <Space>
          <Button size="small" type="primary" onClick={() => handleApprove(row.id)}>通过</Button>
          <Button size="small" danger onClick={() => { setCurrentId(row.id); setRejectModal(true) }}>拒绝</Button>
        </Space>
      ) : '-'
    }
  ]

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>任务审核</h2>
      <Table rowKey="id" columns={columns} dataSource={data} loading={loading} scroll={{ x: 800 }} />
      <Modal title="拒绝原因" open={rejectModal} onOk={handleReject} onCancel={() => setRejectModal(false)}>
        <Input.TextArea rows={3} value={rejectNote} onChange={e => setRejectNote(e.target.value)} placeholder="请输入拒绝原因" />
      </Modal>
    </div>
  )
}
