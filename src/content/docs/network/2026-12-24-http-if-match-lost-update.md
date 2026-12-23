---
title: "ETag와 If-Match로 동시 수정 충돌 방지하기"
description: "HTTP 조건부 요청이 갱신 손실을 방지하는 원리와 PostgreSQL 조건부 UPDATE, 프론트엔드의 충돌 처리 방법을 정리한다."
updatedAt: 2026-12-24
---

## 핵심 요약

두 사람이 같은 데이터를 조회하고 서로 다른 내용을 저장하면, 나중에 저장한 요청이 먼저 저장한 내용을 덮어쓸 수 있다. 이를 갱신 손실(lost update)이라고 한다. HTTP의 ETag와 If-Match를 이용하면 클라이언트가 읽었던 버전을 서버에 전달할 수 있고, 서버는 그 버전이 아직 유효할 때만 변경을 적용할 수 있다.

## 저장 버튼을 눌렀는데 다른 사람의 수정이 사라지는 이유

여러 직원이 사용하는 업무 시스템에 프로젝트 수정 화면이 있다고 가정하자. 프로젝트 이름은 'A 프로젝트', 예산은 100만 원이다. 직원 A와 B가 같은 화면을 열고 각자 수정한다.

| 시점 | 직원 A | 직원 B | 서버에 저장된 데이터 |
| --- | --- | --- | --- |
| 1 | 조회 | 조회 | A 프로젝트 / 100만 원 |
| 2 | 예산을 120만 원으로 저장 | 이름 편집 중 | A 프로젝트 / 120만 원 |
| 3 | - | 이름을 B 프로젝트로 변경하고 전체 폼 저장 | B 프로젝트 / 100만 원 |

B는 예산을 바꿀 의도가 없었지만, 화면에 남아 있던 100만 원도 함께 전송했다. 서버가 요청을 그대로 반영하면 A가 수정한 예산이 사라진다. 변경한 필드만 PATCH로 보내면 이 사례의 충돌은 줄어들지만, 두 사람이 동일한 필드를 수정하는 문제까지 해결되지는 않는다.

## ETag는 무엇을 나타낼까?

ETag(Entity Tag)는 서버가 선택한 리소스 표현의 버전을 식별하기 위해 제공하는 값이다. 해시나 버전 번호 등을 이용해 만들 수 있으며, 클라이언트는 그 내부 구조를 해석할 필요가 없다.

예를 들어 다음은 조회 결과의 버전이 7임을 표현하도록 설계한 가상의 API다.

```http
GET /api/projects/42 HTTP/1.1
Host: example.com
```

```http
HTTP/1.1 200 OK
Content-Type: application/json
ETag: "v7"

{"id":42,"name":"A 프로젝트","budget":1000000}
```

실제 API에서는 강한 ETag가 표현 데이터의 변경을 올바르게 구별해야 한다. 단순히 DB 행 버전을 ETag로 사용하려면 응답 표현에 영향을 주는 변경이 모두 해당 버전에 반영된다는 전제가 필요하다. 여러 형식으로 응답하는 경우 표현별 차이도 고려해야 한다.

참고: [RFC 9110 §8.8.3 ETag](https://www.rfc-editor.org/rfc/rfc9110.html#section-8.8.3).

## If-Match를 사용하면 저장 과정이 어떻게 달라질까?

A와 B가 모두 버전 7을 조회했다고 가정한다. A는 예산 변경 요청에 조회할 때 받은 ETag를 담는다.

```http
PATCH /api/projects/42 HTTP/1.1
Host: example.com
Content-Type: application/json
If-Match: "v7"

{"budget":1200000}
```

서버가 버전 7을 확인하고 변경을 반영하면 데이터는 버전 8이 된다. 이후 B가 If-Match: "v7"로 이름 변경을 요청하면 현재 버전과 일치하지 않으므로 해당 변경을 수행하지 않는다. 이 상황에서는 412 Precondition Failed로 응답하도록 API를 설계할 수 있다.

```text
A: GET → v7 → PATCH (If-Match: v7) → 저장 성공
                                         서버 v8
B: GET → v7 → PATCH (If-Match: v7) → 412
```

If-Match에는 강한 비교가 적용된다. W/"v7"처럼 약한 ETag는 동일한 문자열이라도 강한 비교에서 일치하지 않는다. If-Match: *는 현재 표현이 존재하는지를 검사하므로 이전에 읽은 특정 버전을 보호하는 용도로는 적합하지 않다.

표준은 요청한 변경이 이미 적용되었음을 서버가 확인할 수 있는 특수 상황에서는 성공 응답도 허용한다. 위 사례처럼 다른 변경으로 버전이 달라졌을 때는 요청을 거부하는 방식으로 처리한다.

참고: [RFC 9110 §13.1.1 If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1), [MDN: If-Match](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match).

## 서버에서 버전을 확인하고 저장할 때의 주의점

애플리케이션에서 SELECT로 버전을 확인한 다음 조건 없는 UPDATE를 실행하면, 두 명령 사이에 다른 요청이 데이터를 변경할 수 있다. 버전 검증과 갱신이 분리되어 있기 때문이다.

PostgreSQL에서는 버전 조건을 UPDATE의 WHERE 절에 포함하는 방법을 사용할 수 있다. 다음 예제는 하나의 행이 프로젝트를 나타내고, 모든 변경 경로가 version을 함께 증가시키며, 인증과 권한 검사가 끝났다고 가정한다.

```sql
UPDATE projects
SET budget = $1,
    version = version + 1
WHERE id = $2 AND version = $3
RETURNING id, budget, version;
```

파라미터는 각각 변경할 예산, 프로젝트 ID, 요청에서 확인한 기존 버전이다. 기본 Read Committed 격리 수준에서 같은 행에 대한 경쟁 UPDATE가 발생하면 후속 요청은 선행 변경 완료 후 갱신된 행에 WHERE 조건을 다시 평가한다. 이미 버전이 증가했다면 해당 행이 수정되지 않는다.

반환된 행이 없다면 버전 불일치 외에도 리소스 삭제 등 다른 원인이 있는지 구분해 응답해야 한다. 더 높은 격리 수준에서는 직렬화 실패와 같은 DB 오류도 별도로 처리해야 한다. 이 예제는 미실행 설계 예시이며 여러 행에 걸친 제약 조건이나 권한 검사를 대체하지 않는다.

참고: [PostgreSQL UPDATE](https://www.postgresql.org/docs/current/sql-update.html), [PostgreSQL Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html).

## 프론트엔드에서는 충돌을 어떻게 처리할까?

React 폼이라면 조회 시 ETag와 원본 데이터를 함께 보관하고, 수정 요청에 해당 ETag를 넣는다. 다음은 동일 출처의 가상 API가 강한 ETag를 제공하고 If-Match를 구현했다고 가정한 미실행 예제다.

```javascript
async function saveProject(id, changes, etag) {
  if (!etag || etag.startsWith('W/')) {
    throw new Error('저장에 필요한 강한 ETag가 없습니다.');
  }

  const response = await fetch('/api/projects/' + id, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'If-Match': etag,
    },
    body: JSON.stringify(changes),
  });

  if (response.status === 412) {
    return { kind: 'conflict' };
  }

  if (!response.ok) {
    throw new Error('저장 실패: ' + response.status);
  }

  return { kind: 'saved' };
}
```

412를 받으면 사용자가 입력한 값을 보존한 상태에서 최신 데이터를 다시 조회한다. 원본 값, 사용자의 변경 값, 서버의 최신 값을 비교하여 충돌한 항목을 보여줄 수 있다. 최신 ETag를 받은 뒤 이전 변경을 무조건 재전송하면 방지하려던 덮어쓰기가 다시 발생한다. 저장 성공 후에도 다음 수정에 사용할 최신 ETag를 확보해야 한다.

다른 출처의 API라면 CORS 설정에 따라 If-Match 요청 헤더 허용과 ETag 응답 헤더 노출도 필요하다.

## 캐시 검증과 수정 충돌 방지의 차이

| 헤더 | 대표적인 용도 | 조건을 충족하지 못한 경우 |
| --- | --- | --- |
| If-None-Match | GET 시 캐시가 최신인지 검사 | 일치하면 304 Not Modified |
| If-Match | 수정 요청이 예상한 버전에 적용되는지 검사 | 불일치 시 일반적으로 412 Precondition Failed |

캐시 재검증은 불필요한 응답 본문 전송을 줄이고, 수정 전제 조건은 다른 사용자의 변경을 보호한다. ETag를 사용하더라도 조회나 검증 요청 자체가 없어지는 것은 아니다.

편집 충돌이 드문 업무 화면에서는 이렇게 저장 시점에 충돌을 검출하는 낙관적 동시성 제어를 고려할 수 있다. 여러 사용자가 자주 동일 데이터를 편집한다면 충돌 해소 UI와 자동 병합 가능 여부까지 설계해야 한다.

참고: [MDN HTTP conditional requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Conditional_requests).

## 면접 질문

1. PATCH로 변경 필드만 보내면 갱신 손실 문제를 완전히 해결할 수 있을까?
2. ETag를 SELECT로 비교한 뒤 별도 UPDATE를 수행하는 방식은 왜 안전하지 않을 수 있을까?
3. If-Match 요청이 412를 반환했을 때 최신 ETag를 받아 자동 재시도하면 어떤 문제가 발생할까?

### 해설

1. 서로 다른 필드를 변경하면 덮어쓰기 가능성을 줄일 수 있지만 같은 필드를 변경하면 여전히 충돌한다. 어떤 버전을 기준으로 수정했는지도 검사해야 한다.
2. 조회와 쓰기 사이에 다른 요청이 값을 변경할 수 있다. 조건부 UPDATE 또는 적절한 트랜잭션과 잠금을 이용해 검사와 쓰기를 연결해야 한다.
3. 이전 버전을 기준으로 작성한 값을 최신 버전에 적용하게 되어 다른 사용자의 변경을 다시 덮어쓸 수 있다. 원본, 최신 데이터, 사용자 입력의 차이를 확인한 후 저장 여부를 결정해야 한다.
