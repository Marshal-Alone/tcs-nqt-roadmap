// TCS NQT Daily Study Roadmap
// Tailored for: 0 knowledge in Aptitude, Basics in Java Coding
// Days are added progressively as each day is completed.

const CURRICULUM = [
  {
    day: 1,
    date: "1 Jan",
    phase: 1,
    phaseName: "Phase 1: Foundations",
    totalTime: "2 h 45 min",
    focus: "Fractions & Decimals, Number Series, Subject-Verb Agreement, Java I/O",
    rule: "Follow this exact order. The times include practice, not just videos. Don't open any other playlist today.",
    blocks: [
      {
        id: "maths",
        title: "1. Maths",
        minutes: 40,
        resources: [
          { label: "Khan Academy: Intro to fractions", url: "https://www.youtube.com/watch?v=7Y2UC95U1ls", note: "watch the full video." },
          { label: "Khan Academy: Fraction to decimal", url: "https://www.youtube.com/watch?v=Y1V5mZaMfTk", note: "watch the full video." },
          { label: "CareerRide: Fractions & decimals", url: "https://www.youtube.com/watch?v=tnc9ojITRg4&t=61s", note: "watch 1:01 to 7:53 only." }
        ],
        practice: "Solve: simplify 12/18; convert 3/4 to decimal; convert 0.35 to a fraction; add 2/3 + 1/4; compare 5/8 and 3/5.",
        answer: "12/18 = 2/3 | 3/4 = 0.75 | 0.35 = 7/20 | 2/3 + 1/4 = 11/12 | 5/8 (0.625) > 3/5 (0.60)"
      },
      {
        id: "reasoning",
        title: "2. Reasoning",
        minutes: 30,
        resources: [
          { label: "Yash Jain: Number & Letter Series", url: "https://www.youtube.com/watch?v=x2LxYe4_d0w", note: "watch 0:00 to 20:00 only. Focus on number patterns." }
        ],
        practice: "Find the next number: 3, 6, 9, 12, __; 2, 4, 8, 16, __; 3, 6, 10, 15, __.",
        answer: "15 (+3 each) | 32 (x2 each) | 21 (+3, +4, +5, +6)"
      },
      {
        id: "english",
        title: "3. English",
        minutes: 25,
        resources: [
          { label: "ChetChat: Subject-Verb Agreement", url: "https://www.youtube.com/watch?v=tH5QxA25xkk", note: "watch 0:00 to 18:45 only." }
        ],
        practice: "Write five sentences using is/are and has/have. Check that each verb matches its subject.",
        answer: "Self-check: Singular subjects (He/She/Each/Everyone) take is/has; plural subjects (They/Students) take are/have."
      },
      {
        id: "java",
        title: "4. Java",
        minutes: 60,
        resources: [
          { label: "Kunal Kushwaha: Java input/output", url: "https://www.youtube.com/watch?v=TAtrPoaJ7gc", note: "watch 34:45-46:40, 55:08-59:47, then 1:04:39-1:07:30." }
        ],
        practice: "Close the video. Write two programs in Java: (1) read two integers and print their sum; (2) read one integer and print Even or Odd. Test each with three inputs.",
        answer: "Use Scanner sc = new Scanner(System.in); Print only the result (no 'Enter number:' prompts). Test with 0, negative numbers, and large values."
      }
    ],
    reviewMinutes: 10
  }
];
