import { useEffect, useState } from 'react'
import { Tabs, Input, Button, message, Spin } from 'antd'
import request from '../api/request'

const types = [
  { key: 'privacy_policy', label: '隐私协议' },
  { key: 'user_agreement', label: '用户协议' },
  { key: 'service_phone', label: '客服电话' },
]

export default function PublicContent() {
  const [contents, setContents] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState({})

  useEffect(() => {
    Promise.all(types.map(t => request.get(`/api/public/${t.key}`).then(res => [t.key, res.data?.content || ''])
      .catch(() => [t.key, ''])
    )).then(entries => {
      setContents(Object.fromEntries(entries))
      setLoading(false)
    })
  }, [])

  const handleSave = async type => {
    setSaving(s => ({ ...s, [type]: true }))
    try {
      await request.put(`/api/admin/public-content/${type}`, { content: contents[type] })
      message.success('保存成功')
    } finally {
      setSaving(s => ({ ...s, [type]: false }))
    }
  }

  if (loading) return <Spin />

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>公共信息维护</h2>
      <Tabs items={types.map(({ key, label }) => ({
        key,
        label,
        children: (
          <div>
            <Input.TextArea
              rows={key === 'service_phone' ? 2 : 15}
              value={contents[key]}
              onChange={e => setContents(c => ({ ...c, [key]: e.target.value }))}
              placeholder={key === 'service_phone' ? '输入客服电话' : `输入${label}内容`}
            />
            <Button type="primary" style={{ marginTop: 12 }} loading={saving[key]} onClick={() => handleSave(key)}>保存</Button>
          </div>
        )
      }))} />
    </div>
  )
}
