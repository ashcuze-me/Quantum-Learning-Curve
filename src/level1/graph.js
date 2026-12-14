
export const people = [
  { id: 0, name: "Alex", color: "red", qubit: "|q0⟩" },
  { id: 1, name: "Blake", color: "red", qubit: "|q1⟩" },
  { id: 2, name: "Chris", color: "red", qubit: "|q2⟩" },
  { id: 3, name: "Dana", color: "green", qubit: "|q3⟩" },
  { id: 4, name: "Evan", color: "green", qubit: "|q4⟩" },
  { id: 5, name: "Finn", color: "green", qubit: "|q5⟩" }
];

// Every red person connects to every green person.
export const edges = [];

for (let i = 0; i < 3; i++) {
  for (let j = 3; j < 6; j++) {
    edges.push({
      from: i,
      to: j,
      cut: false
    });
  }
}
