"""Builds both question sets from the original build plan, our own questions and private extra questions.

private/questions.jsonl        every question, ignored by git
seed/sample/questions.jsonl    only the keys approved in seed/sample/keys.txt

Run from anywhere: python3 scripts/export_questions.py
"""
import json
from pathlib import Path

from design_steps import convert_case

ROOT = Path(__file__).resolve().parents[1]
PLAN = ROOT / "private" / "Interviewtrainer-Whiteboard.md"
OWN = ROOT / "seed" / "own-questions.jsonl"
EXTRA = ROOT / "private" / "extra-questions.jsonl"  # optional, never published
APPROVED = ROOT / "seed" / "sample" / "keys.txt"

# First and last guide number, and the tags for that range.
TAG_RANGES = [
    (4, 4, ["kafka"]),
    (59, 61, ["javascript"]),
    (62, 63, ["typescript"]),
    (64, 69, ["react"]),
    (70, 71, ["nextjs"]),
    (72, 72, ["angular"]),
    (73, 73, ["react"]),
    (74, 83, ["system-design"]),
    (89, 96, ["javascript"]),
    (97, 104, ["typescript"]),
    (105, 112, ["react"]),
    (113, 120, ["nextjs"]),
    (121, 128, ["angular"]),
    (129, 136, ["ddd"]),
    (137, 144, ["eda"]),
    (145, 156, ["system-design", "classic-case"]),
]


def parse_lines(text):
    return [json.loads(line) for line in text.splitlines() if line.strip()]


def guide_tags(key):
    number = int(key.split("-")[1])
    return [tag for first, last, tags in TAG_RANGES if first <= number <= last for tag in tags]


def read_guide():
    plan = PLAN.read_text(encoding="utf-8")
    seed = plan.split("<!-- SEED:BEGIN -->\n```jsonl\n", 1)[1].split("\n```\n<!-- SEED:END -->", 1)[0]
    questions = parse_lines(seed)
    blocks = [block for question in questions for block in question["blocks"]]
    assert [q["key"] for q in questions] == [f"guide-{n:03d}" for n in range(1, 157)]
    assert len({q["chapter"] for q in questions}) == 23
    assert sum(block["kind"] == "code" for block in blocks) == 85
    assert sum("diagram" in q for q in questions) == 12
    for question in questions:
        question["tags"] = guide_tags(question["key"])
    return questions


def read_json(plan, name):
    return json.loads(plan.split(f"<!-- {name}:BEGIN -->\n```json\n", 1)[1].split(f"\n```\n<!-- {name}:END -->", 1)[0])


def add_design_steps(questions):
    """The plan keeps the steps of its cases apart. Questions from other files already contain theirs."""
    plan = PLAN.read_text(encoding="utf-8")
    cases, decisions = read_json(plan, "CASES"), read_json(plan, "QUIZ")
    for question in questions:
        if question.get("diagram"):
            key = question["key"]
            steps = convert_case(question["diagram"], cases.pop(key), decisions[key.removeprefix("guide-")])
            question["diagram"]["steps"] = steps
    assert not cases, f"walkthroughs without a diagram: {sorted(cases)}"


def add_topic_order(questions):
    """Gives a topic the same position in both sets, so they can share a database."""
    order = {}
    for question in questions:
        question["topicOrder"] = order.setdefault(question["chapter"], len(order) + 1)


def write(path, questions):
    lines = [json.dumps(question, ensure_ascii=False) for question in questions]
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"{len(questions)} questions in {path.relative_to(ROOT)}")


if __name__ == "__main__":
    questions = read_guide()
    add_design_steps(questions)
    questions += parse_lines(OWN.read_text(encoding="utf-8"))
    if EXTRA.exists():
        questions += parse_lines(EXTRA.read_text(encoding="utf-8"))
    add_topic_order(questions)
    by_key = {question["key"]: question for question in questions}
    assert len(by_key) == len(questions), "duplicate key"

    lines = APPROVED.read_text(encoding="utf-8").splitlines()
    approved = {line.strip() for line in lines if line.strip() and not line.startswith("#")}
    unknown = approved - by_key.keys()
    assert not unknown, f"unknown keys in {APPROVED.name}: {sorted(unknown)}"

    write(ROOT / "private" / "questions.jsonl", questions)
    write(ROOT / "seed" / "sample" / "questions.jsonl", [q for q in questions if q["key"] in approved])
