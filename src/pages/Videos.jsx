import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, InputNumber, Switch, message } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import request from '../api/request'

export default function Videos() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState(false)
  const [form] = Form.useForm()

  const fetchData = () => {
    setLoading(true)
    request.get('/api/admin/videos?page=0&size=100').then(res => {
      if (res.code === 200) setData(res.data.content || [])
    }).catch(() => setData([])).finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [])

  const handleSubmit = async () => {
    const values = await form.validateFields()
    await request.post('/api/admin/videos', values)
    message.success('视频添加成功')
    setModal(false)
    form.resetFields()
    fetchData()
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '标题', dataIndex: 'title' },
    { title: '说明', dataIndex: 'description', ellipsis: true },
    { title: '学分', dataIndex: 'credit' },
    { title: '时长(秒)', dataIndex: 'duration' },
    { title: '发布时间', dataIndex: 'createdAt', render: v => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2>视频管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModal(true)}>添加视频</Button>
      </div>
      <Table rowKey="id" columns={columns} dataSource={data} loading={loading} />
      <Modal title="添加视频" open={modal} onOk={handleSubmit} onCancel={() => { setModal(false); form.resetFields() }}>
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="视频标题" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="videoUrl" label="视频URL" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="coverUrl" label="封面URL"><Input /></Form.Item>
          <Form.Item name="description" label="视频说明"><Input.TextArea rows={3} /></Form.Item>
          <Form.Item name="duration" label="视频时长(秒)"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="credit" label="学分" initialValue={0}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="enabled" label="启用" valuePropName="checked" initialValue={true}><Switch /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
