# GitHub 블로그에 게시

저장소는 `yeaseul7/yeaseul7.github.io`, 브랜치는 `main`, 분류는 `game` → 게임 기획이다. 사용자가 현재 최종 글의 게시까지 요청했을 때만 수행한다. 명확한 게시 요청을 반복 승인받지 않는다.

1. 연결된 GitHub 도구로 main의 `scripts/publish-study-note.mjs`와 `.github/workflows/publish-study-note.yml`, `astro.config.ts`를 확인한다. `game` 게시 지원과 게임 기획 사이드바 매핑이 있어야 한다. 없으면 임의로 AI/서버 카테고리에 올리지 않고 지원 설정이 필요하다고 알린다. 권한 오류에는 자격 증명을 채팅으로 요청하지 않는다.
2. category는 `game`, slug는 영문 소문자·숫자·하이픈으로 100자 이내다. 날짜는 현재 사용자의 로컬 날짜를 확인할 수 있을 때만 붙인다. 제목 120자, 설명 300자, 본문 35000자 이내다. 설명에도 말하지 않은 성과·견해를 넣지 않는다.
3. `src/content/docs/game/{slug}.md`와 `.mdx`, `.study-inbox/{slug}.json`이 이미 있으면 덮어쓰거나 새 이름으로 몰래 재시도하지 않는다. 기존 글 수정 요청은 정확한 대상 파일을 읽고 현재 SHA와 지원되는 GitHub 파일 수정 도구로 요청한 범위만 고친다. 도구가 없으면 수정 초안과 제한을 알린다. 삭제한 뒤 재생성하는 방식으로 수정하지 않는다.
4. 새 글은 다음 형식의 UTF-8 JSON을 파일 생성 도구로 `.study-inbox/{slug}.json`에 생성한다. 순수 Markdown body만 보내고 frontmatter·HTML·JSX·import는 넣지 않는다. 외부 링크는 HTTPS 절대 주소, 내부 문단 이동은 #앵커다. 실제로 참조한 자료의 HTTPS 링크가 적어도 하나 필요하다. 출처가 없으면 관련 원자료를 검토하고 붙이며, 링크를 채우려고 무관한 자료를 인용하지 않는다.

```json
{
  "category": "game",
  "slug": "example-game-design-note",
  "title": "실제 글 제목",
  "description": "핵심 질문과 내 관점의 짧은 설명",
  "body": "최종 검토한 Markdown 본문"
}
```

5. JSON은 공개 커밋에 남으므로 최종 공개 글만 포함한다. 생성 응답의 커밋 SHA를 기록하고 응답이 불명확하면 파일과 실행 기록을 확인한 뒤 재시도를 결정한다. 파일 생성만으로 게시 완료라고 말하지 않는다.
6. `Publish study note` 실행을 확인하고, 최종 Markdown 생성과 해당 요청 JSON 제거를 함께 확인한다. 전체 workflow 성공만으로 특정 글의 성공을 단정하지 않는다. 검사 중이면 현재 상태와 실행 링크를 알린다. 오류에는 확인한 원인만 알리고 같은 요청을 무작정 재생성하지 않는다.
7. `Deploy to GitHub Pages` 실행도 성공해야 공개 배포 완료라고 말한다. 신규 주소는 `https://yeaseul7.github.io/game/{slug}/`다. 기존 글 직접 수정은 별도 inbox 없이 main 변경으로 배포되므로 해당 커밋의 배포 결과를 확인한다.
8. 저장·검사 중·배포 완료를 구분해 채팅에 보고한다. 실행 검사는 링크·경로·Markdown과 빌드를 확인하며, 기획 판단의 타당성이나 글의 자연스러움을 보증하지 않는다. 게시 도구를 사용할 수 없으면 초안을 전달하고 저장하지 않았다고 말한다.
