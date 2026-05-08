export function calculateAttendance(subject) {
  const total = Number(subject.totalClasses) || 0;
  const attended = Number(subject.attendedClasses) || 0;
  const requiredPercentage = Number(subject.requiredPercentage) || 75;
  const requiredRatio = requiredPercentage / 100;
  const attendancePercentage = total === 0 ? 0 : (attended / total) * 100;

  let classesNeeded = 0;
  if (total === 0) {
    classesNeeded = 1;
  } else if (attendancePercentage < requiredPercentage) {
    classesNeeded =
      requiredRatio >= 1
        ? null
        : Math.ceil((requiredRatio * total - attended) / (1 - requiredRatio));
  }

  let classesCanBunk = 0;
  while (
    total + classesCanBunk + 1 > 0 &&
    attended / (total + classesCanBunk + 1) >= requiredRatio
  ) {
    classesCanBunk += 1;
  }

  const status =
    attendancePercentage >= requiredPercentage
      ? "Safe"
      : attendancePercentage >= Math.max(requiredPercentage - 10, 0)
        ? "Warning"
        : "Shortage";

  return {
    attendancePercentage: Number(attendancePercentage.toFixed(2)),
    classesNeeded,
    classesCanBunk,
    status
  };
}

export function attachAttendanceMetrics(subject) {
  const plainSubject =
    typeof subject.toObject === "function" ? subject.toObject() : subject;

  return {
    ...plainSubject,
    ...calculateAttendance(plainSubject)
  };
}
