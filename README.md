# AI Coding Template

Welcome to the **AI Coding Template**, a structured repository designed to maximize the reliability of AI agents through a 3-layer architecture that separates probabilistic decision-making from deterministic execution.

## The 3-Layer Architecture

This project is built around the principle that LLMs are probabilistic, whereas business logic requires deterministic consistency. To bridge this gap, the architecture is divided into three layers:

1. **Layer 1: Directive (What to do)**
   - These are Standard Operating Procedures (SOPs) written in Markdown.
   - Located in the `directives/` directory.
   - They define goals, inputs, required tools/scripts, outputs, and edge cases using natural language.

2. **Layer 2: Orchestration (Decision making)**
   - This is the AI agent layer.
   - The agent reads directives, calls execution tools in the correct order, handles errors, asks for clarification, and updates directives with new learnings.
   - The agent focuses on intelligent routing and decision making.

3. **Layer 3: Execution (Doing the work)**
   - Deterministic scripts (primarily Python) located in the `execution/` directory.
   - These handle API calls, data processing, file operations, and database interactions.
   - By pushing complexity into deterministic code, the system minimizes compound errors across multiple steps.

## Directory Structure

- `directives/`: Markdown SOPs (the instruction set).
- `execution/`: Deterministic Python scripts (the tools).
- `SKILLS/`: Specialized capability extensions for the AI agent (see "Available Skills" below).
- `.agents/`: Contains agent configuration and instruction files like `AGENTS.md`.
- `.tmp/`: Used for intermediate processing files. These should never be committed and are always regenerated. Deliverables should go to cloud services or final output directories.
- `.env`: Stores environment variables and API keys (ignored by git).

## Available Skills

The template comes pre-packaged with several specialized "skills" inside the `SKILLS/` directory to give the AI agent advanced capabilities:

- **`docx`**: Creation, reading, editing, and formatting of Microsoft Word documents (`.docx`, `.dotx`).
- **`pdf`**: PDF processing including text extraction, merging/splitting, OCR, and form filling.
- **`pptx`**: Creation, editing, and analysis of PowerPoint presentations (`.pptx`, `.potx`), including layout manipulation and thumbnail generation.
- **`xlsx`**: Powerful spreadsheet operations (`.xlsx`, `.csv`) including formatting, formula handling, and bulk data processing with `pandas` and `openpyxl`.
- **`webapp-testing`**: A toolkit for interacting with and testing local web applications using Playwright.
- **`skill-creator`**: A meta-skill for creating new skills, running qualitative/quantitative evaluations, and iteratively improving them.

## Operating Principles

When an AI agent operates within this template, it follows these core principles:
1. **Check for Tools First**: The agent will always check the `execution/` directory for existing scripts before attempting to write new ones.
2. **Self-Anneal**: When errors occur, the agent fixes the script, tests it, and updates the corresponding directive with the new learnings (e.g., handling rate limits or edge cases).
3. **Living Directives**: Directives are continuously updated as new constraints or better approaches are discovered.

## Deliverables vs. Intermediates

- **Deliverables**: Final outputs (Google Sheets, Slides, generated files) should be made accessible to the user.
- **Intermediates**: Temporary files created during data processing live in `.tmp/` and are considered ephemeral.
