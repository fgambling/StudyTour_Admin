import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, InputNumber, DatePicker, Tag, Space, Radio, Upload, Descriptions, message } from 'antd'
import { PlusOutlined, UploadOutlined, EditOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import request from '../api/request'
import ImageCropper from '../components/ImageCropper'

const statusMap = { 0: ['未开始', 'default'], 1: ['进行中', 'processing'], 2: ['已结束', 'success'] }
const attendanceMap = { 0: ['未签到', 'default'], 1: ['已签到', 'success'], 2: ['缺席', 'error'] }

// 小程序轮播图实际显示尺寸（750rpx 屏幕减去左右 32rpx padding）：686×320
const CAROUSEL_ASPECT = 686 / 320

export default function Activities() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState(false)
  const [form] = Form.useForm()
  const [imageUrl, setImageUrl] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 })

  // 详情/编辑弹窗
  const [detailModal, setDetailModal] = useState(false)
  const [currentActivity, setCurrentActivity] = useState(null)
  const [editing, setEditing] = useState(false)
  const [editForm] = Form.useForm()
  const [editImageUrl, setEditImageUrl] = useState('')
  const [participants, setParticipants] = useState([])
  const [participantLoading, setParticipantLoading] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])

  // 评分弹窗
  const [scoreModal, setScoreModal] = useState(false)
  const [scoreTarget, setScoreTarget] = useState(null)
  const [scoreForm] = Form.useForm()

  // 裁剪弹窗
  const [cropperOpen, setCropperOpen] = useState(false)
  const [cropperSrc, setCropperSrc] = useState('')
  const [cropTarget, setCropTarget] = useState(null) // 'create' | 'edit'

  const fetchData = (page = 0, filter = statusFilter) => {
    setLoading(true)
    const status = filter !== 'all' ? `&status=${filter}` : ''
    request.get(`/api/admin/activities?page=${page}&size=20${status}`).then(res => {
      if (res.code === 200) {
        setData(res.data.content)
        setPagination(p => ({ ...p, total: res.data.totalElements }))
      }
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchData(0, statusFilter) }, [statusFilter])

  const beforeChoose = (file, target) => {
    const reader = new FileReader()
    reader.onload = () => {
      setCropperSrc(reader.result)
      setCropTarget(target)
      setCropperOpen(true)
    }
    reader.readAsDataURL(file)
    return false
  }

  const handleCropped = async file => {
    const token = localStorage.getItem('admin_token')
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('http://localhost:8080/api/upload/image', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    }).then(r => r.json())
    if (res.code === 200) {
      if (cropTarget === 'create') setImageUrl(res.data)
      else if (cropTarget === 'edit') setEditImageUrl(res.data)
      setCropperOpen(false)
      setCropperSrc('')
      message.success('上传成功')
    } else {
      message.error('上传失败')
    }
  }

  const handleSubmit = async () => {
    const values = await form.validateFields()
    const payload = {
      ...values,
      startTime: values.timeRange?.[0]?.toISOString(),
      endTime: values.timeRange?.[1]?.toISOString(),
      imageUrl,
    }
    delete payload.timeRange
    await request.post('/api/admin/activities', payload)
    message.success('活动发布成功')
    setModal(false)
    form.resetFields()
    setImageUrl('')
    fetchData()
  }

  const openDetail = async row => {
    setCurrentActivity(row)
    setEditing(false)
    setEditImageUrl(row.imageUrl || '')
    setSelectedIds([])
    setDetailModal(true)
    setParticipantLoading(true)
    try {
      const res = await request.get(`/api/admin/activities/${row.id}/participants`)
      if (res.code === 200) setParticipants(res.data)
    } finally {
      setParticipantLoading(false)
    }
  }

  const enterEdit = () => {
    editForm.setFieldsValue({
      title: currentActivity.title,
      content: currentActivity.content,
      requirement: currentActivity.requirement,
      timeRange: [
        currentActivity.startTime ? dayjs(currentActivity.startTime) : null,
        currentActivity.endTime ? dayjs(currentActivity.endTime) : null,
      ],
    })
    setEditImageUrl(currentActivity.imageUrl || '')
    setEditing(true)
  }

  const handleEditSave = async () => {
    const values = await editForm.validateFields()
    const payload = {
      title: values.title,
      content: values.content,
      requirement: values.requirement,
      startTime: values.timeRange?.[0]?.toISOString(),
      endTime: values.timeRange?.[1]?.toISOString(),
      imageUrl: editImageUrl,
    }
    const res = await request.put(`/api/admin/activities/${currentActivity.id}`, payload)
    if (res.code === 200) {
      message.success('保存成功')
      setCurrentActivity(res.data)
      setEditing(false)
      fetchData(pagination.current - 1)
    }
  }

  const updateAttendance = async (participantId, status) => {
    await request.put(`/api/admin/activities/participants/${participantId}/attendance`, { attendanceStatus: status })
    setParticipants(ps => ps.map(p => p.id === participantId
      ? { ...p, attendanceStatus: status, checkedInAt: status === 1 ? new Date().toISOString() : p.checkedInAt }
      : p))
  }

  const bulkUpdateAttendance = async status => {
    if (selectedIds.length === 0) {
      message.warning('请先勾选参与人员')
      return
    }
    await Promise.all(selectedIds.map(id =>
      request.put(`/api/admin/activities/participants/${id}/attendance`, { attendanceStatus: status })
    ))
    const now = new Date().toISOString()
    setParticipants(ps => ps.map(p => selectedIds.includes(p.id)
      ? { ...p, attendanceStatus: status, checkedInAt: status === 1 ? now : p.checkedInAt }
      : p))
    setSelectedIds([])
    message.success(`已批量${status === 1 ? '签到' : '标记缺席'} ${selectedIds.length} 人`)
  }

  const openScore = participant => {
    setScoreTarget(participant)
    scoreForm.resetFields()
    setScoreModal(true)
  }

  const handleScoreSubmit = async () => {
    const values = await scoreForm.validateFields()
    await request.post('/api/admin/scores', {
      userId: scoreTarget.user.id,
      type: 'activity',
      relatedId: currentActivity.id,
      score: values.score,
    })
    message.success('评分成功')
    setScoreModal(false)
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '活动名称', dataIndex: 'title' },
    { title: '开始时间', dataIndex: 'startTime', render: v => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-' },
    { title: '结束时间', dataIndex: 'endTime', render: v => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-' },
    { title: '参与人数', dataIndex: 'participantCount' },
    {
      title: '状态', dataIndex: 'status',
      render: s => { const [l, c] = statusMap[s] || ['未知', 'default']; return <Tag color={c}>{l}</Tag> }
    },
    {
      title: '操作',
      render: (_, row) => <Button size="small" onClick={() => openDetail(row)}>查看详情</Button>
    }
  ]

  const canCheckIn = currentActivity && (currentActivity.status === 1 || currentActivity.status === 2)
  const canScore = currentActivity && currentActivity.status === 2

  const participantColumns = [
    { title: '昵称', dataIndex: ['user', 'nickname'], render: v => v || '-' },
    { title: '姓名', dataIndex: ['user', 'realName'], render: v => v || '-' },
    { title: '手机', dataIndex: ['user', 'phone'], render: v => v || '-' },
    { title: '报名时间', dataIndex: 'joinedAt', render: v => v ? dayjs(v).format('MM-DD HH:mm') : '-' },
    {
      title: '签到状态', dataIndex: 'attendanceStatus',
      render: s => { const [l, c] = attendanceMap[s] || ['未知', 'default']; return <Tag color={c}>{l}</Tag> }
    },
    ...(canCheckIn ? [{
      title: '签到操作',
      render: (_, row) => (
        <Space>
          <Button size="small" type={row.attendanceStatus === 1 ? 'primary' : 'default'}
            onClick={() => updateAttendance(row.id, 1)}>签到</Button>
          <Button size="small" danger={row.attendanceStatus === 2}
            onClick={() => updateAttendance(row.id, 2)}>缺席</Button>
        </Space>
      )
    }] : []),
    ...(canScore ? [{
      title: '评分',
      render: (_, row) => row.attendanceStatus === 1
        ? <Button size="small" type="primary" onClick={() => openScore(row)}>评分</Button>
        : <span style={{ color: '#bbb' }}>-</span>
    }] : [])
  ]

  // 轮播图预览（按小程序实际显示比例裁剪），固定 360×168（686/320）
  const PREVIEW_W = 360
  const PREVIEW_H = Math.round(PREVIEW_W / CAROUSEL_ASPECT) // ≈ 168
  const CarouselPreview = ({ src }) => (
    <div style={{ width: PREVIEW_W, height: PREVIEW_H, borderRadius: 12, overflow: 'hidden', background: '#f0f0f0', position: 'relative', flexShrink: 0 }}>
      {src
        ? <img src={src} alt="" style={{ width: PREVIEW_W, height: PREVIEW_H, objectFit: 'cover', display: 'block' }} />
        : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#bbb', fontSize: 13 }}>无轮播图</div>
      }
    </div>
  )

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <h2 style={{ margin: 0 }}>活动管理</h2>
          <Radio.Group value={statusFilter} onChange={e => setStatusFilter(e.target.value)} optionType="button" buttonStyle="solid">
            <Radio.Button value="all">全部</Radio.Button>
            <Radio.Button value="1">进行中</Radio.Button>
            <Radio.Button value="2">已结束</Radio.Button>
          </Radio.Group>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModal(true)}>发布活动</Button>
      </div>
      <Table rowKey="id" columns={columns} dataSource={data} loading={loading}
        pagination={{ ...pagination, onChange: (p) => { setPagination(prev => ({ ...prev, current: p })); fetchData(p - 1) } }} />

      {/* 发布活动 */}
      <Modal title="发布活动" open={modal} onOk={handleSubmit} onCancel={() => { setModal(false); form.resetFields(); setImageUrl('') }} width={600}>
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="活动名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="content" label="活动详情" rules={[{ required: true }]}>
            <Input.TextArea rows={4} />
          </Form.Item>
          <Form.Item name="timeRange" label="活动时间" rules={[{ required: true, message: '请选择活动时间' }]}>
            <DatePicker.RangePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="requirement" label="活动要求">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item label="轮播图（实际效果如下）">
            <Upload beforeUpload={f => beforeChoose(f, 'create')} showUploadList={false} accept="image/*">
              <Button icon={<UploadOutlined />}>
                {imageUrl ? '重新上传' : '上传图片'}
              </Button>
            </Upload>
            <div style={{ marginTop: 12 }}><CarouselPreview src={imageUrl} /></div>
          </Form.Item>
        </Form>
      </Modal>

      {/* 活动详情 + 参与者 */}
      <Modal
        title={editing ? '编辑活动' : '活动详情'}
        open={detailModal}
        onCancel={() => { setDetailModal(false); setEditing(false) }}
        footer={editing ? (
          <Space>
            <Button onClick={() => setEditing(false)}>取消</Button>
            <Button type="primary" onClick={handleEditSave}>保存</Button>
          </Space>
        ) : null}
        width={900}
      >
        {currentActivity && !editing && (
          <>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
              <Button icon={<EditOutlined />} onClick={enterEdit}>编辑</Button>
            </div>
            <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="活动名称" span={2}>{currentActivity.title}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={statusMap[currentActivity.status]?.[1]}>{statusMap[currentActivity.status]?.[0]}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="参与人数">{currentActivity.participantCount}</Descriptions.Item>
              <Descriptions.Item label="开始时间">{currentActivity.startTime ? dayjs(currentActivity.startTime).format('YYYY-MM-DD HH:mm') : '-'}</Descriptions.Item>
              <Descriptions.Item label="结束时间">{currentActivity.endTime ? dayjs(currentActivity.endTime).format('YYYY-MM-DD HH:mm') : '-'}</Descriptions.Item>
              <Descriptions.Item label="活动详情" span={2}>{currentActivity.content}</Descriptions.Item>
              {currentActivity.requirement && (
                <Descriptions.Item label="活动要求" span={2}>{currentActivity.requirement}</Descriptions.Item>
              )}
              <Descriptions.Item label="轮播图" span={2}>
                <CarouselPreview src={currentActivity.imageUrl} />
              </Descriptions.Item>
            </Descriptions>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontWeight: 500 }}>
                参与人员（{participants.length}）
                {selectedIds.length > 0 && <span style={{ color: '#5B9CF6', marginLeft: 8 }}>已选 {selectedIds.length} 人</span>}
              </div>
              {canCheckIn && (
                <Space>
                  <Button size="small" type="primary" disabled={selectedIds.length === 0}
                    onClick={() => bulkUpdateAttendance(1)}>批量签到</Button>
                  <Button size="small" danger disabled={selectedIds.length === 0}
                    onClick={() => bulkUpdateAttendance(2)}>批量缺席</Button>
                </Space>
              )}
            </div>
            <Table
              rowKey="id"
              size="small"
              columns={participantColumns}
              dataSource={participants}
              loading={participantLoading}
              pagination={false}
              rowSelection={canCheckIn ? {
                selectedRowKeys: selectedIds,
                onChange: keys => setSelectedIds(keys),
              } : undefined}
            />
          </>
        )}

        {currentActivity && editing && (
          <Form form={editForm} layout="vertical">
            <Form.Item name="title" label="活动名称" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="content" label="活动详情" rules={[{ required: true }]}>
              <Input.TextArea rows={4} />
            </Form.Item>
            <Form.Item name="timeRange" label="活动时间" rules={[{ required: true, message: '请选择活动时间' }]}>
              <DatePicker.RangePicker showTime style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="requirement" label="活动要求">
              <Input.TextArea rows={2} />
            </Form.Item>
            <Form.Item label="轮播图（实际效果如下）">
              <Upload beforeUpload={f => beforeChoose(f, 'edit')} showUploadList={false} accept="image/*">
                <Button icon={<UploadOutlined />}>
                  {editImageUrl ? '重新上传' : '上传图片'}
                </Button>
              </Upload>
              <div style={{ marginTop: 12 }}><CarouselPreview src={editImageUrl} /></div>
            </Form.Item>
          </Form>
        )}
      </Modal>

      {/* 评分弹窗 */}
      <Modal
        title={`为 ${scoreTarget?.user?.nickname || scoreTarget?.user?.realName || ''} 评分`}
        open={scoreModal}
        onOk={handleScoreSubmit}
        onCancel={() => setScoreModal(false)}
        okText="提交"
      >
        <Form form={scoreForm} layout="vertical">
          <Form.Item name="score" label="分数（0-100）" rules={[{ required: true, message: '请输入分数' }]}>
            <InputNumber min={0} max={100} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 图片裁剪 */}
      <ImageCropper
        open={cropperOpen}
        src={cropperSrc}
        aspect={CAROUSEL_ASPECT}
        onCancel={() => { setCropperOpen(false); setCropperSrc('') }}
        onCrop={handleCropped}
      />
    </div>
  )
}
