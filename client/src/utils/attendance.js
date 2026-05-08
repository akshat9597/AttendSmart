export function calculateAttendance(subject) {
  const total = Number(subject.totalClasses) || 0;
  const attended = Number(subject.attendedClasses) || 0;
  const requiredPercentage = Number(subject.requiredPercentage) || 75;
  const attendancePercentage = total === 0 ? 0 : (attended / total) * 100;
  const requiredRatio = requiredPercentage / 100;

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
  while (attended / (total + classesCanBunk + 1) >= requiredRatio) {
    classesCanBunk += 1;
  }

  return {
    attendancePercentage: Number(attendancePercentage.toFixed(2)),
    classesNeeded,
    classesCanBunk
  };
}

export function statusFor(percentage, requiredPercentage = 75) {
  if (percentage >= requiredPercentage) return "Safe";
  if (percentage >= Math.max(requiredPercentage - 10, 0)) return "Warning";
  return "Shortage";
}
