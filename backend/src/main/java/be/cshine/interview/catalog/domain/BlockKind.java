package be.cshine.interview.catalog.domain;

import com.fasterxml.jackson.annotation.JsonProperty;

public enum BlockKind {
    @JsonProperty("term") TERM,
    @JsonProperty("difference") DIFFERENCE,
    @JsonProperty("heading") HEADING,
    @JsonProperty("text") TEXT,
    @JsonProperty("bullet") BULLET,
    @JsonProperty("code") CODE,
    @JsonProperty("note") NOTE,
    @JsonProperty("flow") FLOW
}
