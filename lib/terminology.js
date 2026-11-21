/**
 * The same product speaks the language of each kind of organization:
 * a school has teachers, students and classes; a company has managers,
 * employees and teams.
 */
const TERMS = {
  school: {
    orgNoun: "School",
    group: "Class",
    groups: "Classes",
    member: "Student",
    members: "Students",
    instructor: "Teacher",
    instructors: "Teachers",
    admin: "Administrator",
    assessment: "Test",
    assessments: "Tests",
  },
  college: {
    orgNoun: "College",
    group: "Batch",
    groups: "Batches",
    member: "Student",
    members: "Students",
    instructor: "Faculty",
    instructors: "Faculty",
    admin: "Administrator",
    assessment: "Exam",
    assessments: "Exams",
  },
  company: {
    orgNoun: "Company",
    group: "Team",
    groups: "Teams",
    member: "Employee",
    members: "Employees",
    instructor: "Assessor",
    instructors: "Assessors",
    admin: "HR admin",
    assessment: "Assessment",
    assessments: "Assessments",
  },
  other: {
    orgNoun: "Organization",
    group: "Group",
    groups: "Groups",
    member: "Member",
    members: "Members",
    instructor: "Instructor",
    instructors: "Instructors",
    admin: "Admin",
    assessment: "Quiz",
    assessments: "Quizzes",
  },
};

export const ORG_TYPES = [
  { value: "school", label: "School", hint: "Classes, teachers and students" },
  { value: "college", label: "College or university", hint: "Batches, faculty and exams" },
  { value: "company", label: "Company", hint: "Teams, appraisals and training checks" },
  { value: "other", label: "Something else", hint: "Clubs, coaching centres, communities" },
];

export function termsFor(orgType) {
  return TERMS[orgType] || TERMS.other;
}

export function roleLabel(role, orgType) {
  const t = termsFor(orgType);
  return { owner: "Owner", admin: t.admin, instructor: t.instructor, member: t.member }[role] || role;
}
