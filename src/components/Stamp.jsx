// 이 사이트의 대표 연출: 도장 찍히듯 내려앉는 "정답!"
export default function Stamp({ name, answer, action }) {
  return (
    <div className="stamp-layer" role="dialog" aria-modal="true" aria-label="정답">
      <div className="stamp-wrap">
        <div className="stamp">
          <span className="stamp-ring" aria-hidden="true" />
          <span className="stamp-text">정답!</span>
        </div>
        <div className="stamp-info">
          {name && <p className="stamp-name">{name}</p>}
          {answer && <p className="stamp-answer">{answer}</p>}
          {action}
        </div>
      </div>
    </div>
  )
}
