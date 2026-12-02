---
title: AI 코딩 에이전트
description: Claude Code, Cursor, Copilot 등 코딩 에이전트에 PaperPic 문서를 주는 방법. 에이전트 스킬, node_modules의 문서, llms.txt, Context7을 씁니다.
---

# AI 코딩 에이전트

PaperPic의 동작을 짐작하는 코딩 에이전트는 맞아 보이지만 실패하는 코드를 씁니다. 높이가 없는 컨테이너, 빠뜨린 스타일시트, 편집한 이미지 대신 올린 원본 이미지 같은 것입니다. 짐작하게 두지 말고 문서를 주세요. 스킬부터 시작하고, 에이전트에게 전체 문서가 필요할 때 다른 방법을 더합니다. 모두 에이전트가 가장 잘 읽는 영어로 되어 있습니다.

## 에이전트 스킬 {#skill}

스킬은 PaperPic을 설정하는 방법, 흔한 작업을 하는 방법, 미리 고려할 동작을 에이전트에게 알려 줍니다. 에이전트는 PaperPic과 관련된 작업에서만 스킬을 불러옵니다. 프로젝트에 설치합니다.

```sh
npx skills add paperpic/paperpic
```

Claude Code, Cursor, GitHub Copilot 등 스킬을 읽는 에이전트에서 동작합니다.

## node_modules의 문서 {#node-modules}

각 패키지는 설치한 버전의 이 페이지들을 Markdown으로 `dist/docs`에 담고 있습니다.

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

`node_modules`를 살펴보는 에이전트는 네트워크 없이 이 문서를 찾습니다. 에이전트가 그곳을 보게 하려면, `AGENTS.md`나 `CLAUDE.md`처럼 에이전트가 읽는 지침에 설치한 패키지를 적은 한 줄을 추가합니다.

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

이 사이트는 언어 모델을 위한 두 파일로 페이지를 공개합니다.

- [`llms.txt`](https://paperpic.dev/llms.txt)는 모든 페이지를 설명과 Markdown 링크와 함께 나열합니다.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt)는 모든 페이지를 한 파일에 담습니다.

각 페이지는 Markdown으로도 볼 수 있습니다. `https://paperpic.dev/guide/getting-started.md`처럼 주소에 `.md`를 붙입니다.

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic)은 MCP 서버를 통해 이 문서를 PaperPic 설정 규칙과 함께 에이전트에 전달합니다. 에이전트에 Context7이 있으면 `/paperpic/paperpic` 문서를 쓰라고 요청합니다.
