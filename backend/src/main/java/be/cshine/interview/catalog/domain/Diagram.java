package be.cshine.interview.catalog.domain;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** The architecture drawing of a design case. */
public record Diagram(List<Node> nodes, List<Edge> edges) {

    public record Node(String id, int x, int y, String title, String subtitle, String type) {}

    public record Edge(String source, String target, String label, boolean asyncEdge) {}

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
    }
}
