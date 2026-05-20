import { useState, useCallback } from 'react'
import { Modal, Slider, Button } from 'antd'
import Cropper from 'react-easy-crop'

// 将图片按裁剪框输出为 blob
function getCroppedBlob(imageSrc, cropPixels) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = imageSrc
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = cropPixels.width
      canvas.height = cropPixels.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(
        img,
        cropPixels.x, cropPixels.y, cropPixels.width, cropPixels.height,
        0, 0, cropPixels.width, cropPixels.height
      )
      canvas.toBlob(b => b ? resolve(b) : reject(new Error('裁剪失败')), 'image/jpeg', 0.92)
    }
    img.onerror = () => reject(new Error('图片加载失败'))
  })
}

export default function ImageCropper({ open, src, aspect, onCancel, onCrop }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [cropPixels, setCropPixels] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const onCropComplete = useCallback((_, p) => setCropPixels(p), [])

  const handleConfirm = async () => {
    if (!cropPixels) return
    setSubmitting(true)
    try {
      const blob = await getCroppedBlob(src, cropPixels)
      const file = new File([blob], `crop-${Date.now()}.jpg`, { type: 'image/jpeg' })
      await onCrop(file)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title="裁剪轮播图"
      open={open}
      onCancel={onCancel}
      width={620}
      footer={[
        <Button key="cancel" onClick={onCancel}>取消</Button>,
        <Button key="ok" type="primary" loading={submitting} onClick={handleConfirm}>确认裁剪</Button>,
      ]}
    >
      <div style={{ position: 'relative', width: '100%', height: 360, background: '#222', borderRadius: 8, overflow: 'hidden' }}>
        {src && (
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        )}
      </div>
      <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 13, color: '#666' }}>缩放</span>
        <Slider min={1} max={3} step={0.01} value={zoom} onChange={setZoom} style={{ flex: 1 }} />
      </div>
      <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>拖动可调整位置，滑块可缩放，框内区域即小程序展示的裁剪结果。</div>
    </Modal>
  )
}
