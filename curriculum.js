// TCS NQT Daily Study Roadmap
// Two tracks per day: Apti Prep (Quant, Reasoning, Verbal) + Coding Prep (Java)

const CURRICULUM = [
  {
    day: 1,
    date: "1 Jan",
    phase: 1,
    phaseName: "Phase 1: Foundations",
    totalTime: "2 h 45 min",
    focus: "Simplification, Number Series, Spotting Errors, Sum of Digits & Palindrome",
    rule: "Do these in order. Learn first, then solve. The times include practice.",
    blocks: [
      {
        id: "quant",
        track: "apti",
        title: "1. Quantitative",
        minutes: 40,
        resources: [
          { label: "Khan Academy: Intro to fractions", url: "https://www.youtube.com/watch?v=7Y2UC95U1ls", note: "watch the full video." },
          { label: "Khan Academy: Fraction to decimal", url: "https://www.youtube.com/watch?v=Y1V5mZaMfTk", note: "watch the full video." },
          { label: "CareerRide: Fractions & decimals", url: "https://www.youtube.com/watch?v=tnc9ojITRg4&t=61s", note: "watch 1:01-7:53 only." },
          { label: "Apna College: Quantitative #2 Simplification", url: "https://www.apnacollege.in/", note: "watch 0:00-20:00. We will finish the lesson next session." },
          { label: "TUF Simplification Set 1", url: "https://takeuforward.org/practice-test/aptitude/quant-simplification-basic?source=quantitative&topic=quant-simplification", note: "solve the first 3-5 questions and note mistakes." },
          { label: "Reference: CareerRide Simplification", url: "https://www.youtube.com/watch?v=ZuMJFleXmiw", note: "reference only (don't watch both today)." },
          { label: "Reference: Yash Jain TCS one-shot", url: "https://www.youtube.com/watch?v=912yLXYWYqM", note: "reference only; exact topic timestamps aren't verified." }
        ],
        practice: "Fractions & decimals: simplify 12/18; convert 3/4 to decimal; convert 0.35 to a fraction; add 2/3 + 1/4; compare 5/8 and 3/5. Then solve the first 3-5 questions on TUF Simplification Set 1.",
        answer: "12/18 = 2/3 | 3/4 = 0.75 | 0.35 = 7/20 | 2/3 + 1/4 = 11/12 | 5/8 (0.625) > 3/5 (0.60). For Simplification, apply BODMAS strictly."
      },
      {
        id: "reasoning",
        track: "apti",
        title: "2. Reasoning",
        minutes: 30,
        resources: [
          { label: "Apna College: Logical Reasoning #1 Number Series", url: "https://www.apnacollege.in/", note: "watch 0:00-20:00." },
          { label: "TUF Alphanumeric Series Set 1", url: "https://takeuforward.org/practice-test/aptitude/logical-series-completion-basic?topic=logical-series-completion&source=logical", note: "solve 3 number-series questions." }
        ],
        practice: "Solve 3 number-series questions on TUF Alphanumeric Series Set 1.",
        answer: "Check first differences, second differences, multiplication/division ratios, and alternating series."
      },
      {
        id: "verbal",
        track: "apti",
        title: "3. Verbal",
        minutes: 25,
        resources: [
          { label: "Apna College: Verbal #1 Spotting Errors", url: "https://www.apnacollege.in/", note: "watch the full 17:39." },
          { label: "TUF Spotting Errors Set 1", url: "https://takeuforward.org/practice-test/aptitude/verbal-spotting-errors-set-1?topic=verbal-spotting-errors&source=verbal", note: "try 3 questions." }
        ],
        practice: "Try 3 questions from TUF Spotting Errors Set 1.",
        answer: "Check subject-verb agreement, tense consistency, articles, and prepositions first."
      },
      {
        id: "java",
        track: "coding",
        title: "4. Java coding",
        minutes: 60,
        resources: [
          { label: "Apna College: DSA #128 Reverse the given number", url: "https://www.apnacollege.in/", note: "watch 6:49." },
          { label: "Striver: Palindrome Number", url: "https://youtu.be/1xNbjMdbjug?t=1230", note: "watch 20:30-23:38. Focus on the logic; write it in Java." },
          { label: "TUF NQT Sheet: Number Logic & Prime Numbers", url: "https://takeuforward.org/blogs/interview-preparation/tcs-nqt-sheet?sidebar=0&open=17215", note: "solve Sum of Digits and Palindrome Number." }
        ],
        practice: "Solve Sum of Digits in a Given Number and Palindrome Number in Java. Test 0, 121 and 123; for palindrome, also test -121.",
        answer: "Negative numbers like -121 are NOT palindromes (if n < 0 return false). Use n % 10 and n / 10 in a while loop; watch for integer overflow on reverse."
      }
    ],
    reviewMinutes: 10
  }
];
