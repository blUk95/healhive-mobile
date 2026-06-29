#!/usr/bin/env python3

import datetime as dt
import os
import subprocess
import sys
from pathlib import Path

from openai import OpenAI

MODEL = os.environ.get("HHFLOW_MODEL", "gpt-5.5")

ROOT = Path(subprocess.check_output(
    "git rev-parse --show-toplevel",
    shell=True,
    text=True
).strip())

RUNS = ROOT / ".ai-runs"


def sh(cmd):
    return subprocess.check_output(cmd, shell=True, text=True).strip()


def stop_if_dirty():
    status = sh("git status --short")
    if status:
        print("STOP: git tree is dirty.")
        print(status)
        print()
        print("Commit, stash, or discard changes before starting.")
        sys.exit(1)


def read_multiline(label):
    print(label)
    print("Paste text. Finish with Ctrl + D.")
    return sys.stdin.read().strip()


def make_run_folder(task):
    stamp = dt.datetime.now().strftime("%Y%m%d_%H%M%S")
    safe = "".join(c.lower() if c.isalnum() else "-" for c in task)[:60].strip("-")
    folder = RUNS / f"{stamp}_{safe}"
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def call_gpt(task, codex_output):
    client = OpenAI()

    prompt = f"""
You are acting as the ChatGPT judgement layer for the HealHive mobile app workflow.

The user wants strict scope control.

Workflow:
1. Codex investigates repo state.
2. You review Codex output.
3. You decide whether to proceed.
4. If safe, you write a narrow Cursor prompt.
5. You write a Codex diff-review prompt.
6. You write a manual iPhone/device test checklist.
7. You do not commit.
8. You do not ship.
9. You block broad or risky changes.

Hard HealHive rules:
- Keep one task narrow.
- Do not allow Cursor to broaden scope.
- No native/package/app config changes unless explicitly required.
- No store/schema/persistence changes unless explicitly required.
- No analytics health data or PII.
- No em dashes or en dashes in user-facing copy.
- Codex review must happen after Cursor edit.
- Manual iPhone test happens before commit.
- Dirty git tree should stop new work.

Task:
{task}

Codex investigation output:
{codex_output}

Return exactly:

## JUDGEMENT
PASS_TO_CURSOR or STOP, with brief reason.

## CURSOR_PROMPT
Exact prompt to paste into Cursor. If STOP, say No Cursor prompt.

## CODEX_REVIEW_PROMPT
Exact prompt to paste into Codex after Cursor edits.

## DEVICE_TEST_CHECKLIST
Manual iPhone test checklist.

## COMMIT_MESSAGE
Suggested boring commit message.
"""

    response = client.responses.create(
        model=MODEL,
        instructions="You are a strict mobile app workflow reviewer. Be blunt, practical, and scope-controlled.",
        input=prompt,
        store=False,
    )

    return response.output_text


def split_section(text, heading):
    marker = f"## {heading}"
    start = text.find(marker)
    if start == -1:
        return ""
    start += len(marker)
    next_start = text.find("\n## ", start)
    if next_start == -1:
        return text[start:].strip()
    return text[start:next_start].strip()


def main():
    stop_if_dirty()

    print("HealHive hhjudge")
    print("This replaces pasting Codex output into ChatGPT web.")
    print()

    task = input("Task name: ").strip()
    if not task:
        print("No task entered.")
        sys.exit(1)

    codex_output = read_multiline("Paste Codex investigation output now.")

    folder = make_run_folder(task)
    (folder / "00_task.md").write_text(task + "\n")
    (folder / "01_codex_output.md").write_text(codex_output + "\n")

    print()
    print(f"Calling OpenAI model: {MODEL}")
    result = call_gpt(task, codex_output)

    (folder / "02_gpt_judgement.md").write_text(result + "\n")

    cursor_prompt = split_section(result, "CURSOR_PROMPT")
    review_prompt = split_section(result, "CODEX_REVIEW_PROMPT")
    checklist = split_section(result, "DEVICE_TEST_CHECKLIST")

    (folder / "03_cursor_prompt.md").write_text(cursor_prompt + "\n")
    (folder / "04_codex_review_prompt.md").write_text(review_prompt + "\n")
    (folder / "05_device_test_checklist.md").write_text(checklist + "\n")

    print()
    print("Done.")
    print(f"Run folder: {folder}")
    print()
    print("Cursor prompt saved to:")
    print(folder / "03_cursor_prompt.md")
    print()
    print("Codex review prompt saved to:")
    print(folder / "04_codex_review_prompt.md")
    print()
    print("Next:")
    print("1. Open 03_cursor_prompt.md")
    print("2. Paste into Cursor")
    print("3. After Cursor edits, open 04_codex_review_prompt.md")
    print("4. Paste into Codex")
    print("5. Test on iPhone")
    print("6. Commit manually")


if __name__ == "__main__":
    main()
