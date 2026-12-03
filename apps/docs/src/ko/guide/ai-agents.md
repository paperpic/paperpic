---
title: AI 코딩 에이전트
description: Claude Code, Cursor, Copilot 등 코딩 에이전트가 PaperPic 문서를 읽게 하는 방법. 에이전트 스킬, node_modules, llms.txt, Context7을 쓸 수 있습니다.
---

# AI 코딩 에이전트

코딩 에이전트가 PaperPic의 사용법을 추측해야 하면, 그럴듯해 보이지만 동작하지 않는 코드를 작성합니다. 높이가 없는 컨테이너, 빠뜨린 스타일시트, 편집한 이미지 대신 원본 이미지를 업로드하는 코드 같은 것입니다. 추측하지 않도록 문서를 제공하세요. 먼저 스킬을 설치하고, 에이전트에게 전체 문서가 필요하면 다른 방법도 함께 쓰세요. 모든 문서는 에이전트가 가장 잘 이해하는 영어로 되어 있습니다.

## 에이전트 스킬 {#skill}

스킬은 PaperPic을 설정하는 방법, 자주 하는 작업을 처리하는 방법, 미리 알아 두어야 할 동작을 에이전트에게 알려 줍니다. 에이전트는 PaperPic과 관련된 작업을 할 때만 스킬을 불러옵니다. 프로젝트에 설치하세요.

```sh
npx skills add paperpic/paperpic
```

Claude Code, Cursor, GitHub Copilot을 비롯해 스킬을 지원하는 모든 에이전트에서 쓸 수 있습니다.

## node_modules의 문서 {#node-modules}

각 패키지의 `dist/docs`에는 설치한 버전에 맞는 이 페이지들이 Markdown으로 들어 있습니다.

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

`node_modules`를 살펴보는 에이전트는 오프라인에서도 이 문서를 찾을 수 있습니다. 에이전트가 이곳을 참고하게 하려면, `AGENTS.md`나 `CLAUDE.md`처럼 에이전트가 읽는 지침 파일에 설치한 패키지를 알려 주는 한 줄을 추가하세요.

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

이 사이트는 언어 모델을 위한 두 파일로도 페이지를 제공합니다.

- [`llms.txt`](https://paperpic.dev/llms.txt)에는 모든 페이지가 설명, Markdown 버전 링크와 함께 나열되어 있습니다.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt)에는 모든 페이지가 하나의 파일에 담겨 있습니다.

각 페이지는 Markdown으로도 볼 수 있습니다. `https://paperpic.dev/guide/getting-started.md`처럼 URL 끝에 `.md`를 붙이세요.

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic)은 MCP 서버를 통해 이 문서를 PaperPic 설정 규칙과 함께 에이전트에 제공합니다. 에이전트에서 Context7을 쓰고 있다면 `/paperpic/paperpic` 문서를 참고하라고 요청하세요.
