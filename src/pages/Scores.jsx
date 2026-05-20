import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, InputNumber, Input, Tag, Tabs, message } from 'antd'
import dayjs from 'dayjs'
import request from '../api/request'

// 某用户在某类型下的历史评分记录
function ScoreHistory({ userId, type }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    request.get(`/api/admin/scores?type=${type}`).then(res => {
      if (res.code === 200) {
        const records = res.data.filter(s => s.user?.id === userId)
        setData(records)
      }
    })
  }, [userId, type])

  if (!data) return <span style={{ color: '#bbb' }}>加载中...</span>
  if (!data.length) return <span style={{ color: '#bbb' }}>暂无评分</span>
  const avg = (data.reduce((s, r) => s + r.score, 0) / data.length).toFixed(1)
  return <span><Tag color="blue">{avg}分</Tag><span style={{ color: '#999', fontSize: 12 }}>共{data.length}次</span></span>
}

function ScoreTab({ type }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState(false)
  const [current, setCurrent] = useState(null)
  const [form] = Form.useForm()
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 })
  const [tick, setTick] = useState(0)

  const fetchUsers = (page = 0) => {
    setLoading(true)
    request.get(`/api/admin/users?page=${page}&size=20`).then(res => {
      if (res.code === 200) {
        setUsers(res.data.content)
        setPagination(p => ({ ...p, total: res.data.totalElements }))
      }
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchUsers() }, [])

  const openScore = user => {
    setCurrent(user)
    form.resetFields()
    setModal(true)
  }

  const handleSubmit = async () => {
    const values = await form.validateFields()
    const res = await request.post('/api/admin/scores', { userId: current.id, type, ...values })
    if (res.code === 200) {
      message.success('评分成功')
      setModal(false)
      setTick(t => t + 1)
    } else {
      message.error(res.message)
    }
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '昵称', dataIndex: 'nickname', render: v => v || '-' },
    { title: '姓名', dataIndex: 'realName', render: v => v || '-' },
    { title: '手机', dataIndex: 'phone', render: v => v || '-' },
    {
      title: '当前评分',
      render: (_, row) => <ScoreHistory key={tick} userId={row.id} type={type} />
    },
    {
      title: '操作',
      render: (_, row) => <Button size="small" type="primary" onClick={() => openScore(row)}>评分</Button>
    }
  ]

  return (
    <>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={users}
        loading={loading}
        pagination={{
          ...pagination,
          onChange: p => { setPagination(prev => ({ ...prev, current: p })); fetchUsers(p - 1) }
        }}
      />
      <Modal
        title={`为 ${current?.nickname || current?.realName || ''} 评分`}
        open={modal}
        onOk={handleSubmit}
        onCancel={() => setModal(false)}
        okText="提交"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="score" label="分数（0-100）" rules={[{ required: true, message: '请输入分数' }]}>
            <InputNumber min={0} max={100} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

const tabItems = [
  { key: 'video',    label: '视频评分',     children: <ScoreTab type="video" /> },
  { key: 'activity', label: '线下活动评分', children: <ScoreTab type="activity" /> },
  { key: 'mentor',   label: '线下导师评分', children: <ScoreTab type="mentor" /> },
]

export default function Scores() {
  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>评分管理</h2>
      <Tabs items={tabItems} />
    </div>
  )
}
