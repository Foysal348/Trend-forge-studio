# OpenUI implementation notes for SignalOS / TripRescue / JobPilot
**Snapshot date:** 18 December 2026

## 1. Verified renderer capabilities

Official Renderer documentation:
https://www.openui.com/docs/openui-lang/renderer

The renderer converts OpenUI Lang into React UI and exposes:
- `response`
- `library`
- `isStreaming`
- `onAction`
- `onStateUpdate`
- `initialState`
- `onParseResult`
- `toolProvider`
- `onError`

The docs explicitly say `onStateUpdate` is called on form changes and `initialState` hydrates form state. This means OpenUI already provides useful state callbacks; app-level durable storage, cross-device sync and domain persistence remain application responsibilities.

The docs show `toolProvider` as a function map or MCP client. Production must handle auth, error boundaries and connection lifecycle.

## 2. Interactivity

Official docs:
https://www.openui.com/docs/openui-lang/interactivity

OpenUI components can emit structured actions. `onAction` can receive:
- action type
- parameters
- human-friendly label
- form state
- form name

Built-in actions include `continue_conversation` and `open_url`. Custom actions are defined by the application library. The renderer itself handles `@Run`, `@Set` and `@Reset`.

Design consequence:
- Use OpenUI for the generated screen and interaction.
- Use backend-owned action handlers for consequential operations.
- Keep confirmation and authorization logic outside model-generated text.
- Make action result states explicit.

## 3. Reliability

Official docs:
https://www.openui.com/docs/openui-lang/reliability

OpenUI states:
- LLMs may invent unsupported components/values, leave unresolved references or stop early.
- Its published benchmark reported 92.9% completion across evaluated tasks and 2 blank screens in 1,104 runs.
- It says the best tested model pairing reached 99.5%, not 100%.
- Suggested remedies include simpler schemas, better system prompts, model evaluation, validation/correction, Gateway and Autofix.
- DevTools exposes parser/render errors.
- Production Reliability shows generation failures.

Implementation requirements:
1. Maintain last-known-good UI.
2. Render a safe fallback when generation fails.
3. Record structured errors.
4. Use schema-constrained component libraries.
5. Evaluate repeated prompts, not one successful run.
6. Keep deterministic data and actions separate from LLM interpretation.
7. Include keyboard and screen-reader tests.

## 4. Recent issue evidence from OpenUI repository

| Issue | Opened | Reported issue |
|---|---|---|
| #1989 | Dec 16, 2026 | Stable item IDs in `@Each` |
| #1972 | Dec 15, 2026 | DatePicker keyboard access |
| #1978 | Dec 15, 2026 | Apostrophe/open bracket in model note can wipe reply |
| #1981 | Dec 15, 2026 | LangGraph protocol v2 retirement |
| #1963 | Dec 15, 2026 | Inline citation rendering |
| #2018 | Dec 18, 2026 | Kotlin renderer requires 27 internal members |
| #2016 | Dec 18, 2026 | Gradio renderer integration listing request |
| #514 | May 13, 2026 | Empty response when credits exhausted |

Links:
- https://github.com/thesysdev/openui/issues/1989
- https://github.com/thesysdev/openui/issues/1972
- https://github.com/thesysdev/openui/issues/1978
- https://github.com/thesysdev/openui/issues/1981
- https://github.com/thesysdev/openui/issues/1963
- https://github.com/thesysdev/openui/issues/2018
- https://github.com/thesysdev/openui/issues/2016
- https://github.com/thesysdev/openui/issues/514

These are issue reports at the research snapshot, not proof that every reported issue remains unresolved today. Recheck each issue's current status before relying on it.

## 5. Product-specific OpenUI design

### SignalOS
- Mission setup form.
- Source cards with external links.
- Evidence table.
- Problem cluster cards with merge/split actions.
- Evidence graph.
- Opportunity scoring controls.
- Product brief and experiment checklist.
- Persistent saved workspace.

### TripRescue
- Interactive map.
- Itinerary timeline.
- Disruption card.
- Affected-booking dependency graph.
- Alternative itinerary comparison.
- Explicit approval screen.

### JobPilot
- Job cards and filters.
- Skill-match table.
- Career gap visualization.
- CV preview/edit form.
- Application Kanban.
- Interview prep screen.

## 6. Component-library discipline
Create a narrow, typed component library:
- `EvidenceCard`
- `SourceBadge`
- `ClaimStatus`
- `ProblemCluster`
- `OpportunityScore`
- `CostPreview`
- `RunStatus`
- `ApprovalPanel`
- `Timeline`
- `ComparisonTable`
- `EmptyState`
- `RecoveryPanel`

Do not let the model invent arbitrary props. Use constrained schemas, enums, examples and validation.

## 7. Quality gates
- Unit tests for action handlers.
- Parser/render tests using representative OpenUI Lang fixtures.
- Accessibility tests: keyboard focus, semantic buttons, labels, contrast.
- State restoration tests after reload.
- Provider failure and timeout simulations.
- Golden screenshot tests for key screens.
- End-to-end test for one complete mission.
