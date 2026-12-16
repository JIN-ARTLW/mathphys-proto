# 콘텐츠 작성 가이드

레슨, 문제, 기초 다리는 전부 `content/` 폴더의 **YAML 파일**에만 씁니다.
코드는 건드리지 않아도 됩니다. 저장하면 자동으로 검사하고 화면이 새로 고쳐집니다.

```
content/
  course-physics.yaml      과정 → 단원 → 레슨 순서
  lessons/osc-1.yaml       레슨 하나 = 파일 하나 (파일 이름 = id)
  bridges/slope.yaml       기초 다리 하나 = 파일 하나 (파일 이름 = id)
```

## 작업 순서

1. 개발 서버를 켭니다: `npm run dev` → 브라우저에서 `http://localhost:5173`
2. YAML을 고치고 저장합니다. 틀린 곳이 있으면 브라우저에 **빨간 오류 화면**이 뜹니다. 파일, 카드, 항목 이름이 함께 나와요.
3. 고친 카드로 바로 이동해서 확인합니다:
   - `?lesson=osc-1&card=eom` → 그 카드부터 시작
   - `?bridge=chain` → 기초 다리 하나만 열기
4. 내보내기 전에 `npm run build`를 돌립니다. 이때 콘텐츠 검사, 타입 검사, 빌드를 모두 합니다.

## 글 쓰는 규칙

| 쓰고 싶은 것 | 이렇게 쓰기 |
|---|---|
| 문장 안의 수식 | `$F=-kx$` |
| 가운데 정렬 큰 수식 | `$$\omega=\sqrt{k/m}$$` |
| 굵게 | `<b>반대</b>` |
| 백슬래시 | 한 번만: `\frac`, `\omega` (JS처럼 두 번 쓰지 않음) |

- 수식은 **빌드할 때 모두 KaTeX로 미리 그려 봅니다**. 오타(`\omgea`)나 괄호 빠짐은 저장하는 순간 오류로 잡혀요.
- 문장에 `:`나 `#`이 들어가서 YAML이 헷갈리면 작은따옴표로 감싸세요: `prompt: '비율: 2배'`
- `[ ]` 한 줄 목록 안에 `{ }`가 든 수식(`\dfrac{k}{m}`)을 쓸 때도 작은따옴표로 감싸세요: `hints: ['$\dfrac{k}{m}$이에요']`
- 블록 `id`는 영문·숫자·하이픈만 써요 (`1.25` ✗ → `q` ✓). 화면에 보이는 건 `tex`/`text`예요.
- 항목 이름을 잘못 쓰면(`stepz`) "인식할 수 없는 키" 오류가 납니다.

## 이해 위주 원칙 (내용을 쓸 때)

이 앱의 목적은 **"따라만 가도 이해되는 것"** 이에요. 암기 없이 한 칸씩 올라갑니다.

- **단정하지 말기.** "원래 그래요" 대신, 정의 → 그림 → 한 단계씩 유도.
- **한 걸음에 하나만.** 개념 카드의 `steps` 하나에는 새 생각 하나만 넣어요.
- **건너뛴 기초는 다리로.** 학생이 막힐 만한 전제(기울기, 극한, 연쇄 법칙…)는 `bridges:`로 연결해요.
- **틀린 답마다 이유.** 오답 블록에는 `mis`(오개념 이름)와 `fb`(왜 틀렸는지)를 꼭 넣어요.

---

## 레슨 파일

```yaml
id: osc-2                # 파일 이름과 같아야 해요 (lessons/osc-2.yaml)
title: 감쇠 진동
minutes: 15              # 홈 화면에 "15분쯤 걸려요"
cards:
  - ...카드들 (아래 4종류)
```

카드는 쓴 순서대로 나와요. 틀린 문제는 레슨 끝에 다시 나옵니다.

### 1. 개념 카드 `concept`

그림(선택)과 설명 단계를 하나씩 보여 줍니다. 하트를 쓰지 않아요.

```yaml
  - id: vel
    type: concept
    tag: 새 개념 · 속도 = 기울기
    prompt: 보라 점을 끌어보세요.
    viz: { type: graph, fn: cos, rail: true, height: 200, minHeight: 96 }
    controls:
      - { param: dt, label: 간격, tex: '\Delta t', min: 0.02, max: 2, step: 0.01, value: 1.5 }
    gloss:                         # 기호 설명 칩 (선택)
      - ['\ddot{x}', 가속도]
    steps:
      - 첫 번째 설명. 그냥 문장으로 써도 돼요.
      - text: 두 번째 설명에는 기초 다리 버튼을 달아요.
        bridges: [slope, limit]    # "모르겠어요?" 버튼
      - text: Δt를 줄여 봐요.
        do: shrinkDt               # 이 단계에서 그림이 Δt를 0으로 줄이는 애니메이션
```

### 2. 빈칸 카드 `slots`

블록을 끌어서 식이나 문장의 빈칸을 채웁니다.

```yaml
  - id: omega
    type: slots
    tag: 유도 · 각진동수
    prompt: 빈칸을 채워 $\omega$를 완성하세요.
    template:                      # 왼쪽부터 차례로 그려짐
      - tex: '\omega='             # 고정 수식
      - sqrtfrac                   # √(□/□)  → 빈칸 2개
    # 다른 모양: slot (빈칸 1개), frac (□/□ 빈칸 2개), text: '글자'
    blocks:
      - { id: k, tex: k }
      - { id: m, tex: m }
      - { id: g, tex: g, mis: 엉뚱한 상수, fb: '$g$는 중력이에요. 용수철엔 안 나와요.' }
    answers: [[k, m]]              # 빈칸 순서대로. 정답이 여러 개면 [[k, m], [...]]
    answer: '$\omega=\sqrt{k/m}$'  # 틀렸을 때 보여줄 정답
    rules:                         # (선택) 특정 실수에 맞춤 설명. 위에서부터 먼저 맞는 것
      - { is: [m, k], mis: 분자·분모 뒤바뀜, fb: 위아래가 바뀌었어요. }
      # has: g      → 이 블록을 골랐으면
      # firstNot: a → 첫 칸이 a가 아니면
    otherwise: { mis: 기타, fb: 다시 생각해 봐요. }   # (선택) 아무 규칙에도 안 맞을 때
    hints: [첫 번째 힌트, 두 번째 힌트]
    explain: 맞았을 때 보여줄 해설
    bridges: [unit]                # 틀렸을 때 "기초부터 보기" 버튼
    viz: { type: spring, onAnswer: restart }       # (선택) 그림
```

**채점 순서:** 정답 목록 → `rules` → 고른 블록의 `mis`/`fb` → `otherwise`

### 3. 순서 카드 `order`

유도 단계 카드를 순서대로 놓습니다. `boss: true`면 보스전 연출이 붙어요.

```yaml
  - id: boss
    type: order
    boss: true
    tag: 보스전 · 유도 순서
    prompt: 순서대로 놓으세요.
    blocks:
      - { id: a, label: 훅의 법칙, tex: 'F=-kx' }
      - { id: b, label: 뉴턴 2법칙, tex: 'F=m\ddot{x}' }
    answers: [[a, b]]
    answer: 훅 → 뉴턴
    explain: ...
```

### 4. 틀린 줄 찾기 `fix`

유도 과정에서 틀린 줄을 고르고(1단계), 블록으로 그 줄을 고칩니다(2단계).

```yaml
  - id: fix
    type: fix
    tag: 오류 찾기
    prompt: 어느 줄이 틀렸을까요?
    lines: ['m\ddot{x}=-kx', '\ddot{x}=-\frac{k}{m}x', '\omega^2=\frac{m}{k}']
    wrongLine: 3                   # 1부터 셉니다
    wrongPick: { fb: 그 줄은 맞아요., answer: '3번 줄' }   # 맞는 줄을 골랐을 때
    hints: [...]
    repair:                        # 2단계: 빈칸 카드와 같은 항목들
      prompt: 3번 줄을 고쳐 보세요.
      template: [{ tex: '\omega^2=' }, slot]
      blocks: [...]
      answers: [[...]]
      answer: ...
      explain: ...
```

---

## 그림 `viz`

모든 그림에 공통: `height`(기본 높이), `minHeight`(화면이 작을 때 줄어드는 최소 높이), `onAnswer`.

| type | 무엇 | 주요 항목 | 슬라이더 `param` |
|---|---|---|---|
| `spring` | 용수철 상자 | `x0`, `drag`, `force`(힘 화살표), `energy`(에너지 막대), `autostart`, `rows`(여러 상자), `readout: period`, `restartOnChange` | `k`, `m` |
| `graph` | 위치-시간 그래프 + 할선/접선 | `fn: cos/sin/negsin`, `label`, `color: blue/green`, `rail`, `t0`, `dt`, `hide` | `dt`, `t0` |
| `wave` | $\cos\omega t$ | `mode: slope/period`, `w` | `w` |
| `workArea` | 일 = 넓이 | `x` | `x` |
| `circle` | 단위원 | `a`, `arc` | `a` |

`onAnswer` (빈칸 카드에서 확인 누른 뒤):
- `restart` 다시 움직이기
- `reveal` 숨겨 둔 할선/접선 보여주기 (`graph` + `hide: true`)
- `blockForce` 고른 블록의 힘 법칙대로 상자 움직이기 (블록마다 `force: restore/push/square/damp`, `msg`)

---

## 기초 다리 파일

```yaml
id: slope                 # 파일 이름과 같아야 해요 (bridges/slope.yaml)
title: 기울기가 뭐예요?
short: 기울기              # 결과 화면 "이번에 메운 기초"에 나오는 짧은 이름
viz: { type: circle }     # (선택)
controls: [...]           # (선택)
pages:
  - 첫 페이지
  - text: 둘째 페이지
    bridges: [limit]      # 더 아래 기초로 ("이것도 막히면")
check:                    # 마지막 확인 문제 (하트 안 깎임)
  question: 질문
  options:
    - { text: 정답 보기, correct: true }
    - { text: 오답 보기, feedback: 왜 아닌지 }
  explain: 맞혔을 때 설명
```

## 과정 파일

```yaml
id: physics
title: 물리
units:
  - id: osc
    title: 진동과 파동
    tag: 고전역학 · 1단원
    lessons:
      - { id: osc-1, title: 단진동 }
      - { id: osc-2, title: 감쇠 진동 }        # 파일이 아직 없으면 "준비 중"으로 잠김
      - { id: osc-boss, title: 보스, short: B } # 노드에 숫자 대신 B
```

앞 레슨을 끝내야 다음 레슨이 열립니다.

## 검사가 잡아 주는 것

- YAML 문법 (몇 번째 줄인지)
- 빠진 항목, 잘못된 값, 오타 난 항목 이름
- 모든 수식의 KaTeX 오류, `$` 짝 안 맞음
- 없는 블록·기초 다리·레슨을 가리키는 id
- 정답 길이와 빈칸 개수가 다름
- 그림에 없는 슬라이더 이름
- 경고(빌드는 됨): 오답 블록에 설명 없음, 과정에 안 들어간 레슨, 아직 없는 레슨
