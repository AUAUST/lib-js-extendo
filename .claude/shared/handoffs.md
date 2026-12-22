<!-- @reference @auaust/engrenage/metalbrain/shared/handoffs.md -->

# Resume prompts and handoffs

Transfer texts the main session writes for a later session (Writing › Transfer texts).

- **Resume prompt**, the next session's first message, which the user pastes, any reference to them in the third person: a chat reply in a Markdown code block opening `/<skill> <verb> <gist>`, with the skill the user named, else the session's, and a verb naming what that session does next; then the decisions, open points, pointers to sources, the facts and leads only the session holds, and the approach and steps it settled; never reflection. Write it from the session's context alone, reading, searching and dispatching nothing for it, each unverified point as a lead.
- **Handoff**, deferring open work once the user considers the session's goal reached: a resume prompt's pointers, facts and leads in `.ai/handoffs/<topic>.md`, unless the user asks for it in chat, deleted by the session taking it over. In place of approach and steps, each finding: handled, as a gist and where it lives; open, with the work it needs. Split on request into `<topic>-<role>.md` files, one per role holding work and one for what fits none.

<!-- @end -->
