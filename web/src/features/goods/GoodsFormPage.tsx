import { useId, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { Goods, GoodsInput } from '../../api/types'
import { DeleteButton } from '../../components/DeleteButton'
import { Field } from '../../components/Field'
import { PageHeader } from '../../components/PageHeader'
import { PhotoPicker } from '../../components/PhotoPicker'
import { Stepper } from '../../components/Stepper'
import { numberOrNull } from '../../lib/format'
import { categoriesOf } from './category'
import { useCreateGoods, useDeleteGoods, useGoods, useGoodsList, useUpdateGoods } from './hooks'

/** 굿즈 등록(/goods/new)과 수정(/goods/:goodsId/edit)을 같이 해요. */
export function GoodsFormPage() {
  const { goodsId } = useParams()
  return goodsId === undefined ? <GoodsForm /> : <GoodsEditLoader key={goodsId} goodsId={Number(goodsId)} />
}

/** 수정할 굿즈를 불러온 다음 입력칸을 채워서 보여 줘요. */
function GoodsEditLoader({ goodsId }: { goodsId: number }) {
  const { data: goods, error } = useGoods(goodsId)
  if (goods) return <GoodsForm goods={goods} />
  return (
    <div className="page">
      <PageHeader title="굿즈 수정" back="/goods" />
      {error ? (
        <p className="form-error" role="alert">
          {toAppError(error).message}
        </p>
      ) : (
        <p className="muted">불러오는 중…</p>
      )}
    </div>
  )
}

/**
 * 등록할 때 [저장하고 하나 더]를 누르면 카테고리·가격은 남기고 이름·수량·사진만 비워요.
 * 엽서 4종처럼 같은 카테고리를 연달아 넣을 때 써요. 사진은 굿즈마다 따로 넣어요.
 * 2026-12-08 사용자: "4개를 등록하면 ... 카테고리별로 모아서", "사진은 각각 넣어야돼"
 */
function GoodsForm({ goods }: { goods?: Goods }) {
  const navigate = useNavigate()
  const list = useGoodsList()
  const createGoods = useCreateGoods()
  const updateGoods = useUpdateGoods()
  const deleteGoods = useDeleteGoods()
  const [category, setCategory] = useState(goods?.category ?? '')
  const [name, setName] = useState(goods?.name ?? '')
  const [price, setPrice] = useState(goods ? String(goods.price) : '')
  const [made, setMade] = useState(goods?.made ?? 0)
  /** 'keep'이면 사진을 안 건드렸어요. File은 새 사진, null은 뺐어요. */
  const [photo, setPhoto] = useState<File | null | 'keep'>('keep')
  /** [저장하고 하나 더]로 방금 등록한 이름들. 바뀌면 사진 고르기도 새로 그려요 */
  const [added, setAdded] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const madeId = useId()
  const saving = createGoods.isPending || updateGoods.isPending
  const categories = categoriesOf(list.data ?? [])

  /** 입력칸을 확인해요. 잘못됐으면 안내를 띄우고 null */
  function read(): GoodsInput | null {
    const priceValue = numberOrNull(price)
    if (!name.trim()) {
      setError('굿즈 이름을 적어 주세요.')
      return null
    }
    if (priceValue === null || !Number.isInteger(priceValue) || priceValue < 0) {
      setError('가격은 0 이상의 숫자로 적어 주세요.')
      return null
    }
    return { name: name.trim(), price: priceValue, category: category.trim() || null, made }
  }

  async function save(again: boolean) {
    setError(null)
    const input = read()
    if (!input) return
    try {
      if (goods) {
        await updateGoods.mutateAsync({ ...input, goodsId: goods.goodsId, photo })
        navigate('/goods', { replace: true })
        return
      }
      await createGoods.mutateAsync({ ...input, photo: photo === 'keep' ? null : photo })
      if (!again) {
        navigate('/goods', { replace: true })
        return
      }
      setAdded((a) => [...a, input.name])
      setName('')
      setMade(0)
      setPhoto('keep')
      nameRef.current?.focus()
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void save(false)
  }

  return (
    <div className="page">
      <PageHeader title={goods ? '굿즈 수정' : '굿즈 등록'} back="/goods" />

      {added.length > 0 && (
        <div className="card added-note" role="status">
          <span>
            {category.trim() ? `${category.trim()} ` : ''}
            <strong className="num">{added.length}개</strong> 등록했어요: {added.join(', ')}
          </span>
          <Link to="/goods" replace className="btn btn-ghost">
            다 했어요
          </Link>
        </div>
      )}

      <form className="form" onSubmit={onSubmit}>
        <section className="card form">
          {/* 하나 더 등록하면 새로 그려서, 방금 쓴 카테고리가 고른 버튼으로 보여요 */}
          <CategoryPicker key={`category-${added.length}`} value={category} options={categories} onChange={setCategory} />
          <Field label="이름" required>
            {(id) => (
              <input
                id={id}
                ref={nameRef}
                className="input"
                required
                maxLength={200}
                placeholder="예: 바다, 고양이, 에코백"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            )}
          </Field>
          <Field label="가격" required>
            {(id) => (
              <div className="input-suffix">
                <input
                  id={id}
                  className="input num"
                  inputMode="numeric"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
                <span>원</span>
              </div>
            )}
          </Field>
          <div className="field" role="group" aria-labelledby={madeId}>
            <span id={madeId} className="label">
              만든 수량
            </span>
            <Stepper label="만든 수량" min={0} value={made} onChange={setMade} />
            <span className="hint">재고는 만든 수량에서 입고·페어로 나간 만큼 빼서 세요.</span>
          </div>
          <PhotoPicker
            key={`photo-${added.length}`}
            label="굿즈 사진"
            help="굿즈 목록과 페어에서 보여요."
            square
            initialUrl={goods?.photoUrl ?? null}
            onChange={setPhoto}
          />
        </section>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
          {saving
            ? photo instanceof File
              ? '사진 올리고 저장하는 중…'
              : '저장하는 중…'
            : goods
              ? '수정한 내용 저장'
              : '굿즈 등록하기'}
        </button>
        {!goods && (
          <button type="button" className="btn btn-outline btn-block" disabled={saving} onClick={() => save(true)}>
            저장하고 {category.trim() ? `${category.trim()} ` : ''}하나 더 등록
          </button>
        )}

        {goods && (
          <DeleteButton
            label="이 굿즈 지우기"
            warning="페어나 입고 기록이 있는 굿즈는 지울 수 없어요."
            onDelete={async () => {
              await deleteGoods.mutateAsync(goods.goodsId)
              navigate('/goods', { replace: true })
            }}
          />
        )}
      </form>
    </div>
  )
}

/** 카테고리: 이미 쓴 것은 눌러서 고르고(다시 누르면 빼기), 없으면 [+ 새로 적기] */
function CategoryPicker({
  value,
  options,
  onChange,
}: {
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  const labelId = useId()
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [writing, setWriting] = useState(false)
  const showInput = writing || options.length === 0 || (value !== '' && !options.includes(value))

  return (
    <div className="field" role="group" aria-labelledby={labelId}>
      <span id={labelId} className="label">
        카테고리
      </span>
      {options.length > 0 && (
        <div className="chip-row">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              className="check-pill"
              aria-pressed={value === opt}
              onClick={() => {
                setWriting(false)
                onChange(value === opt ? '' : opt)
              }}
            >
              {opt}
            </button>
          ))}
          <button
            type="button"
            className="check-pill"
            aria-pressed={showInput && !options.includes(value)}
            onClick={() => {
              setWriting(true)
              if (options.includes(value)) onChange('')
              requestAnimationFrame(() => inputRef.current?.focus())
            }}
          >
            + 새로 적기
          </button>
        </div>
      )}
      {showInput && (
        <input
          id={inputId}
          ref={inputRef}
          className="input"
          maxLength={50}
          aria-labelledby={labelId}
          placeholder="예: 엽서, 스티커"
          value={value}
          onChange={(e) => {
            setWriting(true)
            onChange(e.target.value)
          }}
        />
      )}
      <span className="hint">같은 카테고리끼리 굿즈 목록에서 묶여요. 비워 두면 '카테고리 없음'이에요.</span>
    </div>
  )
}
