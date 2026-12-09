---
title: AI for Data Engineers
order: 10
phase: cloud
status: completed
icon: sparkles
summary: The data engineer's side of machine learning, covering feature preparation, model serving, retrieval-augmented generation and honest evaluation.
skills:
  - Feature preparation without leakage (train-only scaling)
  - Model export and serving with ONNX Runtime
  - Embeddings, semantic search and re-ranking
  - Retrieval-augmented generation with citations
  - Frozen hold-outs and honest evaluation reporting
tools: [scikit-learn, PyTorch, ONNX Runtime, MiniLM, FLAN-T5, Jupyter]
evidence:
  - label: NVIP transit classifiers and vegetation-change model
    href: /capstone#intelligence
    maturity: production
  - label: Ask NVIP retrieval-augmented assistant
    href: /capstone#intelligence
    maturity: production
capstone: I trained and evaluated the capstone's satellite vegetation-change models on frozen geographic hold-outs, then served one ONNX release model.
---

Models depend on the data pipelines that feed them. This module covered ML from the data engineer's side: preparing features so information from the test set can't leak into training, versioning and exporting models for fast inference, and connecting retrieval to language models so answers point back to sources.

The habit I value most is **reporting results honestly**. In the capstone, every model metric is tied to a named evaluation population, scores are labelled when they're uncalibrated, and limitations (like water change being inconclusive) are shown in the UI.
