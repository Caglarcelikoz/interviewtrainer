package be.cshine.interview.practice.application;

public class NoEligibleQuestionsException extends RuntimeException {

    NoEligibleQuestionsException() {
        super("No questions match this selection");
    }
}
