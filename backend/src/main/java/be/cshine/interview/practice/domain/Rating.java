package be.cshine.interview.practice.domain;

public enum Rating {
    AGAIN,
    HARD,
    GOOD,
    EASY;

    /** A question is weak while its latest rating is one of these. */
    public boolean isWeak() {
        return this == AGAIN || this == HARD;
    }
}
