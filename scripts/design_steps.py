"""Reads the walkthroughs and design decisions from the original build plan."""


def convert_decision(decision, explanation):
    """The best choice has the same text as the explanation of its step, so that text is stored once."""
    options = {option["kind"]: option for option in decision["options"]}
    assert options.keys() == {"best", "partial", "wrong"} and len(decision["options"]) == 3
    assert options["best"]["feedback"] == explanation
    return {
        "prompt": decision["prompt"],
        "answer": options["best"]["label"],
        "alternatives": [
            {"label": options[kind]["label"], "partlyRight": kind == "partial", "feedback": options[kind]["feedback"]}
            for kind in ("partial", "wrong")
        ],
    }


def convert_case(diagram, steps, decisions):
    """Every step after the first starts with a choice."""
    titles = {node["id"]: node["title"] for node in diagram["nodes"]}
    assert sorted(node for step in steps for node in step["add"]) == sorted(titles), "steps have to add every block once"
    assert [decision["step"] for decision in decisions] == [step["id"] for step in steps[1:]]
    result = []
    for step, decision in zip(steps, [None, *decisions]):
        if decision:
            assert sorted(decision["added"]) == sorted(titles[node] for node in step["add"])
        result.append(
            {
                "title": step["title"],
                "added": step["add"],
                "question": step["why"],
                "explanation": step["say"],
                "decision": convert_decision(decision, step["say"]) if decision else None,
            }
        )
    return result
