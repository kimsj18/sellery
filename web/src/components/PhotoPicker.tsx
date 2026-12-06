import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

/**
 * 사진 고르기 (책 표지, 굿즈 사진). 고른 사진을 미리 보여 주고, 뺄 수 있어요. 올리기는 저장할 때 해요.
 * initialUrl: 고치기 화면에서 지금 사진. onChange(File)은 새 사진, onChange(null)은 사진 빼기예요.
 */
export function PhotoPicker({
  label,
  help,
  square = false,
  initialUrl = null,
  onChange,
}: {
  /** 예: "표지 사진" */
  label: string
  /** 옆에 보여 줄 안내 */
  help: string
  /** 정사각형 틀 (굿즈). 기본은 책 모양(5:7) */
  square?: boolean
  initialUrl?: string | null
  onChange: (file: File | null) => void
}) {
  const frameClass = square ? 'cover-frame cover-frame-square' : 'cover-frame'
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(initialUrl)
  /** 이 화면에서 만든 미리보기 주소 (지금 표지 주소는 버리면 안 돼서 따로 둬요) */
  const objectUrlRef = useRef<string | null>(null)

  /** 미리보기 주소를 새로 만들고 전 주소는 버려요. */
  function pick(file: File | null) {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    objectUrlRef.current = file ? URL.createObjectURL(file) : null
    setPreview(objectUrlRef.current)
    onChange(file)
  }

  // 화면을 떠나면 미리보기 주소를 버려요.
  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    },
    [],
  )

  return (
    <div className="cover-picker">
      {preview ? (
        <div className={frameClass}>
          <img src={preview} alt={label} />
          <button type="button" className="cover-remove" aria-label={`${label} 빼기`} onClick={() => pick(null)}>
            <Icon name="close" size={16} strokeWidth={2.2} />
          </button>
        </div>
      ) : (
        <button type="button" className={`${frameClass} cover-empty`} onClick={() => inputRef.current?.click()}>
          <Icon name="camera" size={22} />
          <span>{label}</span>
        </button>
      )}
      <div className="cover-help">
        <p className="muted">{help}</p>
        {preview && (
          <button type="button" className="btn btn-ghost" onClick={() => inputRef.current?.click()}>
            다른 사진으로
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const picked = e.target.files?.[0]
          if (picked) pick(picked)
          e.target.value = '' // 같은 사진을 다시 골라도 바뀌게
        }}
      />
    </div>
  )
}
