export function getRequestUserId(req) {
  const userId = String(req.header("x-user-id") || "").trim();

  if (!userId) {
    const error = new Error("Missing user context.");
    error.statusCode = 401;
    throw error;
  }

  return userId;
}

export async function claimLegacyRecordsForDemo(Model, userId) {
  if (userId !== "student") {
    return;
  }

  await Model.updateMany(
    {
      $or: [{ userId: { $exists: false } }, { userId: null }, { userId: "" }]
    },
    { $set: { userId: "student" } }
  );
}
