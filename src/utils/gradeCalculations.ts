import { Activity, AttendanceRecord, EvaluationCategory, Grade, Student, SectionEvaluationWeights, buildCategoriesFromWeights } from '../types';

export interface CategorySummary {
  category: EvaluationCategory;
  activitiesCount: number;
  totalPercentageAssigned: number;
  averageScore: number | null;
  weightedContribution: number;
}

export interface StudentPeriodSummary {
  student: Student;
  periodNumber: number;
  categories: CategorySummary[];   // Cotidiano, Pruebas, Tareas (NOT asistencia)
  attendanceEarned: number;        // Points earned from attendance records
  attendanceRate: number;          // 0-100%
  finalPeriodScore: number;
  isPassing: boolean;
  activitiesGradedCount: number;
  totalActivitiesCount: number;
}

/**
 * Calculates points earned from attendance records directly.
 * Weights: present=1, excused=1, late=0.8, absent=0
 * Default when no records: full marks.
 */
export function calculateAttendanceEarned(
  studentId: string,
  courseId: string,
  attendanceWeight: number,
  attendanceRecords: AttendanceRecord[],
  periodNumber?: number
): { earnedPoints: number; attendanceRate: number } {
  const records = attendanceRecords.filter(
    (r) =>
      r.studentId === studentId &&
      r.courseId === courseId &&
      (periodNumber === undefined || (r.periodNumber ?? 1) === periodNumber)
  );

  if (records.length === 0) {
    return { earnedPoints: attendanceWeight, attendanceRate: 100 };
  }

  const present = records.filter((r) => r.status === 'present').length;
  const excused = records.filter((r) => r.status === 'excused').length;
  const late    = records.filter((r) => r.status === 'late').length;

  const weighted = present + excused + late * 0.8;
  const rate = Math.round((weighted / records.length) * 100);
  const earned = Math.round((rate / 100) * attendanceWeight * 10) / 10;

  return { earnedPoints: earned, attendanceRate: rate };
}

export function calculateStudentPeriodSummary(
  student: Student,
  periodNumber: number,
  weights: SectionEvaluationWeights,
  passingScore: number,
  activities: Activity[],
  grades: Grade[],
  attendanceRecords: AttendanceRecord[],
  courseId: string
): StudentPeriodSummary {
  const allCategories = buildCategoriesFromWeights(weights);
  const periodActivities = activities.filter((a) => a.periodNumber === periodNumber);

  // --- Asistencia: computed from records, not from activities ---
  const { earnedPoints: attendanceEarned, attendanceRate } = calculateAttendanceEarned(
    student.id,
    courseId,
    weights.asistencia,
    attendanceRecords,
    periodNumber
  );

  // Start total with attendance
  let totalWeightedScore = attendanceEarned;
  let gradedCount = 0;

  // Categories excluding asistencia (it's handled above)
  const activityCategories = allCategories.filter((c) => c.id !== 'cat-asistencia');

  const categoriesSummaries: CategorySummary[] = activityCategories.map((cat) => {
    const catActivities = periodActivities.filter((a) => a.categoryId === cat.id);

    if (catActivities.length === 0) {
      return {
        category: cat,
        activitiesCount: 0,
        totalPercentageAssigned: 0,
        averageScore: null,
        weightedContribution: 0,
      };
    }

    let catWeightedEarned = 0;
    let totalCatPercentAssigned = 0;
    let catGradedCount = 0;

    for (const act of catActivities) {
      const actWeight =
        act.percentageValue !== undefined && act.percentageValue > 0
          ? act.percentageValue
          : Math.round((cat.weight / catActivities.length) * 10) / 10;

      totalCatPercentAssigned += actWeight;

      const grade = grades.find((g) => g.studentId === student.id && g.activityId === act.id);
      if (grade !== undefined && grade.score !== undefined && !isNaN(grade.score)) {
        const ratio = act.maxScore > 0 ? Math.max(0, grade.score / act.maxScore) : 0;
        catWeightedEarned += ratio * actWeight;
        catGradedCount++;
        gradedCount++;
      }
    }

    const averageScore =
      totalCatPercentAssigned > 0 && catGradedCount > 0
        ? Math.round((catWeightedEarned / totalCatPercentAssigned) * 1000) / 10
        : null;

    const weightedContribution = Math.round(catWeightedEarned * 10) / 10;
    totalWeightedScore += weightedContribution;

    return {
      category: cat,
      activitiesCount: catActivities.length,
      totalPercentageAssigned: totalCatPercentAssigned,
      averageScore,
      weightedContribution,
    };
  });

  const finalScore = Math.round(totalWeightedScore * 10) / 10;

  return {
    student,
    periodNumber,
    categories: categoriesSummaries,
    attendanceEarned,
    attendanceRate,
    finalPeriodScore: finalScore,
    isPassing: finalScore >= passingScore,
    activitiesGradedCount: gradedCount,
    totalActivitiesCount: periodActivities.length,
  };
}

export function calculateCourseStatistics(
  students: Student[],
  periodNumber: number,
  weights: SectionEvaluationWeights,
  passingScore: number,
  activities: Activity[],
  grades: Grade[],
  attendanceRecords: AttendanceRecord[],
  courseId: string
) {
  if (students.length === 0) {
    return {
      totalStudents: 0,
      passedCount: 0,
      failedCount: 0,
      averageGrade: 0,
      highestGrade: 0,
      lowestGrade: 0,
      passRate: 0,
      summaries: [] as StudentPeriodSummary[],
    };
  }

  const summaries = students.map((s) =>
    calculateStudentPeriodSummary(s, periodNumber, weights, passingScore, activities, grades, attendanceRecords, courseId)
  );

  const passed = summaries.filter((s) => s.isPassing).length;
  const failed = summaries.length - passed;
  const scores = summaries.map((s) => s.finalPeriodScore);
  const sum = scores.reduce((acc, curr) => acc + curr, 0);
  const averageGrade = Math.round((sum / summaries.length) * 10) / 10;
  const highestGrade = Math.max(...scores);
  const lowestGrade = Math.min(...scores);
  const passRate = Math.round((passed / summaries.length) * 100);

  return {
    totalStudents: students.length,
    passedCount: passed,
    failedCount: failed,
    averageGrade,
    highestGrade,
    lowestGrade,
    passRate,
    summaries,
  };
}
