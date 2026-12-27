"""Builds the base diagram lesson for the frontend from the original build plan.

In the plan a block has a different id in every step. Here a block keeps one id, so the screen can move it.

Run from anywhere: python3 scripts/export_base_diagram.py
"""
import json
from pathlib import Path

from design_steps import convert_decision
from export_questions import read_json

ROOT = Path(__file__).resolve().parents[1]
PLAN = ROOT / "private" / "Interviewtrainer-Whiteboard.md"
TARGET = ROOT / "frontend" / "src" / "features" / "system-design" / "base-diagram.json"


def stable_id(title):
    """API and API × N are the same block."""
    return title.removesuffix(" × N").lower().replace(" ", "-")


def convert_step(step, decision):
    ids = {node["id"]: stable_id(node["title"]) for node in step["diagram"]["nodes"]}
    assert len(set(ids.values())) == len(ids), f"step {step['id']} has two blocks with the same name"
    return {
        "title": step["title"],
        "explanation": step["explanation"],
        "decision": convert_decision(decision, step["explanation"]) if decision else None,
        "diagram": {
            "nodes": [{**node, "id": ids[node["id"]]} for node in step["diagram"]["nodes"]],
            "edges": [
                {**edge, "source": ids[edge["source"]], "target": ids[edge["target"]]} for edge in step["diagram"]["edges"]
            ],
        },
    }


def split_title(text):
    name, rest = text.split(" · ", 1)
    return name, rest[0].upper() + rest[1:]


def convert_rule(rule):
    name, question = split_title(rule["title"])
    return {"name": name, "question": question, "reason": rule["reason"], "example": rule["example"]}


def convert_application(text):
    name, advice = split_title(text)
    return {"name": name, "advice": advice}


if __name__ == "__main__":
    plan = PLAN.read_text(encoding="utf-8")
    board = read_json(plan, "BOARD")
    decisions = read_json(plan, "QUIZ")["basis"]
    assert [decision["step"] for decision in decisions] == [step["id"] for step in board["steps"][1:]]
    lesson = {
        "opening": board["opening"].strip("“”"),
        "intro": board["intro"],
        "steps": [convert_step(step, choice) for step, choice in zip(board["steps"], [None, *decisions])],
        "rules": [convert_rule(rule) for rule in board["rules"]],
        "applications": [convert_application(text) for text in board["applications"]],
        "failure": board["failure"].strip("“”"),
        "checklist": split_title(board["checklist"])[1],
    }
    assert [len(step["diagram"]["nodes"]) for step in lesson["steps"]] == [3, 4, 5, 8, 10]
    assert len(lesson["rules"]) == 11

    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(json.dumps(lesson, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(lesson['steps'])} steps and {len(lesson['rules'])} rules in {TARGET.relative_to(ROOT)}")
