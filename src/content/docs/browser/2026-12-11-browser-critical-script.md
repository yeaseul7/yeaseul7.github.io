---
title: "브라우저 초기 로딩 최적화: critical-script, Promise와 이벤트 루프"
description: "React SPA의 API 요청 시작 시점, 응답 스트림, 이벤트 루프와 사전 요청 재사용 원리를 정리한다."
updatedAt: 2026-12-11
---

배달의민족의 critical-script 사례를 읽다가 API를 HTML에서 먼저 호출하는 것만으로 왜 로딩이 빨라지는지 궁금해졌다. 브라우저가 스크립트를 실행하는 시점부터 Promise와 응답 스트림을 재사용하는 방법까지 살펴봤다.

## 30초 복습

- API 응답 시간 자체를 줄이지 않아도 번들 로딩과 API 요청을 겹치게 하면 초기 로딩이 빨라질 수 있다.
- 인라인 스크립트는 HTML 파싱 중 실행된다. fetch는 Promise를 반환하고 네트워크 응답을 기다리지 않고 다음 코드로 넘어간다.
- 같은 Promise를 여러 번 기다릴 수 있지만, 같은 Response 본문은 두 번 소비할 수 없다.
- await은 함수 실행을 중단한다. 이미 완료된 Promise를 무한히 기다리면 Microtask Starvation이 발생할 수 있다.
- 사전 요청은 공통 API 계층에서 재사용하되 인증 상태 등 요청 조건을 구분해야 한다.

## HTML에서 화면까지

URL을 입력하면 필요한 경우 DNS를 조회하고 서버에 연결해 HTTP 요청을 보낸다. 응답 HTML을 브라우저가 파싱하면서 DOM을 구성하고 CSS를 읽어 CSSOM을 만든다. 스타일 계산, Layout, Paint, Composite를 거쳐 화면이 표시된다. React는 이 과정에서 DOM을 변경하는 애플리케이션 라이브러리다. DOM과 CSSOM의 구성 및 실제 페인팅은 브라우저가 담당한다.

일반적인 CSR 방식의 React SPA는 HTML을 받아도 데이터를 포함한 화면을 바로 그릴 수 없는 경우가 있다. 번들을 내려받고 모듈을 실행한 뒤 컴포넌트에서 API를 호출하기 때문이다. 각 작업이 앞선 작업을 기다리는 관계가 Network Waterfall을 만든다.

[MDN의 Critical Rendering Path](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path)

## 스크립트는 언제 실행되는가?

| 종류 | 다운로드 중 HTML 파싱 | 실행 조건 |
| --- | --- | --- |
| 일반 외부 스크립트 | 중단 | 다운로드 후 실행 |
| async | 계속 | 준비되는 즉시 실행, 선언 순서 보장 없음 |
| defer | 계속 | 파싱 완료 후 선언 순서대로 실행 |
| 일반 인라인 스크립트 | 별도 다운로드 없음 | 파싱 중 실행 |
| type=module (async 없음) | 계속 | 파싱 완료 및 모듈 의존성 준비 후 실행 |

일반적인 파서 삽입 스크립트는 document.write처럼 파싱 과정에 영향을 줄 수 있어 파서를 차단한다. async는 의존 관계가 있는 두 스크립트에 사용하면 참조 오류가 생길 수 있다. defer 또는 모듈 import로 순서를 관리할 수 있다.

HTML 파싱이 차단되어도 이미 받은 HTML을 사전 탐색하는 Preload Scanner가 뒤쪽 리소스를 발견해 다운로드를 시작할 수 있다. 따라서 긴 인라인 연산이 파서를 멈춘다고 해서 모든 네트워크 통신도 중단되는 것은 아니다. 다만 메인 스레드에서 실행할 다음 코드와 화면 표시가 지연된다.

[MDN script](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script), [web.dev Preload Scanner](https://web.dev/articles/preload-scanner)

## critical-script가 줄이는 대기 시간

```html
<script>
  window.initialData = fetch('/api/products')
    .then(response => response.json());
</script>
<script type="module" src="/main.js"></script>
```

fetch를 호출하면 브라우저의 네트워크 계층에서 요청을 처리하고 Promise를 반환한다. JavaScript는 응답을 기다리며 메인 스레드를 붙잡지 않는다. 인라인 코드가 종료되면 HTML 파싱을 재개하고 모듈 로딩도 진행할 수 있다.

```text
기존: 번들 준비 500ms → API 800ms → 데이터 준비
개선: 번들 준비 500ms ─┐
      API 요청 800ms ──┴→ 데이터 준비
```

두 작업을 완전히 겹치게 할 수 있다고 가정하면 1,300ms가 약 800ms로 줄어든다. 실제 측정값은 아니며 HTML 수신, 렌더링, 네트워크 경쟁 등은 생략했다. main.js 최상단에서 요청하더라도 모듈 준비 시간을 기다려야 하고 useEffect에서 호출하면 커밋 이후까지 기다린다.

[배민의 사례](https://techblog.woowahan.com/27864/)는 초기 로딩의 임계 경로를 줄이는 접근이다. 인라인 코드의 크기와 실행 비용을 작게 유지해야 하며 모든 API를 무조건 앞당길 필요는 없다. LCP는 화면에서 가장 큰 콘텐츠 요소가 표시되는 시점에 관한 지표이므로 API 요청 시간의 감소만으로 개선을 확정할 수 없다.

[React useEffect](https://react.dev/reference/react/useEffect)

## Promise는 공유할 수 있는데 Response는 왜 두 번 읽을 수 없을까?

처음에는 같은 Promise를 기다리면 두 컴포넌트 모두 response.json()으로 데이터를 읽을 수 있다고 생각했다. Promise가 반환한 Response 객체는 동일하지만 본문은 소비되는 스트림이다.

```js
const promise = fetch('/api/products');
const a = await promise;
const b = await promise;
console.log(a === b); // 예상: true
await a.json();
await b.json(); // 정상적인 본문이 있는 응답이라면 TypeError
```

fetch는 응답 헤더가 준비되면 Response를 제공한다. json()은 본문을 끝까지 읽고 파싱한다. Response의 body는 일반적으로 ReadableStream이며, 읽은 데이터는 자동으로 처음부터 재생되지 않는다.

여러 소비자에게 데이터를 제공하려면 JSON 파싱까지 포함한 Promise를 공유할 수 있다.

```js
const promise = fetch('/api/products').then(r => r.json());
const a = await promise;
const b = await promise;
console.log(a === b); // 예상: true
```

JSON 결과가 객체라면 동일한 참조를 공유하므로 직접 변경할 때 다른 소비자에게도 영향이 간다. React의 화면 갱신까지 자동으로 일어난다는 뜻은 아니다.

## ReadableStream과 점진적 처리

AI 응답처럼 데이터가 조금씩 도착하는 상황에서 response.json()은 전체 본문이 완료될 때까지 결과를 제공하지 않는다. 텍스트 스트림을 직접 처리하려면 다음과 같이 읽을 수 있다.

```js
const response = await fetch('/api/chat');
const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  console.log(decoder.decode(value, { stream: true }));
}
console.log(decoder.decode());
```

value는 바이트 조각이고 done은 종료 여부다. 실제 네트워크 조각은 글자나 메시지 단위와 일치하지 않는다. TextDecoder의 스트리밍 옵션은 멀티바이트 문자가 조각 경계에서 나뉘는 경우를 처리하는 데 필요하다. 예제는 본문이 있는 정상적인 텍스트 응답을 가정한다.

[MDN Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch), [ReadableStream](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStream)

## await이 있어도 화면이 멈출 수 있다

처음에는 while문이 끝나지 않으면 메인 스레드를 계속 점유할 것이라고 생각했다. 하지만 reader.read()가 pending Promise를 반환할 때 await은 현재 async 함수의 실행을 중단한다. 데이터가 도착할 때까지 다른 Task와 렌더링을 처리할 기회가 생긴다.

```js
setTimeout(() => console.log('A'), 0);
Promise.resolve().then(() => console.log('B'));
console.log('C');
```

예상 출력은 C, B, A다. 처음에는 B가 먼저 실행된다고 생각했지만 Microtask는 실행 중인 동기 코드를 선점하지 않는다. 현재 Task의 동기 코드가 끝나고 Microtask를 처리한 뒤 다음 Task로 넘어간다.

| 반복 구조 | 다른 작업에 실행 기회를 주는가 |
| --- | --- |
| 동기 무한 반복 | 아니오 |
| await Promise.resolve() 무한 반복 | 아니오. Microtask가 계속 생성됨 |
| await reader.read() 반복 | 데이터 대기가 발생하면 가능 |
| await new Promise(r => setTimeout(r, 0)) 반복 | Task를 거쳐 재개하므로 가능 |

이미 완료된 Promise를 기다리는 무한 반복은 Microtask Queue를 계속 채워 클릭이나 렌더링을 지연시킬 수 있다. 이를 Microtask Starvation이라고 한다. 스트림도 버퍼에 데이터가 연속적으로 준비되어 있으면 긴 Microtask 처리 구간이 생길 수 있다.

setTimeout 방식은 타이머 콜백이 Task로 실행된 다음 Promise를 완료시키고 Microtask에서 함수를 재개한다. 사용자 입력이 언제나 먼저 처리된다는 보장은 없다.

[MDN Microtask guide](https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide)

## preload와 인라인 fetch 중 무엇을 선택할까?

preload는 브라우저에 리소스를 미리 가져오도록 알려주는 선언적 방식이다. 스크립트를 다운로드하더라도 실행까지 수행하는 것은 아니다. API를 preload한 경우 이후 fetch의 요청 조건이 일치하면 사전 로딩된 응답을 활용할 수 있다.

인라인 fetch는 URL이나 Authorization 헤더를 동적으로 설정하고 Promise를 직접 관리할 수 있다. 인증이나 요청 설정을 세밀하게 제어해야 한다면 이 방식이 적합할 수 있다. 인라인 스크립트가 실행되는 동안에는 파서가 차단되므로 연산량은 작아야 한다.

[MDN preload](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/preload)

## 요청 재사용은 어느 계층에서 처리할까?

브라우저가 네트워크를 담당한다고 해서 공통 API 함수가 무의미한 것은 아니다. 실제 요청을 보낼지 기존 Promise를 사용할지는 애플리케이션에서 결정할 수 있다. 컴포넌트마다 window에 저장된 Promise를 확인하기보다 공통 API 계층에서 관리하면 기존 호출부를 유지할 수 있다.

```js
// 인라인 스크립트
window.prefetched = new Map();
window.prefetched.set(
  '/api/products',
  fetch('/api/products').then(r => r.json())
);

// 공통 API 함수
async function get(url) {
  if (window.prefetched?.has(url)) {
    const promise = window.prefetched.get(url);
    window.prefetched.delete(url);
    return promise;
  }
  return fetch(url).then(r => r.json());
}
```

이 예제는 단일 소비를 위한 사전 요청 재사용의 개념을 보여준다. 동시 요청 전체를 중복 제거하는 캐시는 아니다. 운영 코드에서는 HTTP 오류 처리와 실패 시 정책, 요청 조건을 고려해야 한다.

특히 동일한 URL이라도 Authorization이 다르면 응답이 달라질 수 있다. Method, URL 및 쿼리, 응답에 영향을 주는 헤더와 본문, 인증 컨텍스트 등을 기준으로 재사용 가능성을 판단해야 한다. 다른 사용자의 데이터를 재사용해서는 안 된다. 요청의 의미가 동일하고 재사용해도 안전한 경우에만 공유한다.

## 복습 질문

1. 인라인 fetch와 main.js 최상단 fetch의 시작 시점이 다른 이유는?
2. 동일한 fetch Promise를 기다리는 두 소비자가 각각 json()을 호출하면 어떻게 되는가?
3. pending Promise를 기다리는 반복문과 이미 완료된 Promise를 기다리는 무한 반복문의 차이는?
4. HTML 파싱이 멈춰도 외부 스크립트 다운로드가 진행될 수 있는 이유는?
5. URL이 같은 사전 요청을 언제 재사용하면 안 되는가?

## 복습 해설

1. 인라인 코드는 파싱 도중 실행되고 모듈 코드는 모듈 그래프의 준비와 평가를 기다린다. API와 번들의 대기 시간을 겹칠 수 있다.
2. Response 객체는 같고 첫 json()이 스트림을 소비한다. JSON 파싱 결과의 Promise를 공유하면 된다.
3. pending 상태에서는 재개 작업이 아직 큐에 들어가지 않는다. 이미 완료된 Promise의 무한 반복은 재개 작업을 계속 생성해 다른 Task를 지연시킨다.
4. Preload Scanner가 이미 수신한 마크업에서 리소스를 찾아 네트워크 요청을 시작할 수 있다.
5. 인증 상태나 요청 조건이 달라 응답의 의미가 달라지거나 재사용이 안전하지 않을 때다.
