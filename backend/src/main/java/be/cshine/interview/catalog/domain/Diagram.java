package be.cshine.interview.catalog.domain;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** The architecture drawing of a design case. The steps are null when the drawing has no walkthrough. */
public record Diagram(List<Node> nodes, List<Edge> edges, List<DesignStep> steps) {

    public record Node(String id, int x, int y, String title, String subtitle, String type) {}

    public record Edge(String source, String target, String label, boolean asyncEdge) {}

    /** Answers a new requirement by adding blocks. Every step after the first can start with a decision. */
    public record DesignStep(
            String title, List<String> added, String question, String explanation, Decision decision) {}

    /** The explanation of the step tells why the answer fits. The alternatives have their own feedback. */
    public record Decision(String prompt, String answer, List<Alternative> alternatives) {}

    public record Alternative(String label, boolean partlyRight, String feedback) {}

    public Diagram {
        if (nodes == null || nodes.isEmpty() || edges == null) {
            throw new IllegalArgumentException("diagram needs nodes and edges");
        }
        nodes = List.copyOf(nodes);
        edges = List.copyOf(edges);

        Set<String> ids = new HashSet<>();
        for (Node node : nodes) {
            if (!ids.add(node.id())) {
                throw new IllegalArgumentException("diagram has two nodes with id " + node.id());
            }
        }
        for (Edge edge : edges) {
            if (!ids.contains(edge.source()) || !ids.contains(edge.target())) {
                throw new IllegalArgumentException(
                        "edge " + edge.source() + " to " + edge.target() + " points to an unknown node");
            }
        }

        if (steps != null) {
            steps = List.copyOf(steps);
            List<String> added =
                    steps.stream().flatMap(step -> step.added().stream()).toList();
            if (added.size() != ids.size() || !ids.equals(Set.copyOf(added))) {
                throw new IllegalArgumentException("the steps of a diagram have to add every node once");
            }
        }
    }

    public boolean hasSteps() {
        return steps != null;
    }

    public boolean looksLike(Diagram other) {
        return nodes.equals(other.nodes) && edges.equals(other.edges);
    }
}
