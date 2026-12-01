# Agent instructions

These rules apply to every coding agent working in this repository.

- Implement only the explicitly requested scope.
- Never anticipate future development phases.
- Keep changes small and independently reviewable.
- Avoid speculative features.
- Minimize unnecessary dependencies and tool calls.
- Preserve the official beta kit design system described in `docs/design-system.md` and `src/styles/tokens.css`.
- Do not invent product interfaces without an explicit design brief.
- Do not generate spatial artwork or Tiled maps.
- Do not modify externally authored spatial assets without authorization.
- Preserve Markdown as the editorial source of truth.
- Keep spatial design, editorial content, and software engineering independent.
- Use Brazilian Portuguese (`pt-BR`) for user-facing content.
- Use English for source code, technical identifiers, technical documentation, and Git commit messages.
- Maintain a static-first architecture.
- Stop after completing the requested phase.

The official product name is “beta kit”. The project subtitle is “um livro instrucional habitável”. The official tagline is “CIRCUITOS PARA CONSTRUIR IDEIAS”.

## Terminology

- Brand and physical product: beta kit. Always lowercase, two words.
- Digital instructional product: um livro instrucional habitável.
- Virtual spatial environment: makerspace. Do not call it “ateliê” and do not translate the word.
- Full name of that environment, when needed: makerspace beta kit.
- Character: avatar.
- Learning participant: participante.

The makerspace route is for landscape exploration. The entry cover stays usable in portrait and landscape. This landscape rule does not automatically apply to future editorial pages.

Do not add React, SvelteKit, Tailwind CSS, or a third-party UI component library. Phaser and the session-only avatar handoff are implemented. Do not introduce Content Collections, permanent persistence, or new testing tools without an explicit approved phase. Read `docs/README.md` and `docs/handover.md` before changing the application. Update the canonical documentation for any changed contract; do not rewrite historical asset delivery reports.
