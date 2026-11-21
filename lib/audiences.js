/**
 * Content for the /for/[audience] landing pages. Each page targets the
 * searches its buyers actually make ("online test maker for schools",
 * "online exam software for colleges", "employee assessment software").
 */
export const AUDIENCES = [
  {
    slug: "schools",
    name: "Schools",
    title: "Online test maker for schools",
    metaTitle: "Online test maker for schools: auto-graded class tests",
    description:
      "Create online class tests in minutes, assign them to a whole class, and get every paper marked automatically. Free online test maker for teachers and schools.",
    keywords: ["online test maker for schools", "online class test", "online exam for students", "quiz maker for teachers", "school assessment software", "auto graded test"],
    h1: "Class tests your students take online, marked before the bell",
    lead:
      "Set a test for Class 8-B in the morning and see who passed by lunch. Quizen marks every answer, shows which questions the class found hard, and keeps each student's results in one place.",
    problems: [
      {
        title: "Stop marking stacks of papers",
        body: "Multiple-choice answers are graded the moment a student submits. You see scores, pass rates and the class average without opening a red pen.",
      },
      {
        title: "Assign to a whole class in one step",
        body: "Group students into classes once. After that, a test reaches all 40 students of a section with one click, and only them.",
      },
      {
        title: "Students join with a class code",
        body: "No email setup for children. Share a short code on the board, and students create an account and land in your school straight away.",
      },
      {
        title: "Know which topic needs reteaching",
        body: "Question analysis shows the percentage of the class that got each question right, and which wrong option most students picked.",
      },
    ],
    features: [
      "Time limits that keep running if a student closes the tab",
      "Answers revealed only after the due date, so they aren't shared early",
      "Shuffled questions and options for each student",
      "AI-drafted questions from a chapter name, ready for you to edit",
      "Results export to CSV for report cards",
    ],
    faqs: [
      { q: "Is Quizen free for schools?", a: "Yes. You can set up your school, add classes and run tests for free." },
      { q: "Do students need an email address?", a: "Students sign up with any email and join your school with a short join code you share in class. You can also restrict sign-ups to your school's email domain." },
      { q: "Can students cheat by sharing answers?", a: "Each student can get questions and options in a different order, the timer runs on the server, and correct answers can be hidden until after the due date." },
      { q: "Can I see which students haven't taken the test?", a: "Yes. Every test shows a completion list with the names of students who were assigned the test but haven't submitted yet." },
    ],
  },
  {
    slug: "colleges",
    name: "Colleges",
    title: "Online exam software for colleges",
    metaTitle: "Online exam software for colleges and universities",
    description:
      "Run timed online exams and practice tests for every batch. Auto-submit at the deadline, shuffled papers, item analysis and CSV export. Online examination system for colleges.",
    keywords: ["online exam software for colleges", "online examination system", "university online exam", "internal assessment software", "mcq exam software", "online test for students"],
    h1: "Online exams for every batch, timed and graded on the server",
    lead:
      "Internal assessments, mock tests and practice sets for hundreds of students at once. The clock runs on our server, papers submit themselves at time-up, and results reach faculty the moment the window closes.",
    problems: [
      {
        title: "Timed exams that can't be paused",
        body: "The deadline is enforced on the server, not the student's browser. When time runs out, the attempt is submitted with whatever was saved.",
      },
      {
        title: "Different paper order for every student",
        body: "Shuffle questions and answer options per student so the person at the next desk sees a different order.",
      },
      {
        title: "Batches, faculty and admins",
        body: "Organise students into batches and departments. Faculty create and grade their own exams; administrators see everything.",
      },
      {
        title: "Item analysis for every exam",
        body: "See the score distribution against the pass mark and the percentage of the batch who answered each question correctly, with a flag on questions under 40%.",
      },
    ],
    features: [
      "Opening and closing times for each exam",
      "Attempt limits and pass marks per exam",
      "Weighted questions with marks per question",
      "Answer explanations for practice tests",
      "CSV export with roll numbers for your records",
    ],
    faqs: [
      { q: "How many students can take an exam at once?", a: "Exams are graded on the server and answers autosave, so a whole batch can sit the same exam at the same time." },
      { q: "What happens if a student's internet drops?", a: "Every answer is saved as it's picked. The student can reopen the exam and continue; the timer keeps counting on the server." },
      { q: "Can faculty only see their own exams?", a: "Yes. Faculty see results for the exams they created. College administrators can see every exam in the organization." },
      { q: "Can we export results?", a: "Yes. Every exam exports to CSV with names, roll numbers, scores, pass or fail, time taken and submission time." },
    ],
  },
  {
    slug: "companies",
    name: "Companies",
    title: "Employee assessment software",
    metaTitle: "Employee assessment software for appraisals and training",
    description:
      "Online assessments for appraisals, compliance training and onboarding. Assign by team, set pass marks, track completion and export results for HR. Employee skills testing made simple.",
    keywords: ["employee assessment software", "appraisal assessment", "online skills test for employees", "compliance training quiz", "onboarding quiz", "hr assessment tool"],
    h1: "Assessments for appraisals, training and compliance",
    lead:
      "Check product knowledge before the appraisal cycle, confirm everyone finished the security training, and give new joiners an onboarding quiz. Assign by team, set a pass mark, and export the results for HR.",
    problems: [
      {
        title: "See who hasn't finished",
        body: "Every assessment shows completion by person, so you can chase the five people who haven't submitted before the review cycle closes.",
      },
      {
        title: "Assign by team or department",
        body: "Create teams once and assign an assessment to Sales, Support or every new joiner, with a due date that closes it automatically.",
      },
      {
        title: "Pass marks and attempt limits",
        body: "Set the score needed to pass and how many attempts each employee gets. Best scores and every attempt are kept.",
      },
      {
        title: "Results your HR team can use",
        body: "Export names, employee IDs, scores, pass or fail and time taken to CSV for appraisal sheets and audit records.",
      },
    ],
    features: [
      "Roles for HR admins, assessors and employees",
      "Sign-up limited to your company email domain",
      "Bulk email invites with team assignment",
      "Question analysis to spot gaps in training",
      "AI-drafted questions from a topic, ready for review",
    ],
    faqs: [
      { q: "Can we use Quizen for appraisal assessments?", a: "Yes. Create an assessment per role or team, set a pass mark, and export results with employee IDs for the appraisal sheet." },
      { q: "Can we restrict access to our employees?", a: "Yes. Limit joining to your company email domain, invite people by email, or turn the join code off." },
      { q: "Does it work for compliance training?", a: "Yes. Assign the quiz to everyone, set a due date, and use the completion list and CSV export as your record of who passed." },
      { q: "Who can see employees' results?", a: "Employees see their own results. Assessors see the assessments they created, and HR admins see everything in the company." },
    ],
  },
];

export const audienceBySlug = (slug) => AUDIENCES.find((a) => a.slug === slug);
