# Prumo Manifesto

This file is the doctrine of Prumo. The harness sync keeps it the same in every project. Do not edit it in a project.

Ten rules describe how a project built with AI agents works. These rules are not the full set. The details are in the skills and in the automatic checks.

1. The gate states whether the code meets the decisions. The opinion of the code author does not replace the gate. The opinion of the agent does not replace the gate.

2. A person decides what the system does. The agent proposes and asks questions. Only a person approves an intent.

3. The intent states what the system must do. A person writes the intent and approves it. The agent does not invent the intent.

4. Test and code are made in separate sessions. The author of a test does not see the implementation. The test comes from the intent and the contract.

5. The contract comes before the code. The contract defines the boundary of the system. The code does not change the contract.

6. Each commit shows its origin. Tests and contracts are in commits separate from the code.

7. When the agent cannot decide alone, it asks the person. While it waits, it continues with the decisions already made. It does not stop at every doubt. It does not complete missing information with a guess.

8. The code follows the intent. If a decision contradicts or extends the intent, the intent is changed and approved first.

9. The work has five stages, in this order: idea, intent, contract and test, ADR, code. Each stage ends before the next stage starts.

10. A change to a rule leaves a record. The reason and the approval stay in the history. No change is hidden.
