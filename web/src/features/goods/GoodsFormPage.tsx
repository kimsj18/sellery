import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { Goods } from '../../api/types'
import { DeleteButton } from '../../components/DeleteButton'
import { Field } from '../../components/Field'
import { PageHeader } from '../../components/PageHeader'
import { PhotoPicker } from '../../components/PhotoPicker'
import { numberOrNull } from '../../lib/format'
import { useCreateGoods, useDeleteGoods, useGoods, useUpdateGoods } from './hooks'

/** 굿즈 등록(/goods/new)과 고치기(/goods/:goodsId/edit)를 같이 해요. */
export function GoodsFormPage() {
  const { goodsId } = useParams()
  return goodsId === undefined ? <GoodsForm /> : <GoodsEditLoader key={goodsId} goodsId={Number(goodsId)} />
}

/** 고칠 굿즈를 불러온 다음 입력칸을 채워서 보여 줘요. */
function GoodsEditLoader({ goodsId }: { goodsId: number }) {
  const { data: goods, error } = useGoods(goodsId)
  if (goods) return <GoodsForm goods={goods} />
  return (
    <div className="page">
      <PageHeader title="굿즈 고치기" back="/goods" />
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

function GoodsForm({ goods }: { goods?: Goods }) {
  const navigate = useNavigate()
  const createGoods = useCreateGoods()
  const updateGoods = useUpdateGoods()
  const deleteGoods = useDeleteGoods()
  const [name, setName] = useState(goods?.name ?? '')
  const [price, setPrice] = useState(goods ? String(goods.price) : '')
  /** 'keep'이면 사진을 안 건드렸어요. File은 새 사진, null은 뺐어요. */
  const [photo, setPhoto] = useState<File | null | 'keep'>('keep')
  const [error, setError] = useState<string | null>(null)
  const saving = createGoods.isPending || updateGoods.isPending

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const priceValue = numberOrNull(price)
    if (!name.trim()) return setError('굿즈 이름을 적어 주세요.')
    if (priceValue === null || !Number.isInteger(priceValue) || priceValue < 0)
      return setError('가격은 0 이상의 숫자로 적어 주세요.')

    const input = { name: name.trim(), price: priceValue }
    try {
      if (goods) await updateGoods.mutateAsync({ ...input, goodsId: goods.goodsId, photo })
      else await createGoods.mutateAsync({ ...input, photo: photo === 'keep' ? null : photo })
      navigate('/goods', { replace: true })
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <div className="page">
      <PageHeader title={goods ? '굿즈 고치기' : '굿즈 등록'} back="/goods" />

      <form className="form" onSubmit={onSubmit}>
        <section className="card form">
          <PhotoPicker
            label="굿즈 사진"
            help="굿즈 목록과 페어에서 보여요."
            square
            initialUrl={goods?.photoUrl ?? null}
            onChange={setPhoto}
          />
          <Field label="이름" required>
            {(id) => (
              <input
                id={id}
                className="input"
                required
                maxLength={200}
                placeholder="엽서, 스티커, 에코백 등"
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
              ? '고친 내용 저장'
              : '굿즈 등록하기'}
        </button>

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
