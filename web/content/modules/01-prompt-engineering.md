---
title: Prompt Engineering
order: 1
phase: foundations
status: completed
icon: message
summary: Designing clear, constrained prompts that turn large language models into reliable assistants for code, SQL and documentation.
skills:
  - Role, context, constraint and output-format prompting
  - Few-shot examples and step-by-step reasoning
  - Iterating and evaluating prompts against expected outputs
  - Grounding answers in supplied evidence
  - Spotting hallucinations and asking the model to abstain
tools: [LLM chat assistants, Copilot-style code assistants, Markdown specs]
evidence:
  - label: Ask NVIP, an evidence-checked research assistant
    href: /capstone#intelligence
    maturity: production
    note: Retrieved passages ground the reader's answer, and unsupported questions are declined.
capstone: The capstone assistant answers only from cited passages and declined all 13 unsupported questions in its evaluation.
---

The track opened with a practical view of language models: a model is only as useful as the instructions and context it gets. I practised structuring prompts with an explicit role, the relevant context, hard constraints and a required output format, then improving them with worked examples.

For data work, the most valuable patterns turned out to be **grounding** (answer only from the material provided), **schema-first output** (return JSON or SQL that matches a stated shape) and **explicit abstention** (say "not supported" rather than guess). All three reappear in the capstone's research assistant.
